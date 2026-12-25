import Link from "next/link";

import { ROUTES } from "@/lib/constants";
import type { ChecklistItem } from "@/lib/vrc";

const LINKS: Record<string, string> = {
  owner_approved: ROUTES.IDENTITY,
  payouts_enabled: ROUTES.PAYOUTS,
};

export function ListingChecklist({ items }: { items: ChecklistItem[] }): JSX.Element {
  return (
    <ul className="space-y-1" aria-label="Listing checklist">
      {items.map((item) => (
        <li key={item.code} className="flex min-h-10 flex-wrap items-center gap-x-2.5">
          <span
            aria-hidden
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-sm ${item.done ? "border-success bg-success text-white" : "border-border text-textMuted"}`}
          >
            {item.done ? "✓" : ""}
          </span>
          <span className={item.done ? "text-textMuted" : ""}>
            {item.done ? item.label : (item.todo ?? item.label)}
          </span>
          <span className="sr-only">{item.done ? "done" : "to do"}</span>
          {!item.done && LINKS[item.code] ? (
            <Link href={LINKS[item.code]} className="link">
              Do this
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
