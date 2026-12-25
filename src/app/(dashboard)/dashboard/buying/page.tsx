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
    <div className="space-y-fl-l">
      <PageTitle title="Buying" subtitle="Your offers, saved cars and saved searches." />
      <section className="space-y-fl-s">
        <h2 className="t-h3">My offers</h2>
        <Async
          loading={offers.loading}
          error={offers.error}
          data={offers.data}
          onRetry={offers.reload}
        >
          {(d) =>
            rows(d).length ? (
              <div className="space-y-fl-s">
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
      <section className="space-y-fl-s">
        <h2 className="t-h3">Saved cars</h2>
        <Async loading={favs.loading} error={favs.error} data={favs.data} onRetry={favs.reload}>
          {(d) =>
            rows(d).length ? (
              <ul className="space-y-2">
                {rows(d).map((f) => (
                  <li
                    key={f.id}
                    className="border-border flex min-h-12 items-center justify-between gap-3 border-b"
                  >
                    <Link
                      className="link"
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
              <Empty
                message="Save a car you like and it will wait for you here."
                action={{ label: "Browse cars to rent", href: ROUTES.VEHICLES }}
              />
            )
          }
        </Async>
      </section>
      <section className="space-y-fl-s">
        <h2 className="t-h3">Saved searches</h2>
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
                      className="link"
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
              <Empty message="Save a search on the Rent or Buy pages and we will email you when new cars match." />
            )
          }
        </Async>
      </section>
    </div>
  );
}
