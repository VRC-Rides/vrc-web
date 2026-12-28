"use client";

import { useState, type FormEvent } from "react";

import { FileInput, FormError, Select, TextArea } from "@/components/common/Fields";
import { Notice } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { localDate, money } from "@/lib/format";
import { hasTripToken } from "@/lib/api";
import {
  bookings,
  openPrivateFile,
  privateFileUrl,
  type Booking,
  type CancelPreview,
} from "@/lib/vrc";

/** A guest has no session cookie, so the photo opens with the trip link instead of a plain address. */
function PrivatePhotoLink({ id, n }: { id: number; n: number }): JSX.Element {
  const path = `/api/trip-photos/check/${id}/`;
  if (hasTripToken())
    return (
      <button type="button" className="link" onClick={() => void openPrivateFile(path)}>
        Photo {n}
      </button>
    );
  return (
    <a className="link" href={privateFileUrl(path)} target="_blank" rel="noreferrer">
      Photo {n}
    </a>
  );
}

export function CancelPanel({
  booking,
  onDone,
}: {
  booking: Booking;
  onDone: () => void;
}): JSX.Element {
  const [preview, setPreview] = useState<CancelPreview | null>(null);
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  const as = booking.viewer_role === "admin" ? "admin" : undefined;
  return (
    <Card className="space-y-fl-s">
      <h2 className="t-card">Cancel booking</h2>
      {!preview ? (
        <Button
          variant="secondary"
          loading={busy}
          onClick={() =>
            run(async () => setPreview((await bookings.cancelPreview(booking.id, as)).data))
          }
        >
          See refund before canceling
        </Button>
      ) : (
        <>
          <Notice tone="warning">
            {Number(preview.paid_amount) > 0 ? (
              <>
                Refund: <strong>{money(preview.refund_amount, preview.currency)}</strong> (
                {Number(preview.refund_percent)}% of {money(preview.paid_amount, preview.currency)}
                ). {preview.rule}
              </>
            ) : (
              <>{preview.rule || "Nothing has been charged, so there is nothing to refund."}</>
            )}
          </Notice>
          <TextArea
            label="Reason (shared with the other party)"
            value={reason}
            maxLength={1000}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              variant="danger"
              loading={busy}
              onClick={() =>
                run(async () => {
                  await bookings.cancel(booking.id, reason, as);
                  onDone();
                })
              }
            >
              Cancel booking
            </Button>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Keep booking
            </Button>
          </div>
        </>
      )}
      <FormError message={error} />
    </Card>
  );
}

/** The backend lets check-in start 24 hours before pickup (trips.services.record_check). */
export function checkInOpensAt(booking: Pick<Booking, "start_at">): number {
  return new Date(booking.start_at).getTime() - 24 * 3600 * 1000;
}

