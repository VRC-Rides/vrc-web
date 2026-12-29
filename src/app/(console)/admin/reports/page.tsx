"use client";

import Link from "next/link";
import { useState } from "react";

import { useConsole } from "@/components/admin/AdminShell";
import { ReasonAction } from "@/components/admin/parts";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { localDate } from "@/lib/format";
import { admin, rows } from "@/lib/vrc";

const KIND_WORD: Record<string, string> = {
  user: "Member",
  message: "Message",
  conversation: "Conversation",
  vehicle: "Rental listing",
  sale_listing: "Sale listing",
  review: "Review",
};
const REASON_WORD: Record<string, string> = {
  spam: "Spam or scam",
  abuse: "Harassment or abuse",
  fraud: "Fraud or misleading listing",
  off_platform: "Asked to pay outside the platform",
  other: "Other",
};

const STATES = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];

export default function ReportsPage(): JSX.Element {
  const [status, setStatus] = useState("open");
  const { reload: reloadMenu } = useConsole();
  const { data, loading, error, reload } = useLoad(() => admin.reports(status), [status]);
  const done = async (): Promise<void> => {
    await reload();
    reloadMenu();
  };
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="Reports"
        subtitle="Reports of members, listings, messages and reviews. Say what was done when you close one."
      />
      <Tabs label="Show" value={status} onChange={setStatus} options={STATES} />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <div className="space-y-fl-s">
              {rows(d).map((r) => (
                <Card key={r.id} className="space-y-3 p-4">
                  <p className="font-medium">
                    {KIND_WORD[r.kind] ?? r.kind} #{r.object_id}:{" "}
                    {REASON_WORD[r.reason] ?? r.reason}, {localDate(r.created_at)}
                  </p>
                  {r.details ? <p className="break-words">{r.details}</p> : null}
                  <div className="flex flex-wrap items-start gap-2">
                    {r.kind === "vehicle" ? (
                      <>
                        <Link className="link min-h-10 py-2" href={`/vehicles/${r.object_id}`}>
                          Open the car
                        </Link>
                        <ReasonAction
                          label="Hide car"
                          confirmLabel="Hide this car"
                          variant="danger"
                          onSubmit={async (reason) => {
                            await adminApi.carAction(r.object_id, "hide", reason);
                            await done();
                          }}
                        />
                      </>
                    ) : null}
                    {r.kind === "sale_listing" ? (
                      <>
                        <Link className="link min-h-10 py-2" href={`/buy/${r.object_id}`}>
                          Open the listing
                        </Link>
                        <ReasonAction
                          label="Hide listing"
                          confirmLabel="Hide this listing"
                          variant="danger"
                          onSubmit={async (reason) => {
                            await adminApi.listingAction(r.object_id, "hide", reason);
                            await done();
                          }}
                        />
                      </>
                    ) : null}
                    {r.kind === "user" ? (
                      <Link className="link min-h-10 py-2" href="/admin/people">
                        Find the person in People
                      </Link>
                    ) : null}
                    {r.status === "open" ? (
                      <>
                        <ReasonAction
                          label="Resolve"
                          confirmLabel="Mark as resolved"
                          variant="primary"
                          prompt="What was done (kept in the history)"
                          onSubmit={async (note) => {
                            await admin.resolveReport(r.id, "resolved", note);
                            await done();
                          }}
                        />
                        <ReasonAction
                          label="Dismiss"
                          confirmLabel="Dismiss this report"
                          prompt="Why it was dismissed (kept in the history)"
                          onSubmit={async (note) => {
                            await admin.resolveReport(r.id, "dismissed", note);
                            await done();
                          }}
                        />
                      </>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Empty message={status === "open" ? "No open reports." : "Nothing here."} />
          )
        }
      </Async>
    </div>
  );
}
