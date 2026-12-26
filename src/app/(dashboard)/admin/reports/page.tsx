"use client";

import { useState } from "react";

import { AdminQueues } from "@/components/features/AdminQueues";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { localDate } from "@/lib/format";
import { admin, rows } from "@/lib/vrc";

const TARGET: Record<string, (id: number) => string> = {
  vehicle: (id) => `/vehicles/${id}`,
  sale_listing: (id) => `/buy/${id}`,
};

export default function ReportsPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.reports());
  const [notes, setNotes] = useState<Record<number, string>>({});
  return (
    <div>
      <PageTitle
        title="Reports"
        subtitle="Members' reports of messages, listings, reviews and members."
      />
      <AdminQueues current="reports" />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <div className="space-y-fl-s">
              {rows(d).map((r) => (
                <Card key={r.id} className="space-y-2 p-4 text-sm">
                  <p className="font-medium">
                    {r.kind.replace("_", " ")} #{r.object_id}, {r.reason.replace("_", " ")},{" "}
                    {localDate(r.created_at)}
                  </p>
                  {TARGET[r.kind] ? (
                    <a
                      className="link"
                      href={TARGET[r.kind](r.object_id)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open
                    </a>
                  ) : null}
                  {r.details ? <p>{r.details}</p> : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label="Resolution note"
                      placeholder="Note"
                      className="border-border rounded-md border px-2 py-1"
                      value={notes[r.id] ?? ""}
                      onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                    />
                    <Button
                      size="sm"
                      onClick={async () => {
                        await admin.resolveReport(r.id, "resolved", notes[r.id] ?? "");
                        await reload();
                      }}
                    >
                      Resolved
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await admin.resolveReport(r.id, "dismissed", notes[r.id] ?? "");
                        await reload();
                      }}
                    >
                      Dismiss
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Empty message="No open reports." />
          )
        }
      </Async>
    </div>
  );
}
