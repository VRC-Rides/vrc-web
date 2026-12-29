"use client";

import { useState } from "react";

import { FormError, TextArea } from "@/components/common/Fields";
import { Notice } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { money } from "@/lib/format";
import { bookings, type Booking, type CancelPreview } from "@/lib/vrc";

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
          {preview.deposit_missing ? (
            <Notice tone="info">
              <p data-testid="cancel-no-penalty">
                The deposit was not held by pickup time, so you can cancel without penalty. The
                renter is refunded in full.
              </p>
            </Notice>
          ) : null}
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

export function ReviewPanel({ booking }: { booking: Booking }): JSX.Element {
  const { data, reload } = useLoad(() => bookings.reviews(booking.id), [booking.id]);
  const { busy, error, run } = useAction();
  // No rating is chosen for the person: Post review stays off until they pick one.
  const [rating, setRating] = useState(0);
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
            disabled={!rating}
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
