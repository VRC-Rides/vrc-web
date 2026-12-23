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
  return (
    <div>
      <PageTitle title="Messages" subtitle="Conversations about your bookings and sale listings." />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <ul className="space-y-2">
              {rows(d).map((c) => (
                <li key={c.id}>
                  <Link href={`${ROUTES.MESSAGES}/${c.id}`}>
                    <Card className="hover:border-primary/40 flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="font-medium">
                          {c.other_party?.first_name ?? "Member"} ·{" "}
                          <span className="text-textMuted">{c.subject.title}</span>
                        </p>
                        <p className="text-textMuted truncate text-sm">
                          {c.last_message || "No messages yet"}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        {c.last_message_at ? (
                          <p className="text-textMuted">{localDate(c.last_message_at)}</p>
                        ) : null}
                        {c.unread_count ? (
                          <span className="bg-primary rounded-full px-2 py-0.5 text-white">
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
            <Empty message="No messages yet. Start one from a booking or a car for sale." />
          )
        }
      </Async>
    </div>
  );
}
