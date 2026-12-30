"use client";

import { useId, useState, type FormEvent } from "react";

import { FormError, TextArea } from "@/components/common/Fields";
import { Notice } from "@/components/common/States";
import { ClaimPhotos } from "@/components/features/PrivatePhotos";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { hintClass, labelClass } from "@/components/ui/control";
import { useAction } from "@/hooks/useLoad";
import { localDate, money, sentence } from "@/lib/format";
import { bookings, claims, type Booking, type DamageClaim } from "@/lib/vrc";

/** What was decided, in words. A decision that takes nothing is never called approved. */
/** One or two words for the badge. */
export function claimWord(
  c: Pick<DamageClaim, "status" | "capture_amount" | "amount_requested" | "status_text">,
): string {
  if (c.status === "open") return c.status_text;
  const taken = Number(c.capture_amount ?? 0);
  if (c.status === "rejected" || taken <= 0) return "Rejected";
  return taken >= Number(c.amount_requested) ? "Approved in full" : "Approved in part";
}

const OWNER_TRANSFER: Record<string, string> = {
  pending: "being sent to your Stripe account",
  processing: "being sent to your Stripe account",
  sent: "sent to your Stripe account",
  failed: "not sent yet, our team is retrying",
};

export function claimResult(
  c: Pick<DamageClaim, "status" | "capture_amount" | "amount_requested" | "currency">,
): string {
  const taken = Number(c.capture_amount ?? 0);
  if (c.status === "open") return "Open";
  if (c.status === "rejected" || taken <= 0) return "Rejected. Nothing is taken from the deposit.";
  if (taken >= Number(c.amount_requested))
    return `Approved in full. ${money(String(taken), c.currency)} is taken from the deposit.`;
  return `Approved in part. ${money(String(taken), c.currency)} of ${money(c.amount_requested, c.currency)} is taken from the deposit.`;
}

