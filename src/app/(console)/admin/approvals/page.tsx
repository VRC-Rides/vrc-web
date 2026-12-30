"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";

import { ReviewPanel, type Review } from "@/components/admin/ReviewPanel";
import { Select } from "@/components/common/Fields";
import { Empty, ListSkeleton, PageTitle } from "@/components/common/States";
import { useConsole } from "@/components/admin/AdminShell";
import { Tabs } from "@/components/ui/Tabs";
import { useLoad } from "@/hooks/useLoad";
import { ageText } from "@/lib/adminFormat";
import { localDate, money } from "@/lib/format";
import { admin, rows } from "@/lib/vrc";
import { cn } from "@/lib/utils";

const TABS = ["Licenses", "Owners", "Owner policies", "Renter insurance"] as const;
type Tab = (typeof TABS)[number];

const TAB_PARAM: Record<string, Tab> = {
  licenses: "Licenses",
  license: "Licenses",
  insurance: "Renter insurance",
  owners: "Owners",
  kyc: "Owners",
};

/** Waiting items, most urgent first: the nearest card deadline, then the nearest pickup, then the longest wait. */
function urgentFirst(list: Review[]): Review[] {
  const at = (iso?: string | null): number =>
    iso ? new Date(iso).getTime() : Number.MAX_SAFE_INTEGER;
  const since = (r: Review): number => (r.since ? new Date(r.since).getTime() : 0);
  return [...list].sort(
    (a, b) => at(a.deadline) - at(b.deadline) || at(a.pickup) - at(b.pickup) || since(a) - since(b),
  );
}

async function load(tab: Tab, decided: boolean): Promise<Review[]> {
  if (tab === "Licenses") {
    const r = await admin.licenses(decided ? "approved" : "pending");
    return rows(r.data).map((l) => ({
      key: `lic-${l.id}`,
      id: l.id,
      title: l.legal_name || "Driver's license",
      sub: l.user_email,
      deadline: l.hold_deadline,
      timezone: l.hold_timezone ?? l.booking?.timezone ?? null,
      since: l.submitted_at,
      booking: l.booking?.id ?? null,
      pickup: l.booking?.start_at ?? null,
      duplicates: l.duplicate_accounts ?? [],
      warnings: l.warnings ?? [],
      facts: [
        ["Driver's license number", l.license_number_masked],
        ["Issued in", `${l.issuing_region}, ${l.issuing_country}`],
        ["Born", localDate(l.date_of_birth)],
        ["Expires", localDate(l.expiry_date)],
        ["Attempt", String(l.submission_count)],
        ...(l.booking
          ? ([
              [
                "Needed for",
                `${l.booking.vehicle}, ${localDate(l.booking.start_at, l.booking.timezone)} to ${localDate(l.booking.end_at, l.booking.timezone)}`,
              ],
            ] as [string, string][])
          : []),
      ],
      docs: [
        {
          field: "front_image",
          label: "Front",
          path: `/api/licenses/${l.id}/document/front_image/`,
        },
        { field: "back_image", label: "Back", path: `/api/licenses/${l.id}/document/back_image/` },
      ],
      approveLabel: "Approve",
      denyLabel: "Deny",
      approve: () => admin.decide("licenses", l.id, "approve"),
      deny: (reason) => admin.decide("licenses", l.id, "deny", reason),
    }));
  }
  if (tab === "Owners") {
    const r = await admin.verifications(decided ? "approved" : "pending");
    return rows(r.data).map((v) => ({
      key: `kyc-${v.id}`,
      id: v.id,
      title: v.legal_name || "Owner verification",
      sub: v.user_email,
      since: v.submitted_at,
      warnings: [],
      facts: [
        ["Document", `${v.document_type} ${v.document_number_masked}`],
        ["Submitted", localDate(v.submitted_at)],
        ["Attempt", String(v.submission_count)],
      ],
      docs: [
        ...(v.has_id_document
          ? [
              {
                field: "id_document",
                label: "Photo ID",
                path: `/api/kyc/${v.id}/document/id_document/`,
              },
            ]
          : []),
        ...(v.has_ownership_document
          ? [
              {
                field: "ownership_document",
                label: "Ownership proof",
                path: `/api/kyc/${v.id}/document/ownership_document/`,
              },
            ]
          : []),
      ],
      approveLabel: "Approve",
      denyLabel: "Deny",
      approve: () => admin.decide("kyc", v.id, "approve"),
      deny: (reason) => admin.decide("kyc", v.id, "deny", reason),
    }));
  }
  if (tab === "Owner policies") {
    const r = await admin.policies(decided ? "verified" : "pending");
    return rows(r.data).map((p) => ({
      key: `pol-${p.id}`,
      id: p.id,
      title: `${p.provider_name}, ${p.policy_number}`,
      sub: p.vehicle ? `Car #${p.vehicle}` : "All cars in the garage",
      warnings: [],
      decided: decided ? "verified" : null,
      facts: [
        ["Coverage", money(p.coverage_amount, p.currency)],
        ["Active", `${localDate(p.active_from)} to ${localDate(p.active_to)}`],
      ],
      docs: p.has_document
        ? [{ field: "document", label: "Policy document", path: `/api/policies/${p.id}/document/` }]
        : [],
      approveLabel: "Verify",
      denyLabel: "Reject",
      approve: () => admin.decide("policies", p.id, "verify"),
      deny: (reason) => admin.decide("policies", p.id, "reject", reason),
    }));
  }
  const r = await admin.bookingInsurance(decided ? "verified" : "submitted");
  return rows(r.data).map((x) => ({
    key: `ins-${x.id}`,
    id: x.id,
    title: `${x.provider_name}, ${x.policy_number}`,
    sub: `Renter insurance`,
    booking: x.booking,
    since: x.created_at,
    decided: decided ? "verified" : null,
    warnings: [],
    facts: [
      ["Provider", x.provider_name],
      ["Policy number", x.policy_number],
    ],
    docs:
      x.has_proof_document === false
        ? []
        : [
            {
              field: "proof_document",
              label: "Proof",
              path: `/api/booking-insurance/${x.id}/document/`,
            },
          ],
    approveLabel: "Verify",
    denyLabel: "Reject",
    approve: () => admin.decide("booking-insurance", x.id, "verify"),
    deny: (reason) => admin.decide("booking-insurance", x.id, "reject", reason),
  }));
}

