"use client";

import { useId, useState, type FormEvent } from "react";

import { FormError, Select } from "@/components/common/Fields";
import { CheckPhotos } from "@/components/features/PrivatePhotos";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { hintClass, labelClass } from "@/components/ui/control";
import { useAction } from "@/hooks/useLoad";
import { localDate } from "@/lib/format";
import { bookings, errorMessage, type Booking, type StepRecord, type TripStep } from "@/lib/vrc";

type Party = "renter" | "owner";
type StepKey = "pickup" | "return";

const EARLY = "early_return:";
const FUEL_LABELS = ["Empty", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8", "Full"];
/** Fuel level in eighths of a tank, as percent. The person always picks one; nothing is preselected. */
export const FUEL_CHOICES = FUEL_LABELS.map((label, i) => ({
  label,
  value: String(Math.round(i * 12.5)),
}));

const KIND = { pickup: "check_in", return: "check_out" } as const;
const NAME = { pickup: "pickup", return: "return" } as const;

function other(p: Party): Party {
  return p === "renter" ? "owner" : "renter";
}

/** What is still missing, in plain words, for the person looking. */
export function missingText(
  item: string,
  role: Party | null,
  key: StepKey,
  step: TripStep,
): string | null {
  const name = NAME[key];
  if (item === "deposit")
    return step.deposit_note || "Deposit not held yet. The trip cannot start.";
  if (item === "renter" || item === "owner") {
    const who = item as Party;
    if (who === role) return `Waiting for you to record the ${name}.`;
    const verb = step[other(who)] ? "confirm" : "record";
    return `Waiting for the ${who} to ${verb} the ${name}.`;
  }
  const m = /^(renter|owner)_accepts_difference$/.exec(item);
  if (m) {
    const who = m[1] as Party;
    return who === role
      ? "The readings differ. Waiting for you to accept them."
      : `The readings differ. Waiting for the ${who} to accept them.`;
  }
  return null;
}

export type ReadingData = Pick<
  StepRecord,
  | "odometer"
  | "fuel_level"
  | "confirms_other"
  | "original_odometer"
  | "correction_note"
  | "created_at"
  | "photos"
>;

export function Reading({
  rec,
  label,
  you,
  timeZone,
}: {
  rec: ReadingData | null;
  label: string;
  you?: boolean;
  timeZone?: string;
}): JSX.Element {
  return (
    <div
      className="border-border space-y-1 rounded-md border p-3"
      data-testid={`side-${label.toLowerCase()}`}
    >
      <p className="font-medium">
        {label}
        {you ? " (you)" : ""}
      </p>
      {rec ? (
        <>
          <p>
            Mileage {rec.odometer.toLocaleString("en-US")}, fuel {rec.fuel_level}%
          </p>
          {rec.confirms_other ? (
            <p className="text-textMuted text-sm">Confirmed the other side&apos;s reading.</p>
          ) : null}
          {rec.original_odometer !== null ? (
            <p className="text-sm">
              Corrected from {rec.original_odometer.toLocaleString("en-US")}
              {rec.correction_note ? `: ${rec.correction_note}` : ""}
            </p>
          ) : null}
          <CheckPhotos photos={rec.photos} />
          <p className="text-textMuted text-sm">{localDate(rec.created_at, timeZone, true)}</p>
        </>
      ) : (
        <p className="text-textMuted">Not recorded yet.</p>
      )}
    </div>
  );
}

function PhotoPick({
  label,
  hint,
  files,
  onFiles,
}: {
  label: string;
  hint: string;
  files: File[];
  onFiles: (f: File[]) => void;
}): JSX.Element {
  const id = useId();
  return (
    <div className="w-full space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        multiple
        onChange={(e) => onFiles(Array.from(e.target.files ?? []))}
        className="file:bg-muted block w-full max-w-full min-w-0 text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-2"
      />
      <p className={hintClass}>
        {hint}
        {files.length ? ` ${files.length} chosen.` : ""}
      </p>
    </div>
  );
}

/** Sends a record or a confirmation; a 400 that starts with "early_return:" opens the early-return dialog. */
function useSendCheck(booking: Booking, key: StepKey, onDone: () => void) {
  const action = useAction();
  const [early, setEarly] = useState<{ message: string; fd: FormData } | null>(null);
  const send = (fd: FormData): Promise<boolean> =>
    action.run(async () => {
      try {
        await bookings.addCheck(booking.id, fd);
      } catch (err) {
        const text = errorMessage(err);
        if (text.startsWith(EARLY)) {
          setEarly({ message: text.slice(EARLY.length).trim(), fd });
          return;
        }
        throw err;
      }
      onDone();
    });
  const confirmEarly = async (): Promise<void> => {
    if (!early) return;
    const fd = early.fd;
    fd.set("early_return_ok", "true");
    setEarly(null);
    await send(fd);
  };
  return {
    ...action,
    kind: KIND[key],
    send,
    early,
    cancelEarly: () => setEarly(null),
    confirmEarly,
  };
}

function RecordForm({
  booking,
  stepKey,
  need,
  onDone,
  onCancel,
}: {
  booking: Booking;
  stepKey: StepKey;
  need: { car: number; odometer: number };
  onDone: () => void;
  onCancel?: () => void;
}): JSX.Element {
  const s = useSendCheck(booking, stepKey, onDone);
  const [mileage, setMileage] = useState("");
  const [fuel, setFuel] = useState("");
  const [cars, setCars] = useState<File[]>([]);
  const [dials, setDials] = useState<File[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    const missing =
      mileage.trim() === "" || Number(mileage) < 0
        ? "Enter the mileage."
        : fuel === ""
          ? "Choose the fuel level."
          : cars.length < need.car
            ? `Add at least ${need.car} photo${need.car === 1 ? "" : "s"} of the car.`
            : dials.length < need.odometer
              ? `Add at least ${need.odometer} photo${need.odometer === 1 ? "" : "s"} of the mileage reading.`
              : null;
    setProblem(missing);
    if (missing) return;
    const fd = new FormData();
    fd.set("kind", s.kind);
    fd.set("odometer", String(Math.round(Number(mileage))));
    fd.set("fuel_level", fuel);
    for (const f of cars) {
      fd.append("photos", f);
      fd.append("photo_kinds", "car");
    }
    for (const f of dials) {
      fd.append("photos", f);
      fd.append("photo_kinds", "odometer");
    }
    void s.send(fd);
  }

  return (
    <>
      <form
        onSubmit={submit}
        noValidate
        className="space-y-fl-s"
        aria-label={`Record the ${NAME[stepKey]}`}
      >
        <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
          <Input
            label="Mileage"
            name="odometer"
            type="number"
            inputMode="numeric"
            min={0}
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
          />
          <Select
            label="Fuel level"
            name="fuel_level"
            value={fuel}
            onChange={(e) => setFuel(e.target.value)}
          >
            <option value="">Choose</option>
            {FUEL_CHOICES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label} ({f.value}%)
              </option>
            ))}
          </Select>
        </div>
        <PhotoPick
          label="Photos of the car"
          hint={`At least ${need.car}: every side and the interior. Seen only by you, the other side and VRC Rides.`}
          files={cars}
          onFiles={setCars}
        />
        <PhotoPick
          label="Photo of the mileage reading"
          hint={`At least ${need.odometer}: the dashboard showing the mileage.`}
          files={dials}
          onFiles={setDials}
        />
        <FormError message={problem ?? s.error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={s.busy}>
            Record the {NAME[stepKey]}
          </Button>
          {onCancel ? (
            <Button type="button" variant="ghost" onClick={onCancel}>
              Back
            </Button>
          ) : null}
        </div>
      </form>
      <EarlyDialog s={s} />
    </>
  );
}

