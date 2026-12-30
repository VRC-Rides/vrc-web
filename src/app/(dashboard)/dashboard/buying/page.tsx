"use client";

import Link from "next/link";

import { OfferItem } from "@/components/features/OfferItem";
import { TodoList, useTodo } from "@/components/features/TodoList";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { carName } from "@/lib/format";
import { savedExtras, savedSearchHref } from "@/lib/search";
import { cars, market, rows, saved, type Favorite } from "@/lib/vrc";

/** The car's name, looked up from its id; the number until it loads. */
function SavedName({ f }: { f: Favorite }): JSX.Element {
  const { data } = useLoad(
    async (): Promise<{
      data: { title?: string; year: number; make: string; model: string };
    }> => (f.vehicle ? cars.get(f.vehicle) : market.get(f.sale_listing as number)),
  );
  const href = f.vehicle ? `/vehicles/${f.vehicle}` : `/buy/${f.sale_listing}`;
  const name = data
    ? f.vehicle
      ? `${data.year} ${data.make} ${data.model}`
      : carName(data)
    : f.vehicle
      ? `Rental car #${f.vehicle}`
      : `Car for sale #${f.sale_listing}`;
  return (
    <Link className="link" href={href}>
      {name}
      <span className="text-textMuted no-underline">{f.vehicle ? ", to rent" : ", for sale"}</span>
    </Link>
  );
}

export default function BuyingPage(): JSX.Element {
  const { items } = useTodo();
  const offers = useLoad(() => market.myOffers("buyer"));
  const favs = useLoad(() => saved.favorites());
  const searches = useLoad(() => saved.searches());

  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="Buying"
        subtitle="Offers you made on cars for sale, the cars you saved, and searches that email you."
      />
      <TodoList items={items} kinds={["counter_to_answer", "unread_messages"]} />
      <section className="space-y-fl-s">
        <h2 className="t-h3">Offers I made</h2>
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
                    <SavedName f={f} />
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
                message="Save a car you like, to rent or to buy, and it will wait for you here."
                action={{ label: "Browse cars for sale", href: ROUTES.BUY }}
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
                    <span>
                      <Link className="link" href={savedSearchHref(s.kind, s.params)}>
                        {s.kind === "rent" ? "Rent" : "Buy"}: {s.name}
                      </Link>
                      {savedExtras(s.params, s.dates_passed).map((line) => (
                        <span key={line} className="text-textMuted block" data-testid="saved-extra">
                          {line}
                        </span>
                      ))}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-textMuted" data-testid="alerts-state">
                        {s.alerts_enabled ? "Email alerts on" : "Email alerts off"}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await saved.setSearchAlerts(s.id, !s.alerts_enabled);
                          await searches.reload();
                        }}
                      >
                        {s.alerts_enabled ? "Turn alerts off" : "Turn alerts on"}
                      </Button>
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