export function ChecksPanel({
  booking,
  onDone,
}: {
  booking: Booking;
  onDone: () => void;
}): JSX.Element {
  const { data: checks, reload } = useLoad(() => bookings.checks(booking.id), [booking.id]);
  const { busy, error, run } = useAction();
  const mine = booking.viewer_role === "owner" ? "owner" : "renter";
  const checkInOpens = checkInOpensAt(booking);
  const [now] = useState(() => Date.now());
  // A confirmed trip waits for the window; once it is on the road the check-in is always open.
  const canCheckIn =
    booking.status === "in_progress" || (booking.status === "confirmed" && now >= checkInOpens);
  const waitingForWindow = booking.status === "confirmed" && !canCheckIn;
  const canCheckOut = ["in_progress", "completed"].includes(booking.status);
  const done = (kind: string) => checks?.some((c) => c.kind === kind && c.party === mine);
  const nextKind =
    canCheckIn && !done("check_in")
      ? "check_in"
      : canCheckOut && !done("check_out")
        ? "check_out"
        : null;

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await run(() => bookings.addCheck(booking.id, fd));
    if (ok) {
      await reload();
      onDone();
    }
  }

  return (
    <Card className="space-y-fl-s">
      <h2 className="t-card">Check-in &amp; check-out</h2>
      <p className="text-textMuted text-sm">
        Both of you record the mileage, fuel and photos at pickup and return. It protects you both
        if there is a question later.
      </p>
      {checks?.length ? (
        <ul className="space-y-2">
          {checks.map((c) => (
            <li key={c.id} className="border-border rounded-md border p-3">
              <p className="font-medium capitalize">
                {c.kind.replace("_", "-")} by {c.party},{" "}
                {localDate(c.created_at, booking.timezone, true)}
              </p>
              <p>
                Odometer {c.odometer.toLocaleString()}, Fuel {c.fuel_level}%
                {c.notes ? `, ${c.notes}` : ""}
              </p>
              <div className="mt-1 flex flex-wrap gap-2">
                {c.photo_ids.map((pid, i) => (
                  <PrivatePhotoLink key={pid} id={pid} n={i + 1} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {waitingForWindow ? (
        <p className="text-sm">
          Check-in opens {localDate(new Date(checkInOpens).toISOString(), booking.timezone, true)},
          24 hours before pickup.
        </p>
      ) : null}
      {nextKind ? (
        <form onSubmit={submit} className="space-y-fl-s">
          <input type="hidden" name="kind" value={nextKind} />
          <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
            <Input label="Odometer reading" name="odometer" type="number" min={0} required />
            <Select label="Fuel level" name="fuel_level" defaultValue="100">
              {[100, 75, 50, 25, 10].map((f) => (
                <option key={f} value={f}>
                  {f}%
                </option>
              ))}
            </Select>
          </div>
          <TextArea label="Notes (scratches, warning lights…)" name="notes" maxLength={4000} />
          <FileInput
            label="Photos (up to 20)"
            name="photos"
            accept="image/jpeg,image/png,image/webp,image/heic"
            multiple
            hint="Take photos of every side, the interior and the odometer. JPG, PNG, WebP or HEIC, visible only to you, the other party and admins."
          />
          <FormError message={error} />
          <Button type="submit" loading={busy}>
            Record {nextKind === "check_in" ? "check-in" : "check-out"}
          </Button>
        </form>
      ) : null}
    </Card>
  );
}

export function DamageClaimPanel({ booking }: { booking: Booking }): JSX.Element {
  const { busy, error, run } = useAction();
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (await run(() => bookings.damageClaim(booking.id, fd))) setSent(true);
  }
  if (sent)
    return (
      <Notice tone="success">
        Claim sent. Your payout and the renter&apos;s deposit are paused while an admin reviews it.
      </Notice>
    );
  return (
    <Card className="space-y-fl-s">
      <h2 className="t-card">Report damage</h2>
      <p className="text-textMuted text-sm">
        Open a claim within 48 hours of the return. An admin reviews it and may capture part of the
        deposit.
      </p>
      <form onSubmit={submit} className="space-y-fl-s">
        <TextArea label="What happened" name="description" required maxLength={4000} />
        <Input
          label={`Amount claimed (${booking.currency})`}
          name="amount_requested"
          type="number"
          min={1}
          step="0.01"
          required
        />
        <FileInput
          label="Photos"
          name="photos"
          accept="image/jpeg,image/png,image/webp,image/heic"
          multiple
        />
        <FormError message={error} />
        <Button type="submit" variant="danger" loading={busy}>
          Open damage claim
        </Button>
      </form>
    </Card>
  );
}

export function ReviewPanel({ booking }: { booking: Booking }): JSX.Element {
  const { data, reload } = useLoad(() => bookings.reviews(booking.id), [booking.id]);
  const { busy, error, run } = useAction();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const myDirection = booking.viewer_role === "owner" ? "owner_to_renter" : "renter_to_owner";
  const mine = data?.find((r) => r.direction === myDirection);
  return (
    <Card className="space-y-fl-s">
      <h2 className="t-card">Reviews</h2>
      {data?.map((r) => (
        <p key={r.id} className="text-sm">
          <span className="font-semibold">{r.rating} out of 5.</span>{" "}
          <span className="text-textMuted">
            {r.direction === myDirection ? "Your review" : `From ${r.author_name}`}
          </span>
          {r.comment ? `: ${r.comment}` : ""}
        </p>
      ))}
      {!mine && booking.viewer_role !== "admin" ? (
        <div className="space-y-fl-s">
          <fieldset>
            <legend className="text-sm font-medium">Your rating</legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star${n === 1 ? "" : "s"}`}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                  className={`border-border min-h-10 min-w-10 border text-base ${n === rating ? "bg-primary border-primary text-white" : "text-text hover:bg-muted"}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <TextArea
            label="Comment (public)"
            value={comment}
            maxLength={2000}
            onChange={(e) => setComment(e.target.value)}
          />
          <FormError message={error} />
          <Button
            loading={busy}
            onClick={() =>
              run(async () => {
                await bookings.review(booking.id, rating, comment);
                await reload();
              })
            }
          >
            Post review
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
