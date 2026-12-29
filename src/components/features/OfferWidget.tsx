"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Notice } from "@/components/common/States";
import { TextArea } from "@/components/common/Fields";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { JumpBar } from "@/components/features/JumpBar";
import { Input } from "@/components/ui/Input";
import { ROUTES } from "@/lib/constants";
import { money } from "@/lib/format";
import { useAction } from "@/hooks/useLoad";
import { errorMessage, inbox, market, type Offer, type SaleListing } from "@/lib/vrc";
import { TradeBlockNotice } from "@/components/features/TradeBlockNotice";
import { useTradeBlock } from "@/lib/tradeBlock";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Who is looking at this listing. The page itself is fetched without a login (so it can be cached),
 * which means it cannot know the viewer: ask again as the signed-in person. `ready` turns true once
 * that is known (at once for a visitor); `offer` is the buyer's open offer or counter-offer, if any.
 */
/** "Save" on a sale page, left out for the seller: nobody saves their own car. */
export function ListingSave({ listing }: { listing: SaleListing }): JSX.Element | null {
  const viewer = useListingViewer(listing);
  return viewer.isSeller ? null : <FavoriteButton listing={listing.id} />;
}

export function useListingViewer(listing: SaleListing): {
  ready: boolean;
  isSeller: boolean;
  offer: Offer | null;
  reload: () => void;
} {
  const { user } = useAuth();
  const [state, setState] = useState<{
    isSeller: boolean;
    offer: Offer | null;
    for: string | null;
  }>({
    isSeller: listing.is_seller,
    offer: null,
    for: null,
  });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    if (!user) return;
    let live = true;
    void (async () => {
      try {
        const own = (await market.get(listing.id)).data;
        if (own.is_seller) {
          if (live) setState({ isSeller: true, offer: null, for: user.id });
          return;
        }
        const offers = (await market.listingOffers(listing.id)).data;
        const open = offers.find((o) => o.status === "pending") ?? null;
        if (live) setState({ isSeller: false, offer: open, for: user.id });
      } catch {
        // Not able to tell: show the plain buyer view; the server still refuses anything not allowed.
        if (live) setState({ isSeller: false, offer: null, for: user.id });
      }
    })();
    return () => {
      live = false;
    };
  }, [user, listing.id, tick]);
  return {
    ready: !user || state.for === user.id,
    isSeller: user ? state.isSeller : false,
    offer: user ? state.offer : null,
    reload,
  };
}

/** The bar that jumps to the offer box on phones: its words follow who is looking. */
export function ListingJumpBar({
  listing,
  price,
}: {
  listing: SaleListing;
  price: string;
}): JSX.Element | null {
  const { isSeller, offer } = useListingViewer(listing);
  if (!isSeller && listing.status !== "active" && listing.status !== "under_offer") return null;
  return (
    <JumpBar
      targetId="offer"
      price={price}
      label={
        isSeller
          ? "Manage listing"
          : offer
            ? "Your offer"
            : listing.negotiable
              ? "Make an offer"
              : "Offer asking price"
      }
    />
  );
}

