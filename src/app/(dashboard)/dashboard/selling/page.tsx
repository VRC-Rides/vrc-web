/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
"use client";

import Link from "next/link";

import { photoUrl } from "@/components/features/Cards";
import { Async, Empty, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { money } from "@/lib/format";
import { market } from "@/lib/vrc";

export default function SellingPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => market.mine());
  return (
    <div className="space-y-5">
      <PageTitle
        title="Selling"
        subtitle="List a car for sale. No listing fee; VRC Rides takes no payment."
        actions={
          <Link href={ROUTES.SELLING_NEW}>
            <Button>Sell a car</Button>
          </Link>
        }
      />
      <Notice>
        Buyers make offers here. When you accept one, you both see each other&apos;s contact details
        and complete the sale yourselves.
      </Notice>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(items) =>
          items.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((l) => (
                <Link key={l.id} href={`${ROUTES.SELLING}/${l.id}`}>
                  <Card className="hover:border-primary/40 flex gap-4 p-4">
                    <img
                      src={photoUrl(l.images, l.era)}
                      alt=""
                      className="h-20 w-28 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{l.title}</p>
                      <p className="text-textMuted text-sm">{money(l.asking_price, l.currency)}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <StatusBadge status={l.status} />
                        {l.open_offer_count ? (
                          <span className="text-warning text-sm">
                            {l.open_offer_count} open offer(s)
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              message="You have no cars for sale."
              action={{ label: "Sell a car", href: ROUTES.SELLING_NEW }}
            />
          )
        }
      </Async>
    </div>
  );
}