function Photos({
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

export function ClaimView({
  claim,
  role,
}: {
  claim: DamageClaim;
  role: Booking["viewer_role"];
}): JSX.Element {
  const open = claim.status === "open";
  const ownPhotos = claim.photos.filter((p) => p.by === "owner");
  const renterPhotos = claim.photos.filter((p) => p.by === "renter");
  return (
    <div className="space-y-fl-s" data-testid="claim">
      <p className="font-medium">
        Damage claim, {money(claim.amount_requested, claim.currency)} asked
        <span className="text-textMuted"> ({claimWord(claim)})</span>
      </p>
      <p className="break-words whitespace-pre-line">{claim.description}</p>
      {ownPhotos.length ? <ClaimPhotos photos={ownPhotos} /> : null}
      {open ? (
        <>
          <p className="text-sm" data-testid="claim-takeable">
            {Number(claim.deposit_takeable) > 0
              ? `Up to ${money(claim.deposit_takeable, claim.currency)} can be taken from the deposit.`
              : "No deposit is held for this trip, so nothing can be taken through VRC Rides."}
          </p>
          {claim.answer_due_text && !claim.renter_answered_at ? (
            <p className="text-sm" data-testid="claim-due">
              {role === "renter"
                ? `Answer by ${sentence(claim.answer_due_text)}`
                : `The renter can answer until ${sentence(claim.answer_due_text)}`}
            </p>
          ) : null}
        </>
      ) : null}
      {claim.renter_answer ? (
        <div className="border-border space-y-1 rounded-md border p-3" data-testid="claim-answer">
          <p className="font-medium">
            {role === "renter" ? "Your answer" : "The renter's answer"}
            {claim.renter_answered_at ? (
              <span className="text-textMuted text-sm">
                {" "}
                ({localDate(claim.renter_answered_at, claim.timezone, true)})
              </span>
            ) : null}
          </p>
          <p className="break-words whitespace-pre-line">{claim.renter_answer}</p>
          {renterPhotos.length ? <ClaimPhotos photos={renterPhotos} /> : null}
        </div>
      ) : null}
      {!open ? (
        <Notice tone={Number(claim.capture_amount ?? 0) > 0 ? "warning" : "info"}>
          <div className="space-y-1" data-testid="claim-decision">
            <p className="font-medium">{claimResult(claim)}</p>
            {claim.decision_note ? (
              <p className="break-words">Reason: {claim.decision_note}</p>
            ) : null}
            {Number(claim.capture_amount ?? 0) > 0 && role === "renter" ? (
              <p data-testid="claim-taken-renter">
                {money(claim.capture_amount, claim.currency)} was taken from your deposit; the rest
                of the hold is released.
              </p>
            ) : null}
            {Number(claim.capture_amount ?? 0) > 0 && role === "owner" && claim.transfer_status ? (
              <p data-testid="claim-transfer">
                {money(claim.capture_amount, claim.currency)} for you, on top of the trip payout:{" "}
                {OWNER_TRANSFER[claim.transfer_status]}.
              </p>
            ) : null}
            {claim.decided_at ? (
              <p className="text-textMuted text-sm">
                {localDate(claim.decided_at, claim.timezone, true)}
              </p>
            ) : null}
          </div>
        </Notice>
      ) : null}
    </div>
  );
}

function OpenForm({ booking, onDone }: { booking: Booking; onDone: () => void }): JSX.Element {
  const { busy, error, run } = useAction();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  function submit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    const p = !description.trim()
      ? "Say what happened."
      : !(Number(amount) > 0)
        ? "Enter the amount you ask for."
        : files.length < 1
          ? "Add at least one photo of the damage."
          : null;
    setProblem(p);
    if (p) return;
    const fd = new FormData();
    fd.set("description", description.trim());
    fd.set("amount_requested", amount);
    files.forEach((f) => fd.append("photos", f));
    void run(async () => {
      await bookings.damageClaim(booking.id, fd);
      onDone();
    });
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-fl-s" aria-label="Report damage">
      <TextArea
        label="What happened"
        maxLength={4000}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Input
        label={`Amount asked (${booking.currency})`}
        type="number"
        min={0}
        step="0.01"
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Photos
        label="Photos of the damage"
        hint="At least one. The renter and VRC Rides see them."
        files={files}
        onFiles={setFiles}
      />
      <FormError message={problem ?? error} />
      <Button type="submit" variant="danger" loading={busy}>
        Send the claim
      </Button>
    </form>
  );
}

function AnswerForm({ claim, onDone }: { claim: DamageClaim; onDone: () => void }): JSX.Element {
  const { busy, error, run } = useAction();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="space-y-fl-s"
      aria-label="Answer the claim"
      onSubmit={(e) => {
        e.preventDefault();
        const p = text.trim() ? null : "Write your answer.";
        setProblem(p);
        if (p) return;
        const fd = new FormData();
        fd.set("text", text.trim());
        files.forEach((f) => fd.append("photos", f));
        void run(async () => {
          await claims.answer(claim.id, fd);
          onDone();
        });
      }}
    >
      <TextArea
        label="Your answer"
        maxLength={4000}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Photos
        label="Photos (optional)"
        hint="Anything that shows the car's condition."
        files={files}
        onFiles={setFiles}
      />
      <FormError message={problem ?? error} />
      <Button type="submit" loading={busy}>
        Send my answer
      </Button>
    </form>
  );
}

/** The claim on a booking: the owner opens it, the renter answers it, both read the result. */
export function ClaimPanel({
  booking,
  onDone,
}: {
  booking: Booking;
  onDone: () => void;
}): JSX.Element | null {
  const claim = booking.claim ?? null;
  const role = booking.viewer_role;
  if (!claim && !(booking.can_open_claim && role === "owner")) return null;
  const answering =
    !!claim && claim.status === "open" && role === "renter" && !claim.renter_answered_at;
  return (
    <Card className="space-y-fl-s" id="claim">
      <h2 className="t-card">{claim ? "Damage claim" : "Report damage"}</h2>
      {claim ? (
        <>
          {answering ? (
            <Notice tone="warning">
              The owner reported damage. Your answer goes to VRC Rides, who decide. Up to{" "}
              {money(claim.deposit_takeable, claim.currency)} can be taken from your deposit.
            </Notice>
          ) : null}
          <ClaimView claim={claim} role={role} />
          {answering ? <AnswerForm claim={claim} onDone={onDone} /> : null}
        </>
      ) : (
        <>
          <p className="text-textMuted text-sm">
            Report damage within 48 hours of the return. VRC Rides reviews it, asks the renter to
            answer, and may take part of the deposit. One claim can be open at a time.
          </p>
          <OpenForm booking={booking} onDone={onDone} />
        </>
      )}
    </Card>
  );
}
