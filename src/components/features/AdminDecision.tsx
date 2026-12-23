"use client";

import { useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { useAction } from "@/hooks/useLoad";

/** Approve / reject with a required reason for rejections. */
export function AdminDecision({
  approveLabel = "Approve",
  onApprove,
  onReject,
}: {
  approveLabel?: string;
  onApprove: () => Promise<unknown>;
  onReject: (reason: string) => Promise<unknown>;
}): JSX.Element {
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <Button size="sm" loading={busy} onClick={() => run(onApprove)}>
          {approveLabel}
        </Button>
        <label className="sr-only" htmlFor="reason">
          Reason
        </label>
        <input
          id="reason"
          placeholder="Reason if rejecting (sent to the member)"
          className="border-border bg-surface min-w-64 flex-1 rounded-md border px-3 py-1.5 text-sm"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button
          size="sm"
          variant="danger"
          loading={busy}
          disabled={!reason.trim()}
          onClick={() => run(() => onReject(reason))}
        >
          Reject
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}
