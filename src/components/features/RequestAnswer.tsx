"use client";

import Link from "next/link";
import { useState } from "react";

import { FormError, TextArea } from "@/components/common/Fields";
import { Notice } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useAction } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { localDate, localDay } from "@/lib/format";
import { bookings, type Booking, type RenterProfile } from "@/lib/vrc";

/** A short line about the renter for the owner, before Accept or Decline. No contact details. */
export function RenterSummary({ profile }: { profile: RenterProfile }): JSX.Element {
  const trips = profile.past_trips
    ? `${profile.past_trips} completed ${profile.past_trips === 1 ? "trip" : "trips"}`
    : profile.is_guest
      ? "Booking as a guest"
      : "No trips yet";
  const rating = profile.rating
    ? `Rated ${profile.rating} (${profile.reviews} ${profile.reviews === 1 ? "review" : "reviews"})`
    : "No reviews yet";
  return (
    <div className="space-y-1" data-testid="renter-summary">
      <p className="font-semibold">{profile.first_name}</p>
      <ul className="text-sm">
        <li>{trips}</li>
        <li>{rating}</li>
        <li>
          {profile.license_approved
            ? "Driver's license approved"
            : "Driver's license not approved yet"}
        </li>
        <li>Member since {profile.member_since}</li>
      </ul>
    </div>
  );
}

type Choice = "accept" | "decline" | null;

/** The owner's answer to a request. Each button first asks to confirm and says what happens. */
export function OwnerRequest({
  booking,
  onDone,
}: {
  booking: Booking;
  onDone: () => void;
}): JSX.Element {
  const [reason, setReason] = useState("");
  const [choice, setChoice] = useState<Choice>(null);
  const { busy, error, run } = useAction();
  const by = booking.expires_text || localDate(booking.expires_at, booking.timezone, true);
  const held = booking.status === "held";

  async function confirm(): Promise<void> {
    const ok = await run(async () => {
      if (choice === "accept") await bookings.accept(booking.id);
      else await bookings.decline(booking.id, reason);
      onDone();
    });
    if (ok) setChoice(null);
  }

  return (
    <Card className="space-y-fl-s" data-testid="owner-request">
      <h2 className="t-card">New request</h2>
      {booking.renter_profile ? <RenterSummary profile={booking.renter_profile} /> : null}
      {booking.renter_message ? (
        <p className="text-sm italic">&ldquo;{booking.renter_message}&rdquo;</p>
      ) : null}
      <p className="text-sm">
        {held ? (
          <>
            The renter&apos;s card is held, not charged. Decide by {by}. If you do not answer, the
            hold is released.
          </>
        ) : (
          <>The request expires {by}. If you do not answer, the dates are free again.</>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setChoice("accept")}>Accept</Button>
        <Button variant="secondary" onClick={() => setChoice("decline")}>
          Decline
        </Button>
      </div>
      <Modal
        open={choice !== null}
        title={choice === "accept" ? "Accept this request?" : "Decline this request?"}
        onClose={() => setChoice(null)}
      >
        <div className="space-y-fl-s" data-testid="confirm-answer">
          {choice === "accept" ? (
            <p>
              {held
                ? "Accepting approves your side. The renter's card is charged once the driver's license and insurance are also approved."
                : "Accepting gives the renter 60 minutes to pay. The dates are held for them until then."}
            </p>
          ) : (
            <>
              <p>
                Declining ends this request. The renter is not charged and the hold on their card is
                released. The renter sees your note.
              </p>
              <TextArea
                label="Note to the renter (optional)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </>
          )}
          <FormError message={error} />
          <div className="flex flex-wrap gap-2">
            <Button loading={busy} onClick={() => void confirm()}>
              {choice === "accept" ? "Yes, accept" : "Yes, decline"}
            </Button>
            <Button variant="secondary" onClick={() => setChoice(null)}>
              Go back
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}

/** What happened to a booking that ended, in the server's words; a declined renter can look for other cars. */
export function EndedNotice({ booking }: { booking: Booking }): JSX.Element | null {
  if (!["declined", "expired", "cancelled"].includes(booking.status)) return null;
  const text = booking.outcome_text;
  const others =
    booking.status === "declined" && booking.viewer_role === "renter"
      ? `${ROUTES.VEHICLES}?start_date=${localDay(booking.start_at, booking.timezone)}&end_date=${localDay(booking.end_at, booking.timezone)}`
      : null;
  if (!text && !others) return null;
  return (
    <Notice tone="warning">
      <div className="space-y-1" data-testid="outcome">
        {text ? <p>{text}</p> : null}
        {others ? (
          <p>
            <Link className="link" href={others} data-testid="other-cars">
              See other cars free for the same dates
            </Link>
          </p>
        ) : null}
      </div>
    </Notice>
  );
}
