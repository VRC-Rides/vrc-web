"use client";

import Link from "next/link";

import { Async, Empty, PageTitle } from "@/components/common/States";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { localDate } from "@/lib/format";
import { inbox, rows } from "@/lib/vrc";

export default function MessagesPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => inbox.list());
  const unread = rows(data).reduce((n, c) => n + c.unread_count, 0);
  return (
    <div>
      <PageTitle
        title="Messages"
        subtitle={
          unread
            ? `${unread} unread. Open a conversation to answer.`
            : "Conversations about your bookings and sale listings."
        }
      />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <ul className="space-y-fl-xs">
              {rows(d).map((c) => (
                <li key={c.id}>
                  <Link href={`${ROUTES.MESSAGES}/${c.id}`} className="group block rounded-md">
                    <Card className="group-hover:border-text/40 flex items-center justify-between gap-3 transition-colors">
                      <div className="min-w-0">
                        <p className="t-card">
                          {c.other_party?.first_name ?? "Member"},{" "}
                          <span className="text-textMuted font-normal">{c.subject.title}</span>
                        </p>
                        <p className="text-textMuted truncate">
                          {c.last_message || "No messages yet"}
                        </p>
                      </div>
                      <div className="space-y-1 text-right text-sm">
                        {c.last_message_at ? (
                          <p className="text-textMuted">{localDate(c.last_message_at)}</p>
                        ) : null}
                        {c.unread_count ? (
                          <span className="bg-primary inline-block min-w-6 rounded-md px-2 py-0.5 text-center font-semibold text-white">
                            {c.unread_count}
                          </span>
                        ) : null}
                      </div>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              message="No messages yet. Start one from a booking or a car for sale."
              action={{ label: "Find a car", href: ROUTES.VEHICLES }}
            />
          )
        }
      </Async>
    </div>
  );
}
