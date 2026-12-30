"use client";

import Link from "next/link";

import { CarPhoto, photoUrl } from "@/components/features/Cards";
import { TradeBlockNotice } from "@/components/features/TradeBlockNotice";
import { useTradeBlock } from "@/lib/tradeBlock";
import { TodoList, useTodo } from "@/components/features/TodoList";
import { Async, Empty, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { carName, money } from "@/lib/format";
import { market } from "@/lib/vrc";

export default function SellingPage(): JSX.Element {
  const block = useTradeBlock();
  const { data, loading, error, reload } = useLoad(() => market.mine());
  const { items: todoItems } = useTodo();
  return (
    <div className="space-y-fl-m">
      <PageTitle
        title="My listings"
        subtitle="Your cars for sale, and offers waiting for your answer."
        actions={
          block ? undefined : (
            <Link href={ROUTES.SELLING_NEW} className={buttonClass("primary", "md")}>
              Sell a car
            </Link>
          )
        }
      />
      {block ? <TradeBlockNotice block={block} /> : null}
      <TodoList
        items={todoItems}
        kinds={["offer_to_answer", "listing_incomplete", "unread_messages"]}
      />
      <Notice>
        No listing fee, and VRC Rides takes no payment. Buyers make offers here. When you accept
        one, you both see each other&apos;s contact details and complete the sale yourselves.
      </Notice>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(items) =>
          items.length ? (
            <div className="gap-fl-s grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(22*var(--u))),1fr))]">
              {items.map((l) => (
                <Link
                  key={l.id}
                  href={`${ROUTES.SELLING}/${l.id}`}
                  className="group block min-w-0 rounded-md"
                >
                  <Card className="group-hover:border-text/40 flex gap-4 transition-colors">
                    <CarPhoto
                      src={photoUrl(l.images)}
                      alt=""
                      sizes="aspect-[4/3] w-28 shrink-0"
                      className="rounded-md text-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="t-card break-words">{carName(l)}</p>
                      <p className="price text-textMuted">{money(l.asking_price, l.currency)}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <StatusBadge status={l.status} />
                        {l.status === "draft" ? (
                          <span className="text-warning text-sm font-semibold">
                            {l.publish_issues.length
                              ? `${l.publish_issues.length} to do`
                              : "Ready to publish"}
                          </span>
                        ) : null}
                        {l.open_offer_count ? (
                          <span className="text-warning text-sm font-semibold">
                            {l.open_offer_count} open{" "}
                            {l.open_offer_count === 1 ? "offer" : "offers"}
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
              message="You have no cars for sale yet. Listing is free and takes a few minutes."
              action={block ? undefined : { label: "Sell a car", href: ROUTES.SELLING_NEW }}
            />
          )
        }
      </Async>
    </div>
  );
}
