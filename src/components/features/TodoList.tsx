"use client";

import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { useLoad } from "@/hooks/useLoad";
import { localDate } from "@/lib/format";
import { todo, type TodoItem } from "@/lib/vrc";

const VERB: Record<string, string> = {
  booking_request: "Answer",
  offer_to_answer: "Answer",
  counter_to_answer: "Answer",
  payment_due: "Pay",
  trip_starting: "Open trip",
  trip_ending: "Open trip",
  check_in_needed: "Record check",
  check_out_needed: "Record check",
  difference_to_accept: "Review readings",
  deposit_card_needed: "Add a card",
  claim_to_answer: "Answer the claim",
  review_to_write: "Write review",
  unread_messages: "Read",
  license_needed: "Add license",
  payouts_setup: "Set up payouts",
  listing_incomplete: "Finish",
};

const DUE_WORD: Record<string, string> = {
  booking_request: "Answer by",
  offer_to_answer: "Answer by",
  counter_to_answer: "Answer by",
  payment_due: "Pay by",
  trip_starting: "Pickup",
  check_in_needed: "Pickup",
  trip_ending: "Return by",
  check_out_needed: "Return was due",
  deposit_card_needed: "Pickup",
  claim_to_answer: "Answer by",
};

/** What needs me now, from the API. Loads once; hides itself while loading or on error. */
export function useTodo(): { items: TodoItem[]; loaded: boolean } {
  const { data, loading, error } = useLoad(() => todo.mine());
  return { items: data?.items ?? [], loaded: !loading && !error };
}

export function TodoList({
  items,
  kinds,
  title = "What needs you now",
  emptyText,
}: {
  items: TodoItem[];
  /** Show only these kinds (the page's own). */
  kinds?: string[];
  title?: string;
  /** Shown when nothing needs doing; leave out to show nothing. */
  emptyText?: string;
}): JSX.Element | null {
  const shown = kinds ? items.filter((i) => kinds.includes(i.kind)) : items;
  if (!shown.length) {
    return emptyText ? (
      <p className="text-textMuted" data-testid="todo-empty">
        {emptyText}
      </p>
    ) : null;
  }
  return (
    <section aria-labelledby="todo-title" data-testid="todo-list">
      <h2 id="todo-title" className="t-h3 mb-fl-s">
        {title}
      </h2>
      <ul className="border-border border-t">
        {shown.map((item) => (
          <li
            key={item.kind}
            className="border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="break-words">{item.label}</p>
              {item.due_at ? (
                <p className="text-textMuted text-sm">
                  {DUE_WORD[item.kind] ?? "By"}{" "}
                  {item.due_text || localDate(item.due_at, undefined, true)}
                </p>
              ) : null}
            </div>
            <Link href={item.web_path} className={buttonClass("primary", "sm")}>
              {VERB[item.kind] ?? "Open"}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
