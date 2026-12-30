"use client";

import { OfferItem } from "@/components/features/OfferItem";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { offersWaitingFirst } from "@/lib/format";
import { market, rows } from "@/lib/vrc";

/** Offers buyers made on the person's own cars for sale. Offers they made as a buyer are on the Buying page. */
export default function OffersPage(): JSX.Element {
  const offers = useLoad(() => market.myOffers("seller"));
  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="Offers"
        subtitle="Offers buyers made on your cars for sale. Offers waiting for your answer come first."
      />
      <Async
        loading={offers.loading}
        error={offers.error}
        data={offers.data}
        onRetry={offers.reload}
      >
        {(d) =>
          rows(d).length ? (
            <div className="space-y-fl-s" data-testid="offers-received">
              {offersWaitingFirst(rows(d)).map((o) => (
                <OfferItem key={o.id} offer={o} onChange={offers.reload} showListing />
              ))}
            </div>
          ) : (
            <Empty
              message="No offers on your cars yet. Buyers can offer once a listing is published."
              action={{ label: "My listings", href: ROUTES.SELLING }}
            />
          )
        }
      </Async>
    </div>
  );
}
