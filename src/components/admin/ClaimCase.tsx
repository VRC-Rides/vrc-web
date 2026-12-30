"use client";

import Link from "next/link";
import { useState } from "react";

import { FormError, TextArea } from "@/components/common/Fields";
import { Async, Notice } from "@/components/common/States";
import { ClaimView, claimWord } from "@/components/features/Claims";
import { PhotoThumbs, PhotoViewer, type PrivatePhoto } from "@/components/features/PhotoViewer";
import { checkPhotoList } from "@/components/features/PrivatePhotos";
import { Reading } from "@/components/features/TripSteps";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { ReasonAction } from "@/components/admin/parts";
import { useAction, useLoad } from "@/hooks/useLoad";
import { adminMoney } from "@/lib/adminMoney";
import { adminBookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import {
  admin,
  type ClaimCaseData,
  type ClaimOutcome,
  type ClaimPreview,
  type DamageClaim,
} from "@/lib/vrc";

const OUTCOMES: { value: ClaimOutcome; label: string }[] = [
  { value: "full", label: "Approve in full" },
  { value: "part", label: "Approve in part" },
  { value: "reject", label: "Reject" },
];

/** The decision: choose, see what it means in money, give the reason, confirm. */
export function DecisionPanel({
  claim,
  onDone,
}: {
  claim: DamageClaim;
  onDone: () => void;
}): JSX.Element {
  const [outcome, setOutcome] = useState<ClaimOutcome | "">("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<ClaimPreview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const look = useAction();
  const decide = useAction();
  const locked = !claim.can_decide;
  const cur = claim.currency;
  // Never offer an approval that would take nothing: with no deposit held, only rejecting is offered.
  const allowed = OUTCOMES.filter((o) =>
    (claim.outcomes ?? ["full", "part", "reject"]).includes(o.value),
  );
  const onlyReject = allowed.length === 1 && allowed[0].value === "reject";

  function change(fn: () => void): void {
    fn();
    setPreview(null);
    setProblem(null);
  }

  return (
    <Card className="space-y-fl-s" data-testid="decision-panel">
      <h2 className="t-card">Decision</h2>
      {locked ? (
        <Notice tone="warning">
          <p data-testid="decision-locked">
            Waiting for the renter&apos;s answer
            {claim.answer_due_text ? ` until ${claim.answer_due_text}` : ""}. You can decide once
            the renter has answered or the time has passed.
          </p>
        </Notice>
      ) : null}
      {onlyReject ? (
        <Notice>
          <p data-testid="decision-no-deposit">
            No deposit is held for this trip, so nothing can be taken through VRC Rides. The claim
            can only be rejected, with a reason that points the owner to other options.
          </p>
        </Notice>
      ) : null}
      <fieldset disabled={locked} className="space-y-fl-s">
        <legend className="text-sm font-semibold">Outcome</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {allowed.map((o) => (
            <label key={o.value} className="flex min-h-10 items-center gap-2">
              <input
                type="radio"
                name="outcome"
                value={o.value}
                checked={outcome === o.value}
                onChange={() => change(() => setOutcome(o.value))}
              />
              {o.label}
            </label>
          ))}
        </div>
        {outcome === "part" ? (
          <Input
            label={`Amount to take (${cur})`}
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => change(() => setAmount(e.target.value))}
            helperText={`More than 0 and less than ${money(claim.amount_requested, cur)}. At most ${money(claim.deposit_takeable, cur)} can be taken.`}
          />
        ) : null}
        <TextArea
          label="Reason (both sides read it)"
          maxLength={2000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button
          variant="secondary"
          loading={look.busy}
          disabled={locked}
          onClick={() => {
            if (!outcome) return setProblem("Choose an outcome.");
            setProblem(null);
            void look.run(async () =>
              setPreview(
                (
                  await admin.claimPreview(
                    claim.id,
                    outcome,
                    outcome === "part" ? amount : undefined,
                  )
                ).data,
              ),
            );
          }}
        >
          See what this means
        </Button>
        <FormError message={problem ?? look.error} />
      </fieldset>
      {preview ? (
        <div className="space-y-fl-s" data-testid="decision-preview">
          <dl className="border-border grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-md border p-3">
            <dt>Taken from the deposit, paid by the renter</dt>
            <dd className="text-right font-semibold">{money(preview.renter_pays, cur)}</dd>
            <dt>Sent to the owner automatically</dt>
            <dd className="text-right font-semibold">{money(preview.owner_receives, cur)}</dd>
            <dt>Deposit released to the renter</dt>
            <dd className="text-right font-semibold">{money(preview.deposit_released, cur)}</dd>
          </dl>
          <Button
            variant={outcome === "reject" ? "danger" : "primary"}
            loading={decide.busy}
            onClick={() => {
              if (!reason.trim()) return setProblem("Give the reason for the decision.");
              setProblem(null);
              if (!outcome) return;
              void decide.run(async () => {
                await admin.decideClaim(
                  claim.id,
                  outcome,
                  outcome === "part" ? amount : undefined,
                  reason.trim(),
                );
                onDone();
              });
            }}
          >
            Confirm the decision
          </Button>
          <FormError message={decide.error} />
        </div>
      ) : null}
    </Card>
  );
}

function Person({ label, p }: { label: string; p: ClaimCaseData["renter"] }): JSX.Element {
  return (
    <div>
      <p className="text-textMuted text-sm">{label}</p>
      <p className="break-words">{p ? p.name : "Not known"}</p>
      {p?.email ? <p className="text-textMuted text-sm break-all">{p.email}</p> : null}
    </div>
  );
}

/** Pickup photos beside return photos, so damage can be told from wear. Stacks on a narrow screen. */
function ComparePhotos({ c }: { c: ClaimCaseData }): JSX.Element | null {
  const [open, setOpen] = useState<string | null>(null);
  const side = (k: "pickup" | "return"): PrivatePhoto[] => {
    const word = k === "pickup" ? "Pickup" : "Return";
    return [
      ...checkPhotoList(c.checks[k].renter?.photos ?? [], `${word}, renter, `),
      ...checkPhotoList(c.checks[k].owner?.photos ?? [], `${word}, owner, `),
    ];
  };
  const pickup = side("pickup");
  const back = side("return");
  if (!pickup.length && !back.length) return null;
  return (
    <Card className="space-y-fl-s" data-testid="compare-photos">
      <h2 className="t-card">Compare photos</h2>
      <div className="gap-fl-m grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(20*var(--u))),1fr))]">
        {(
          [
            ["Pickup", pickup],
            ["Return", back],
          ] as const
        ).map(([title, list]) => (
          <div key={title} className="space-y-2" data-testid={`compare-${title.toLowerCase()}`}>
            <h3 className="font-medium">{title}</h3>
            {list.length ? (
              <PhotoThumbs photos={list} onOpen={setOpen} />
            ) : (
              <p className="text-textMuted text-sm">No photos.</p>
            )}
          </div>
        ))}
      </div>
      <PhotoViewer photos={[...pickup, ...back]} openKey={open} onClose={() => setOpen(null)} />
    </Card>
  );
}

function CaseChecks({ c, timeZone }: { c: ClaimCaseData; timeZone?: string }): JSX.Element {
  return (
    <Card className="space-y-fl-s">
      <h2 className="t-card">Pickup and return</h2>
      {(["pickup", "return"] as const).map((k) => (
        <div key={k} className="space-y-2" data-testid={`case-${k}`}>
          <h3 className="font-medium capitalize">{k}</h3>
          <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(14*var(--u))),1fr))]">
            <Reading rec={c.checks[k].renter ?? null} label="Renter" timeZone={timeZone} />
            <Reading rec={c.checks[k].owner ?? null} label="Owner" timeZone={timeZone} />
          </div>
        </div>
      ))}
    </Card>
  );
}

