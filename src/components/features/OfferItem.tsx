"use client";

import Link from "next/link";
import { useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Notice, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useAction } from "@/hooks/useLoad";
import { deadlineText, localDate, money } from "@/lib/format";
import { market, type Offer } from "@/lib/vrc";

export function OfferItem({
  offer,
  onChange,
  showListing,
}: {
  offer: Offer;
  onChange: () => void;
  showListing?: boolean;
}): JSX.Element {
  const { busy, error, run } = useAction();
  const [counter, setCounter] = useState("");
  const [showCounter, setShowCounter] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [confirmCounter, setConfirmCounter] = useState(false);
  const mine = offer.viewer_party === "seller";
  const fromLabel =
    offer.made_by === "buyer"
      ? offer.viewer_party === "buyer"
        ? "Your offer"
        : `Offer from ${offer.buyer_name}`
      : offer.viewer_party === "seller"
        ? "Your counter-offer"
        : "Seller's counter-offer";
  const act = (name: "accept" | "decline" | "withdraw") =>
    run(async () => {
      await market.respond(offer.id, name);
      onChange();
    });

  return (
    <Card className="space-y-fl-s">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {showListing ? (
            <Link
              className="link text-sm"
              href={mine ? `/dashboard/selling/${offer.listing}` : `/buy/${offer.listing}`}
            >
              {offer.listing_title}
            </Link>
          ) : null}
          <p className="t-card price">
            {fromLabel}: {money(offer.amount, offer.currency)}
          </p>
          {offer.asking_price ? (
            <p className="text-textMuted text-sm" data-testid="asking-price">
              Asking price: {money(offer.asking_price, offer.currency)}
            </p>
          ) : null}
          <p className="text-textMuted text-sm">
            {localDate(offer.created_at, offer.timezone)}
            {offer.status === "pending"
              ? `, answer by ${offer.expires_text || deadlineText(offer.expires_at, offer.timezone)}`
              : ""}
          </p>
        </div>
        <StatusBadge status={offer.status} />
      </div>
      {offer.message ? <p className="italic">&ldquo;{offer.message}&rdquo;</p> : null}
      {offer.closed_reason ? (
        <Notice tone="warning">
          <p data-testid="closed-reason">
            {offer.viewer_party === "seller" ? "Reason you gave" : "Reason from the seller"}:{" "}
            {offer.closed_reason}
          </p>
        </Notice>
      ) : null}
      {offer.contacts ? (
        <Notice tone="success">
          <p className="font-medium">Offer accepted. Contact each other to complete the sale:</p>
          <p>
            Seller: {offer.contacts.seller.name}, {offer.contacts.seller.email}{" "}
            {offer.contacts.seller.phone}
          </p>
          <p>
            Buyer: {offer.contacts.buyer.name}, {offer.contacts.buyer.email}{" "}
            {offer.contacts.buyer.phone}
          </p>
          <p className="text-textMuted mt-1 text-sm">
            VRC Rides doesn&apos;t handle payment, escrow or title transfer. Meet safely, verify the
            title and use a secure payment method.
          </p>
        </Notice>
      ) : null}
      {offer.can_respond ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" loading={busy} onClick={() => setConfirming(true)}>
            Accept
          </Button>
          <Button
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() => setShowCounter((v) => !v)}
          >
            Counter
          </Button>
          <Button size="sm" variant="ghost" loading={busy} onClick={() => setDeclining(true)}>
            Decline
          </Button>
        </div>
      ) : null}
      {offer.status === "pending" && offer.viewer_party === offer.made_by ? (
        <Button size="sm" variant="secondary" loading={busy} onClick={() => act("withdraw")}>
          Withdraw
        </Button>
      ) : null}
      {showCounter ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-[min(14em,100%)]">
            <Input
              label={`Counter amount (${offer.currency})`}
              type="number"
              min={1}
              value={counter}
              onChange={(e) => setCounter(e.target.value)}
            />
          </div>
          <Button disabled={!counter} loading={busy} onClick={() => setConfirmCounter(true)}>
            Send
          </Button>
        </div>
      ) : null}
      <Modal open={confirming} title="Accept this offer?" onClose={() => setConfirming(false)}>
        <div className="space-y-fl-s" data-testid="confirm-offer">
          <p>
            {mine
              ? `You accept ${money(offer.amount, offer.currency)} from ${offer.buyer_name}. The listing goes under offer, the other offers are closed, and you and the buyer see each other's contact details.`
              : `You accept ${money(offer.amount, offer.currency)}. The seller and you see each other's contact details to complete the sale.`}
          </p>
          <p className="text-textMuted text-sm">
            VRC Rides does not handle payment or title transfer.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              loading={busy}
              onClick={async () => {
                await act("accept");
                setConfirming(false);
              }}
            >
              Yes, accept
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Go back
            </Button>
          </div>
        </div>
      </Modal>
      <Modal
        open={confirmCounter}
        title="Send this counter-offer?"
        onClose={() => setConfirmCounter(false)}
      >
        <div className="space-y-fl-s" data-testid="confirm-counter">
          <p>
            You counter with {money(counter, offer.currency)}. The other side has until the offer
            deadline to answer.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              loading={busy}
              onClick={() =>
                void run(async () => {
                  await market.counter(offer.id, counter, "");
                  setConfirmCounter(false);
                  setShowCounter(false);
                  onChange();
                })
              }
            >
              Yes, send
            </Button>
            <Button variant="secondary" onClick={() => setConfirmCounter(false)}>
              Go back
            </Button>
          </div>
        </div>
      </Modal>
      <Modal open={declining} title="Decline this offer?" onClose={() => setDeclining(false)}>
        <div className="space-y-fl-s" data-testid="confirm-decline">
          <p>
            You decline {money(offer.amount, offer.currency)}
            {mine ? ` from ${offer.buyer_name}` : ""}. The offer is closed and it cannot be undone.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              loading={busy}
              onClick={async () => {
                await act("decline");
                setDeclining(false);
              }}
            >
              Yes, decline
            </Button>
            <Button variant="secondary" onClick={() => setDeclining(false)}>
              Go back
            </Button>
          </div>
        </div>
      </Modal>
      <FormError message={error} />
    </Card>
  );
}