function Queue({ tab, onChanged }: { tab: Tab; onChanged: () => void }): JSX.Element {
  const search = useSearchParams();
  const [decided, setDecided] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const canCorrect = tab === "Renter insurance" || tab === "Owner policies";
  const wanted = search.get("license") ?? search.get("kyc");
  const { data, loading, error, reload } = useLoad(
    async () => ({ data: await load(tab, decided) }),
    [tab, decided],
  );
  const list = useMemo(() => (data ? (decided ? data : urgentFirst(data)) : []), [data, decided]);
  const current =
    list.find((r) => r.key === picked) ??
    list.find((r) => wanted && r.id === Number(wanted)) ??
    list[0];

  return (
    <div className="space-y-fl-s">
      {canCorrect ? (
        <div className="max-w-xs">
          <Select
            label="Show"
            value={decided ? "verified" : "waiting"}
            onChange={(e) => {
              setDecided(e.target.value === "verified");
              setPicked(null);
            }}
          >
            <option value="waiting">Waiting for a decision</option>
            <option value="verified">Verified, to correct a mistake</option>
          </Select>
        </div>
      ) : null}
      {loading && !data ? <ListSkeleton rows={2} /> : null}
      {error ? <p role="alert">{error}</p> : null}
      {data && list.length === 0 ? <Empty message="Nothing waiting." /> : null}
      {current ? (
        <div className="gap-fl-m grid min-[64rem]:[grid-template-columns:minmax(12rem,17rem)_minmax(0,1fr)]">
          <ul aria-label="Queue" className="border-border border-t">
            {list.map((r) => (
              <li key={r.key} className="border-border border-b">
                <button
                  type="button"
                  aria-current={r.key === current.key ? "true" : undefined}
                  onClick={() => setPicked(r.key)}
                  className={cn(
                    "block min-h-11 w-full px-2 py-2 text-left",
                    r.key === current.key ? "bg-muted font-semibold" : "hover:bg-muted",
                  )}
                >
                  <span className="block break-words">{r.title}</span>
                  <span className="text-textMuted block text-sm break-words">
                    {r.booking
                      ? `Booking #${r.booking}${r.pickup ? `, pickup ${localDate(r.pickup, r.timezone ?? undefined)}` : ""}`
                      : "No active booking"}
                  </span>
                  <span className="text-textMuted block text-sm break-words">
                    {r.deadline
                      ? `Decide by ${localDate(r.deadline, r.timezone ?? undefined, true)}`
                      : r.since
                        ? `Waiting ${ageText(r.since)}`
                        : r.sub}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <ReviewPanel
            key={current.key}
            review={current}
            onDecided={() => {
              void reload();
              onChanged();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function Approvals(): JSX.Element {
  const fromLink = useSearchParams();
  const initial =
    TAB_PARAM[fromLink.get("tab") ?? ""] ??
    (fromLink.get("license") ? "Licenses" : fromLink.get("kyc") ? "Owners" : null);
  const [tab, setTab] = useState<Tab>(initial ?? "Licenses");
  const { reload } = useConsole();
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="Approvals"
        subtitle="Open each document before deciding. A reason for a denial is sent to the member."
      />
      <Tabs
        label="Approval queues"
        value={tab}
        onChange={setTab}
        options={TABS.map((t) => ({ value: t, label: t === "Licenses" ? "Driver's licenses" : t }))}
      />
      <Queue key={tab} tab={tab} onChanged={reload} />
    </div>
  );
}

export default function ApprovalsPage(): JSX.Element {
  return (
    <Suspense fallback={<ListSkeleton rows={2} />}>
      <Approvals />
    </Suspense>
  );
}
