"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { DocumentViewer, type DocRef } from "@/components/admin/DocumentViewer";
import { Facts, Field } from "@/components/admin/parts";
import { FormError, TextArea } from "@/components/common/Fields";
import { Notice } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { useAction } from "@/hooks/useLoad";
import { adminBookingHref } from "@/lib/constants";
import { localDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface Review {
  key: string;
  id: number;
  title: string;
  /** Who it is about, for the list. */
  sub: string;
  deadline?: string | null;
  /** The car's time zone (IANA) for the pickup and the deadline. */
  timezone?: string | null;
  booking?: number | null;
  /** The pickup day of the booking this is needed for. */
  pickup?: string | null;
  /** Other accounts with the same license number. */
  duplicates?: { id: string; name: string; href: string }[];
  since?: string | null;
  warnings: string[];
  facts: [string, string][];
  docs: DocRef[];
  /** "pending" and "submitted" are waiting; the others were decided and can be corrected. */
  decided?: "verified" | "rejected" | null;
  approveLabel: string;
  denyLabel: string;
  approve: () => Promise<unknown>;
  deny: (reason: string) => Promise<unknown>;
}

/** One item under review: its typed details beside the large document, and the decision. */
export function ReviewPanel({
  review,
  onDecided,
}: {
  review: Review;
  onDecided: () => void;
}): JSX.Element {
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [shown, setShown] = useState(review.docs[0]?.field ?? "");
  const [step, setStep] = useState<"none" | "approve" | "deny">("none");
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();

  const onOpened = useCallback((field: string) => {
    setOpened((s) => (s.has(field) ? s : new Set(s).add(field)));
  }, []);
  const missing = review.docs.filter((d) => !opened.has(d.field));
  const doc = review.docs.find((d) => d.field === shown) ?? review.docs[0];
  const approving = review.decided !== "verified";
  const denying = review.decided !== "rejected";

  return (
    <article className="space-y-fl-s" aria-label={review.title}>
      <header>
        <h2 className="t-h3 break-words">{review.title}</h2>
        <p className="text-textMuted text-sm">
          {review.sub}
          {review.booking ? (
            <>
              {", "}
              <Link className="link" href={adminBookingHref(review.booking)}>
                booking #{review.booking}
              </Link>
            </>
          ) : (
            ", No active booking"
          )}
        </p>
        {review.duplicates?.length ? (
          <p className="text-warning mt-1" data-testid="duplicate-license">
            The same license number is on another account:{" "}
            {review.duplicates.map((d, i) => (
              <span key={d.id}>
                {i ? ", " : ""}
                <Link className="link" href={d.href}>
                  {d.name}
                </Link>
              </span>
            ))}
          </p>
        ) : null}
        {review.pickup ? (
          <p className="text-sm" data-testid="pickup-date">
            Pickup {localDate(review.pickup, review.timezone ?? undefined, true)}
          </p>
        ) : null}
        {review.deadline ? (
          <p className="text-warning mt-1 font-semibold" data-testid="hold-deadline">
            Card held, decide by {localDate(review.deadline, review.timezone ?? undefined, true)}
          </p>
        ) : null}
      </header>
      {review.warnings.length ? (
        <Notice tone="warning">
          <p className="font-semibold">Check before approving</p>
          <ul className="mt-1 list-disc pl-5" data-testid="license-warnings">
            {review.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Notice>
      ) : null}
      <div className="gap-fl-m grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr))] items-start">
        <Facts>
          {review.facts.map(([k, v]) => (
            <Field key={k} label={k}>
              {v}
            </Field>
          ))}
        </Facts>
        <div className="[grid-column:span_1] space-y-2 min-[70rem]:[grid-column:span_1]">
          {review.docs.length === 0 ? (
            <p className="text-textMuted">No document was uploaded.</p>
          ) : (
            <>
              {review.docs.length > 1 ? (
                <div role="tablist" aria-label="Documents" className="flex flex-wrap gap-x-5">
                  {review.docs.map((d) => (
                    <button
                      key={d.field}
                      type="button"
                      role="tab"
                      aria-selected={shown === d.field}
                      onClick={() => setShown(d.field)}
                      className={cn(
                        "min-h-10 border-b-[3px] py-1",
                        shown === d.field
                          ? "border-primary font-bold"
                          : "text-textMuted border-transparent",
                      )}
                    >
                      {d.label}
                      {opened.has(d.field) ? " (opened)" : ""}
                    </button>
                  ))}
                </div>
              ) : null}
              {doc ? <DocumentViewer key={doc.path} doc={doc} onOpened={onOpened} /> : null}
            </>
          )}
        </div>
      </div>

      {review.decided ? (
        <p className="text-textMuted text-sm">
          Currently {review.decided}. A correction is kept in the history.
        </p>
      ) : null}
      {missing.length ? (
        <p className="text-textMuted text-sm" data-testid="unopened-note">
          Open {missing.map((d) => d.label).join(" and ")} before approving.
        </p>
      ) : null}

      {step === "none" ? (
        <div className="flex flex-wrap gap-2">
          {approving ? (
            <Button
              size="sm"
              disabled={missing.length > 0}
              onClick={() => setStep("approve")}
              aria-label={review.decided ? review.approveLabel : undefined}
            >
              {review.approveLabel}
            </Button>
          ) : null}
          {denying ? (
            <Button size="sm" variant="danger" onClick={() => setStep("deny")}>
              {review.denyLabel}
            </Button>
          ) : null}
        </div>
      ) : null}

      {step === "approve" ? (
        <div
          className="border-border max-w-xl space-y-2 border p-3"
          role="group"
          aria-label="Confirm"
        >
          <p>
            {review.approveLabel} for {review.sub}?
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              loading={busy}
              onClick={async () => {
                if (await run(review.approve)) onDecided();
              }}
            >
              Yes, {review.approveLabel.toLowerCase()}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setStep("none")}>
              Go back
            </Button>
          </div>
        </div>
      ) : null}
      {step === "deny" ? (
        <div
          className="border-border max-w-xl space-y-2 border p-3"
          role="group"
          aria-label="Confirm"
        >
          <TextArea
            label="Reason (sent to the member)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="danger"
              loading={busy}
              disabled={!reason.trim()}
              onClick={async () => {
                if (await run(() => review.deny(reason.trim()))) onDecided();
              }}
            >
              Confirm: {review.denyLabel.toLowerCase()}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setStep("none")}>
              Go back
            </Button>
          </div>
        </div>
      ) : null}
      <FormError message={error} />
    </article>
  );
}
