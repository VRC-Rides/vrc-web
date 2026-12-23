"use client";

import Link from "next/link";

import { OfferItem } from "@/components/features/OfferItem";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { market, rows, saved } from "@/lib/vrc";

export default function BuyingPage(): JSX.Element {
  const offers = useLoad(() => market.myOffers("buyer"));
  const favs = useLoad(() => saved.favorites());
  const searches = useLoad(() => saved.searches());

  return (
    <div className="space-y-8">
      <PageTitle title="Buying" subtitle="Your offers, saved cars and saved searches." />
      <section className="space-y-3">
        <h2 className="font-semibold">My offers</h2>
        <Async
          loading={offers.loading}
          error={offers.error}
          data={offers.data}
          onRetry={offers.reload}
        >
          {(d) =>
            rows(d).length ? (
              <div className="space-y-3">
                {rows(d).map((o) => (
                  <OfferItem key={o.id} offer={o} onChange={offers.reload} showListing />
                ))}
              </div>
            ) : (
              <Empty
                message="You haven't made any offers."
                action={{ label: "Browse cars for sale", href: ROUTES.BUY }}
              />
            )
          }
        </Async>
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">Saved cars</h2>
        <Async loading={favs.loading} error={favs.error} data={favs.data} onRetry={favs.reload}>
          {(d) =>
            rows(d).length ? (
              <ul className="space-y-2">
                {rows(d).map((f) => (
                  <li key={f.id} className="flex items-center justify-between text-sm">
                    <Link
                      className="text-primary underline"
                      href={f.vehicle ? `/vehicles/${f.vehicle}` : `/buy/${f.sale_listing}`}
                    >
                      {f.vehicle ? `Rental car #${f.vehicle}` : `Car for sale #${f.sale_listing}`}
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await saved.removeFavorite(f.id);
                        await favs.reload();
                      }}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-textMuted text-sm">Tap ♡ Save on any car to keep it here.</p>
            )
          }
        </Async>
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">Saved searches</h2>
        <Async
          loading={searches.loading}
          error={searches.error}
          data={searches.data}
          onRetry={searches.reload}
        >
          {(d) =>
            rows(d).length ? (
              <div className="space-y-2">
                {rows(d).map((s) => (
                  <Card key={s.id} className="flex items-center justify-between p-3 text-sm">
                    <Link
                      className="text-primary underline"
                      href={`${s.kind === "rent" ? "/vehicles" : "/buy"}?${new URLSearchParams(s.params)}`}
                    >
                      {s.kind === "rent" ? "Rent" : "Buy"}: {s.name}
                    </Link>
                    <span className="flex items-center gap-2">
                      {s.alerts_enabled ? (
                        <span className="text-textMuted">Email alerts on</span>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await saved.removeSearch(s.id);
                          await searches.reload();
                        }}
                      >
                        Delete
                      </Button>
                    </span>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-textMuted text-sm">
                Save a search from the Rent or Buy pages to get an email when new cars match.
              </p>
            )
          }
        </Async>
      </section>
    </div>
  );
}
