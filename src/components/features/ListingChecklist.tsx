import Link from "next/link";

import { ROUTES } from "@/lib/constants";
import type { ChecklistItem } from "@/lib/vrc";

const LINKS: Record<string, string> = {
  owner_approved: ROUTES.IDENTITY,
  payouts_enabled: ROUTES.PAYOUTS,
};

export function ListingChecklist({ items }: { items: ChecklistItem[] }): JSX.Element {
  return (
    <ul className="space-y-2" aria-label="Listing checklist">
      {items.map((item) => (
        <li key={item.code} className="flex items-center gap-2 text-sm">
          <span aria-hidden className={item.done ? "text-success" : "text-textMuted"}>
            {item.done ? "✓" : "○"}
          </span>
          <span className={item.done ? "text-textMuted line-through" : ""}>{item.label}</span>
          <span className="sr-only">{item.done ? "done" : "to do"}</span>
          {!item.done && LINKS[item.code] ? (
            <Link href={LINKS[item.code]} className="text-primary underline">
              Do this
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