export function OfferWidget({ listing }: { listing: SaleListing }): JSX.Element {
  const router = useRouter();
  const block = useTradeBlock();
  const { user } = useAuth();
  const viewer = useListingViewer(listing);
  const [amount, setAmount] = useState(listing.negotiable ? "" : listing.asking_price);
  const [message, setMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Two buttons first; the form for the one clicked opens in place.
  const [open, setOpen] = useState<"offer" | "question" | null>(null);

  const loginHref = `${ROUTES.LOGIN}?next=/buy/${listing.id}`;
  if (viewer.isSeller) {
    return (
      <Card className="border-border space-y-fl-s border border-t-[calc(0.35*var(--u))] border-t-[hsl(var(--panel))] bg-white p-[max(1.2rem,1.6vw)]">
        <p className="flex items-baseline justify-between gap-3">
          <span className="price font-serif text-[length:var(--step-3)] leading-[1.1] font-medium">
            {money(listing.asking_price, listing.currency)}
          </span>
          <span className="text-textMuted">
            {listing.negotiable ? "Open to offers" : "Fixed price"}
          </span>
        </p>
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
    <Card className="border-border space-y-[0.8em] border border-t-[calc(0.35*var(--u))] border-t-[hsl(var(--panel))] bg-white p-[max(1rem,1.3vw)]">
      <p className="flex items-baseline justify-between gap-3">
        <span className="price font-serif text-[length:var(--step-3)] leading-[1.1] font-medium">
          {money(listing.asking_price, listing.currency)}
        </span>
        <span className="text-textMuted">
          {listing.negotiable ? "Open to offers" : "Fixed price"}
        </span>
      </p>
      {listing.status !== "active" && listing.status !== "under_offer" ? (
        <Notice tone="warning">This car is no longer available.</Notice>
      ) : done ? (
        <Notice tone="success">
          {done}{" "}
          <Link className="link" href={ROUTES.BUYING}>
            See my offers
          </Link>
        </Notice>
      ) : viewer.offer && open !== "question" ? (
        <>
          <OpenOffer
            offer={viewer.offer}
            onChange={() => {
              setDone(null);
              viewer.reload();
            }}
          />
          <Button variant="secondary" className="w-full" onClick={() => setOpen("question")}>
            Ask a question
          </Button>
        </>
      ) : open === "offer" ? (
        <>
          <Input
            label={`Your offer (${listing.currency})`}
            type="number"
            min={1}
            value={amount}
            readOnly={!listing.negotiable}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
          <TextArea
            label="Message (optional)"
            value={message}
            maxLength={2000}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="flex gap-[0.5em]">
            <Button
              className="flex-1"
              disabled={!(Number(amount) > 0)}
              loading={busy}
              onClick={offer}
            >
              {listing.negotiable
                ? "Send offer"
                : `Offer ${money(listing.asking_price, listing.currency)}`}
            </Button>
            <Button variant="secondary" onClick={() => setOpen(null)}>
              Cancel
            </Button>
          </div>
        </>
      ) : open === "question" ? (
        <>
          <TextArea
            label="Ask the seller a question"
            value={question}
            maxLength={4000}
            onChange={(e) => setQuestion(e.target.value)}
            autoFocus
          />
          <div className="flex gap-[0.5em]">
            <Button className="flex-1" disabled={!question.trim()} loading={busy} onClick={ask}>
              Send question
            </Button>
            <Button variant="secondary" onClick={() => setOpen(null)}>
              Cancel
            </Button>
          </div>
        </>
      ) : block ? (
        <TradeBlockNotice block={block} />
      ) : (
        <div className="grid gap-[0.5em]">
          {listing.status === "active" && viewer.ready ? (
            <Button
              className="w-full"
              onClick={() => (user ? setOpen("offer") : router.push(loginHref))}
            >
              {listing.negotiable ? "Make an offer" : "Offer asking price"}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => (user ? setOpen("question") : router.push(loginHref))}
          >
            Ask a question
          </Button>
        </div>
      )}
      {listing.status === "under_offer" ? (
        <p className="text-textMuted text-sm">This car is under offer. New offers are paused.</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
      <p className="text-textMuted text-sm">{listing.sale_note}</p>
    </Card>
  );
}

/** The buyer's open offer on this car: waiting for the seller, or a counter-offer to answer. */
function OpenOffer({ offer, onChange }: { offer: Offer; onChange: () => void }): JSX.Element {
  const { busy, error, run } = useAction();
  const amount = money(offer.amount, offer.currency);
  if (offer.made_by === "seller") {
    return (
      <div className="space-y-[0.5em]">
        <p>The seller countered: {amount}.</p>
        <Link className={buttonClass("primary", "md", "w-full")} href={ROUTES.BUYING}>
          Answer
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-[0.5em]">
      <p>Your offer of {amount} is waiting for the seller.</p>
      <div className="flex flex-wrap gap-[0.5em]">
        <Button
          variant="secondary"
          loading={busy}
          onClick={() =>
            run(async () => {
              await market.respond(offer.id, "withdraw");
              onChange();
            })
          }
        >
          Withdraw
        </Button>
        <Link className={buttonClass("ghost", "md")} href={ROUTES.BUYING}>
          See my offers
        </Link>
      </div>
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