function EarlyDialog({ s }: { s: ReturnType<typeof useSendCheck> }): JSX.Element {
  return (
    <Modal open={!!s.early} title="Return the car early" onClose={s.cancelEarly}>
      <div className="space-y-fl-s">
        <p data-testid="early-message">{s.early?.message}</p>
        <div className="flex flex-wrap gap-2">
          <Button loading={s.busy} onClick={() => void s.confirmEarly()}>
            Confirm early return
          </Button>
          <Button variant="ghost" onClick={s.cancelEarly}>
            Not yet
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmOther({
  booking,
  stepKey,
  onDone,
  onOwn,
}: {
  booking: Booking;
  stepKey: StepKey;
  onDone: () => void;
  onOwn: () => void;
}): JSX.Element {
  const s = useSendCheck(booking, stepKey, onDone);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          loading={s.busy}
          onClick={() => {
            const fd = new FormData();
            fd.set("kind", s.kind);
            fd.set("confirm", "true");
            void s.send(fd);
          }}
        >
          Confirm these readings
        </Button>
        <Button variant="secondary" onClick={onOwn}>
          Record my own
        </Button>
      </div>
      <FormError message={s.error} />
      <EarlyDialog s={s} />
    </div>
  );
}

function CorrectForm({
  booking,
  rec,
  onDone,
}: {
  booking: Booking;
  rec: StepRecord;
  onDone: () => void;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const [mileage, setMileage] = useState("");
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  const [problem, setProblem] = useState<string | null>(null);
  if (!open)
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        Correct the mileage
      </Button>
    );
  return (
    <form
      className="space-y-fl-s"
      noValidate
      aria-label="Correct the mileage"
      onSubmit={(e) => {
        e.preventDefault();
        const p =
          mileage.trim() === ""
            ? "Enter the right mileage."
            : !note.trim()
              ? "Say why it is corrected."
              : null;
        setProblem(p);
        if (p) return;
        void run(async () => {
          await bookings.correctReading(
            booking.id,
            rec.id,
            Math.round(Number(mileage)),
            note.trim(),
          );
          setOpen(false);
          onDone();
        });
      }}
    >
      <Input
        label="Right mileage"
        type="number"
        inputMode="numeric"
        min={0}
        value={mileage}
        onChange={(e) => setMileage(e.target.value)}
      />
      <Input
        label="Why it is corrected"
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
      />
      <p className={hintClass}>
        Both sides see the first reading and your note, and both accept the result again.
      </p>
      <FormError message={problem ?? error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={busy}>
          Save the correction
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Accept({
  booking,
  stepKey,
  onDone,
}: {
  booking: Booking;
  stepKey: StepKey;
  onDone: () => void;
}): JSX.Element {
  const { busy, error, run } = useAction();
  return (
    <div className="space-y-2">
      <Button
        loading={busy}
        onClick={() =>
          void run(async () => {
            await bookings.acceptDifference(booking.id, KIND[stepKey]);
            onDone();
          })
        }
      >
        The readings differ, accept
      </Button>
      <FormError message={error} />
    </div>
  );
}

function Step({
  booking,
  stepKey,
  step,
  need,
  role,
  onDone,
  opensText,
}: {
  booking: Booking;
  stepKey: StepKey;
  step: TripStep;
  need: { car: number; odometer: number };
  role: Party | null;
  onDone: () => void;
  opensText?: string;
}): JSX.Element {
  const [own, setOwn] = useState(false);
  const mine = role ? step[role] : null;
  const theirs = role ? step[other(role)] : null;
  const anyRecord = !!(step.renter || step.owner);
  const canAct = !!role && step.open;
  const editable = stepKey === "pickup" ? ["confirmed", "in_progress"] : ["in_progress"];
  const notes = step.missing
    .map((m) => missingText(m, role, stepKey, step))
    .filter((t): t is string => !!t);
  const mustAccept =
    !booking.is_guest && !!role && !!mine && step.missing.includes(`${role}_accepts_difference`);
  return (
    <section className="border-border space-y-fl-s border-t pt-4" data-testid={`step-${stepKey}`}>
      <h3 className="t-card capitalize">{NAME[stepKey]}</h3>
      {!step.open && !anyRecord && stepKey === "pickup" && opensText ? (
        <p>Pickup check opens at {opensText}.</p>
      ) : null}
      {!step.open && !anyRecord && stepKey === "return" ? (
        <p className="text-textMuted">The return check opens once the trip has started.</p>
      ) : null}
      {anyRecord || step.open ? (
        <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(14*var(--u))),1fr))]">
          <Reading
            rec={step.renter}
            label="Renter"
            you={role === "renter"}
            timeZone={booking.timezone}
          />
          <Reading
            rec={step.owner}
            label="Owner"
            you={role === "owner"}
            timeZone={booking.timezone}
          />
        </div>
      ) : null}
      {step.differ && !step.missing.some((m) => m.endsWith("_accepts_difference")) ? (
        <p className="text-sm">The readings differ. Both sides accepted them.</p>
      ) : null}
      {notes.length ? (
        <ul className="space-y-1 text-sm" data-testid={`missing-${stepKey}`}>
          {notes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : null}
      {mustAccept ? <Accept booking={booking} stepKey={stepKey} onDone={onDone} /> : null}
      {canAct && !mine ? (
        theirs && !own ? (
          <ConfirmOther
            booking={booking}
            stepKey={stepKey}
            onDone={onDone}
            onOwn={() => setOwn(true)}
          />
        ) : (
          <RecordForm
            booking={booking}
            stepKey={stepKey}
            need={need}
            onDone={onDone}
            onCancel={theirs ? () => setOwn(false) : undefined}
          />
        )
      ) : null}
      {!booking.is_guest && role && mine && editable.includes(booking.status) ? (
        <CorrectForm booking={booking} rec={mine} onDone={onDone} />
      ) : null}
    </section>
  );
}

/** Pickup and return, both sides side by side, with the form for the one that is open. */
export function ChecksPanel({
  booking,
  onDone,
}: {
  booking: Booking;
  onDone: () => void;
}): JSX.Element | null {
  const steps = booking.trip_steps;
  if (!steps) return null;
  const role: Party | null =
    booking.viewer_role === "owner" ? "owner" : booking.viewer_role === "admin" ? null : "renter";
  const showReturn =
    booking.status === "in_progress" ||
    booking.status === "completed" ||
    !!steps.return.renter ||
    !!steps.return.owner;
  const showPickup =
    booking.status !== "cancelled" || !!steps.pickup.renter || !!steps.pickup.owner;
  if (!showPickup && !showReturn) return null;
  return (
    <Card className="space-y-fl-s">
      <h2 className="t-card">Pickup and return</h2>
      <p className="text-textMuted text-sm">
        Both of you record the mileage, fuel level and photos at pickup and again at return. It
        protects you both if there is a question later.
      </p>
      {showPickup ? (
        <Step
          booking={booking}
          stepKey="pickup"
          step={steps.pickup}
          need={steps.photos_needed}
          role={role}
          onDone={onDone}
          opensText={steps.pickup.opens_text}
        />
      ) : null}
      {showReturn ? (
        <Step
          booking={booking}
          stepKey="return"
          step={steps.return}
          need={steps.photos_needed}
          role={role}
          onDone={onDone}
        />
      ) : null}
    </Card>
  );
}