/** One damage claim with everything an admin needs. Self-contained: any layout can place it. */
export function ClaimCase({ id }: { id: number | string }): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.claim(id), [id]);
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(claim) => {
        const c = claim.case;
        return (
          <div className="space-y-fl-m">
            <div>
              <Link className="link text-sm" href="/admin/claims">
                All damage claims
              </Link>
              <h1 className="t-h2">Damage claim, booking #{claim.booking}</h1>
              <p className="text-textMuted">
                {claimWord(claim)}, asked {money(claim.amount_requested, claim.currency)}
              </p>
            </div>
            <div className="gap-fl-m grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(22*var(--u))),1fr))]">
              {c ? (
                <Card className="space-y-fl-s">
                  <h2 className="t-card">Booking</h2>
                  <p>
                    <Link className="link" href={adminBookingHref(c.booking.id)}>
                      {c.car.name}
                    </Link>
                  </p>
                  <p className="text-sm">
                    {c.booking.start_text} to {c.booking.end_text}
                  </p>
                  <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(10*var(--u))),1fr))]">
                    <Person label="Renter" p={c.renter} />
                    <Person label="Owner" p={c.owner} />
                  </div>
                </Card>
              ) : null}
              {c ? (
                <Card className="space-y-fl-s" data-testid="case-deposit">
                  <h2 className="t-card">Deposit</h2>
                  {c.deposit ? (
                    <>
                      <p>
                        {money(c.deposit.amount, claim.currency)}, {c.deposit.status_text}
                      </p>
                      {Number(c.deposit.captured_amount) > 0 ? (
                        <p className="text-sm">
                          Taken: {money(c.deposit.captured_amount, claim.currency)}
                        </p>
                      ) : null}
                      {c.deposit.released ? <p className="text-sm">Released.</p> : null}
                      {c.deposit.last_error ? (
                        <p className="text-danger text-sm break-words">{c.deposit.last_error}</p>
                      ) : null}
                      {claim.status === "open" ? (
                        <p className="text-textMuted text-sm">
                          Up to {money(claim.deposit_takeable, claim.currency)} can be taken for
                          this claim.
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <p>No deposit was held for this booking.</p>
                  )}
                </Card>
              ) : null}
            </div>
            <Card className="space-y-fl-s">
              <ClaimView claim={claim} role="admin" />
            </Card>
            {c ? <ComparePhotos c={c} /> : null}
            {c ? <CaseChecks c={c} timeZone={claim.timezone} /> : null}
            {c?.messages.length ? (
              <Card className="space-y-2" data-testid="case-messages">
                <h2 className="t-card">Messages</h2>
                <ul className="space-y-2">
                  {c.messages.map((m, i) => (
                    <li key={i} className="text-sm">
                      <span className="font-semibold capitalize">{m.sender_role}</span>
                      <span className="text-textMuted">
                        , {localDate(m.created_at, claim.timezone, true)}
                      </span>
                      <p className="break-words whitespace-pre-line">{m.body}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
            {claim.status === "open" ? (
              <DecisionPanel claim={claim} onDone={reload} />
            ) : (
              <Card className="space-y-fl-s" data-testid="claim-after-decision">
                <h2 className="t-card">After the decision</h2>
                {Number(claim.capture_amount ?? 0) > 0 ? (
                  <p>
                    {money(claim.capture_amount, claim.currency)} taken from the deposit:{" "}
                    {claim.transfer_text || "being sent to the owner"}.
                    {claim.transfer_status === "failed" ? (
                      <>
                        {" "}
                        <Link
                          className="link"
                          href="/admin/money?kind=claim_transfers&status=failed"
                        >
                          Retry it in Money
                        </Link>
                        .
                      </>
                    ) : null}
                  </p>
                ) : (
                  <>
                    <p>
                      Nothing was taken. The owner cannot open another claim for this trip. Reopen
                      it if something new came up; the reason is kept in the history.
                    </p>
                    <ReasonAction
                      label="Reopen the claim"
                      confirmLabel="Reopen"
                      prompt="Why reopen it? (kept in the history)"
                      onSubmit={async (reason) => {
                        await adminMoney.reopenClaim(claim.id, reason);
                        await reload();
                      }}
                    />
                  </>
                )}
              </Card>
            )}
          </div>
        );
      }}
    </Async>
  );
}
