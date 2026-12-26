"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Notice } from "@/components/common/States";
import { TextArea } from "@/components/common/Fields";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { ROUTES } from "@/lib/constants";
import { money } from "@/lib/format";
import { errorMessage, inbox, market, type SaleListing } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

export function OfferWidget({ listing }: { listing: SaleListing }): JSX.Element {
  const router = useRouter();
  const { user } = useAuth();
  const [amount, setAmount] = useState(listing.negotiable ? "" : listing.asking_price);
  const [message, setMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loginHref = `${ROUTES.LOGIN}?next=/buy/${listing.id}`;
  if (listing.is_seller) {
    return (
      <Card className="border-border space-y-fl-s border border-t-[calc(0.35*var(--u))] border-t-[hsl(var(--panel))] bg-white p-[max(1.2rem,1.6vw)]">
        <p className="mb-3">This is your listing.</p>
        <Link
          href={`/dashboard/selling/${listing.id}`}
          className={buttonClass("primary", "md", "w-full")}
        >
          Manage listing &amp; offers
        </Link>
      </Card>
    );
  }

  async function offer(): Promise<void> {
    if (!user) return router.push(loginHref);
    setBusy(true);
    setError(null);
    try {
      await market.makeOffer(listing.id, amount, message);
      setDone("Offer sent. The seller has 72 hours to respond. We'll email you.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function ask(): Promise<void> {
    if (!user) return router.push(loginHref);
    setBusy(true);
    setError(null);
    try {
      const res = await inbox.start({ sale_listing: listing.id, body: question });
      router.push(`/dashboard/messages/${res.data.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Card className="border-border space-y-fl-s border border-t-[calc(0.35*var(--u))] border-t-[hsl(var(--panel))] bg-white p-[max(1.2rem,1.6vw)]">
      <p>
        <span className="price font-serif text-[length:var(--step-3)] leading-[1.1] font-medium">
          {money(listing.asking_price, listing.currency)}
        </span>
        <span className="text-textMuted mt-[0.2em] block">
          {listing.negotiable ? "Open to offers" : "Fixed price"}
        </span>
      </p>
      {listing.status !== "active" ? (
        <Notice tone="warning">
          {listing.status === "under_offer"
            ? "This car is under offer. New offers are paused."
            : "This car is no longer available."}
        </Notice>
      ) : done ? (
        <Notice tone="success">
          {done}{" "}
          <Link className="link" href={ROUTES.BUYING}>
            See my offers
          </Link>
        </Notice>
      ) : (
        <>
          <Input
            label={`Your offer (${listing.currency})`}
            type="number"
            min={1}
            value={amount}
            readOnly={!listing.negotiable}
            onChange={(e) => setAmount(e.target.value)}
          />
          <TextArea
            label="Message (optional)"
            value={message}
            maxLength={2000}
            onChange={(e) => setMessage(e.target.value)}
          />
          <Button className="w-full" disabled={!amount} loading={busy} onClick={offer}>
            {listing.negotiable ? "Make an offer" : "Offer asking price"}
          </Button>
        </>
      )}
      {listing.status === "active" || listing.status === "under_offer" ? (
        <div className="border-border space-y-2 border-t pt-4">
          <TextArea
            label="Ask the seller a question"
            value={question}
            maxLength={4000}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <Button
            variant="secondary"
            className="w-full"
            disabled={!question.trim()}
            loading={busy}
            onClick={ask}
          >
            Send question
          </Button>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
      <p>{listing.sale_note}</p>
    </Card>
  );
}
