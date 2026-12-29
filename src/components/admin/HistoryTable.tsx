import { DataTable } from "@/components/admin/parts";
import { actionText } from "@/lib/adminFormat";
import type { HistoryRow } from "@/lib/adminApi";
import { localDate } from "@/lib/format";

/** The history, read only: when, who, what, on what, before and after, and why. */
export function HistoryTable({ rows }: { rows: HistoryRow[] }): JSX.Element {
  if (!rows.length) return <p className="text-textMuted">Nothing recorded.</p>;
  return (
    <DataTable
      label="History"
      rows={rows}
      rowKey={(r) => r.id}
      columns={[
        { key: "when", label: "When", render: (r) => localDate(r.when, undefined, true) },
        { key: "actor", label: "Who", render: (r) => r.actor },
        { key: "action", label: "What", render: (r) => actionText(r.action) },
        {
          key: "object",
          label: "On",
          render: (r) => `${r.object_type.replaceAll("_", " ")} ${r.object_id}`,
        },
        {
          key: "change",
          label: "Before, then after",
          render: (r) =>
            r.before || r.after ? `${r.before || "none"} → ${r.after || "none"}` : "",
        },
        { key: "reason", label: "Reason", render: (r) => r.reason },
      ]}
    />
  );
}
