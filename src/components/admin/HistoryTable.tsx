import Link from "next/link";

import { DataTable } from "@/components/admin/parts";
import { whenText } from "@/lib/adminFormat";
import type { HistoryRow } from "@/lib/adminApi";

/** The history, read only: when (with the time zone), who, what, on what, what changed, and why. */
export function HistoryTable({ rows }: { rows: HistoryRow[] }): JSX.Element {
  if (!rows.length) return <p className="text-textMuted">Nothing recorded.</p>;
  return (
    <DataTable
      label="History"
      rows={rows}
      rowKey={(r) => r.id}
      columns={[
        { key: "when", label: "When", render: (r) => whenText(r.when) },
        {
          key: "actor",
          label: "Who",
          render: (r) =>
            r.actor_id ? (
              <Link className="link" href={`/admin/people/${r.actor_id}`}>
                {r.actor}
              </Link>
            ) : (
              r.actor
            ),
        },
        { key: "action", label: "What", render: (r) => r.action_text },
        {
          key: "object",
          label: "On",
          render: (r) =>
            r.object.href ? (
              <Link className="link" href={r.object.href}>
                {r.object.label}
              </Link>
            ) : (
              r.object.label
            ),
        },
        {
          key: "change",
          label: "Change",
          render: (r) => (
            <span>
              {r.change}
              {r.details ? <span className="text-textMuted block text-sm">{r.details}</span> : null}
              {r.technical ? (
                <details className="text-sm">
                  <summary className="link cursor-pointer">Technical details</summary>
                  <span className="text-textMuted block font-mono break-all">{r.technical}</span>
                </details>
              ) : null}
            </span>
          ),
        },
        { key: "reason", label: "Reason", render: (r) => r.reason },
      ]}
    />
  );
}
