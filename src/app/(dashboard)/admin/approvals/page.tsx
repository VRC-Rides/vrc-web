"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { AdminDecision } from "@/components/features/AdminDecision";
import { Async, Loading, PageTitle } from "@/components/common/States";
import { Tabs } from "@/components/ui/Tabs";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { linkedClass, useLinkedBooking } from "@/hooks/useLinkedBooking";
import { bookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import { admin, privateFileUrl, rows } from "@/lib/vrc";

const TABS = ["Owners", "Licenses", "Owner policies", "Renter insurance"] as const;
type Tab = (typeof TABS)[number];

function DocLink({ href, label }: { href: string; label: string }): JSX.Element {
  return (
    <a className="link" href={privateFileUrl(href)} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

function Owners({ onChanged }: { onChanged: () => void }): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.verifications());
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-fl-s">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((v) => (
            <Card key={v.id} className="space-y-2 p-4">
              <p className="font-medium">
                {v.legal_name || "None"}, {v.user_email}
              </p>
              <p className="text-sm">
                {v.document_type} {v.document_number_masked}, submitted {localDate(v.submitted_at)}
                {v.submission_count > 1 ? `, attempt ${v.submission_count}` : ""}
              </p>
              <p className="flex gap-3 text-sm">
                {v.has_id_document ? (
                  <DocLink href={`/api/kyc/${v.id}/document/id_document/`} label="Photo ID" />
                ) : (
                  <span>No ID file</span>
                )}
                {v.has_ownership_document ? (
                  <DocLink
                    href={`/api/kyc/${v.id}/document/ownership_document/`}
                    label="Ownership proof"
                  />
                ) : (
                  <span>No ownership file</span>
                )}
              </p>
              <AdminDecision
                onApprove={async () => {
                  await admin.decide("kyc", v.id, "approve");
                  await reload();
                  onChanged();
                }}
                onReject={async (r) => {
                  await admin.decide("kyc", v.id, "deny", r);
                  await reload();
                  onChanged();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

function Licenses({ onChanged }: { onChanged: () => void }): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.licenses());
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-fl-s">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((l) => (
            <Card key={l.id} className="space-y-2 p-4">
              <p className="font-medium">
                {l.legal_name}, {l.user_email}
              </p>
              {l.hold_deadline ? (
                <p className="text-warning text-sm font-semibold" data-testid="hold-deadline">
                  Card held, decide by {localDate(l.hold_deadline, undefined, true)} (your time)
                </p>
              ) : null}
              <p className="text-sm">
                {l.license_number_masked}, {l.issuing_region}, {l.issuing_country}, born{" "}
                {localDate(l.date_of_birth)}, expires {localDate(l.expiry_date)}
              </p>
              <p className="flex gap-3 text-sm">
                <DocLink href={`/api/licenses/${l.id}/document/front_image/`} label="Front" />
                <DocLink href={`/api/licenses/${l.id}/document/back_image/`} label="Back" />
              </p>
              <AdminDecision
                onApprove={async () => {
                  await admin.decide("licenses", l.id, "approve");
                  await reload();
                  onChanged();
                }}
                onReject={async (r) => {
                  await admin.decide("licenses", l.id, "deny", r);
                  await reload();
                  onChanged();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

function Policies({ onChanged }: { onChanged: () => void }): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.policies());
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-fl-s">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((p) => (
            <Card key={p.id} className="space-y-2 p-4">
              <p className="font-medium">
                {p.provider_name}, {p.policy_number}{" "}
                {p.vehicle ? `car #${p.vehicle}` : "all cars in garage"}
              </p>
              <p className="text-sm">
                Coverage {money(p.coverage_amount, p.currency)}, {localDate(p.active_from)} –{" "}
                {localDate(p.active_to)}{" "}
                {p.has_document ? (
                  <DocLink href={`/api/policies/${p.id}/document/`} label="Document" />
                ) : null}
              </p>
              <AdminDecision
                approveLabel="Verify"
                onApprove={async () => {
                  await admin.decide("policies", p.id, "verify");
                  await reload();
                  onChanged();
                }}
                onReject={async (r) => {
                  await admin.decide("policies", p.id, "reject", r);
                  await reload();
                  onChanged();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

function RenterInsurance({ onChanged }: { onChanged: () => void }): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.bookingInsurance());
  const linked = useLinkedBooking(data);
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-fl-s">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((x) => (
            <Card
              key={x.id}
              id={`booking-${x.booking}`}
              className={`space-y-2 p-4 ${linkedClass(linked === x.booking)}`}
            >
              <p className="font-medium">
                <Link className="link" href={bookingHref(x.booking)}>
                  Booking #{x.booking}
                </Link>
                , {x.provider_name} {x.policy_number}
              </p>
              <DocLink href={`/api/booking-insurance/${x.id}/document/`} label="Proof" />
              <AdminDecision
                approveLabel="Verify"
                onApprove={async () => {
                  await admin.decide("booking-insurance", x.id, "verify");
                  await reload();
                  onChanged();
                }}
                onReject={async (r) => {
                  await admin.decide("booking-insurance", x.id, "reject", r);
                  await reload();
                  onChanged();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

/** How many items wait in each tab. A queue that cannot be loaded counts as nothing. */
function useTabCounts(): { counts: Record<Tab, number> | null; reload: () => void } {
  const { data, reload } = useLoad(async () => {
    const n = async <T,>(p: Promise<{ data: T }>, f: (d: T) => number): Promise<number> =>
      p.then((r) => f(r.data)).catch(() => 0);
    const [a, b, c, d] = await Promise.all([
      n(admin.verifications(), (x) => rows(x).length),
      n(admin.licenses(), (x) => rows(x).length),
      n(admin.policies(), (x) => rows(x).length),
      n(admin.bookingInsurance(), (x) => rows(x).length),
    ]);
    const counts: Record<Tab, number> = {
      Owners: a,
      Licenses: b,
      "Owner policies": c,
      "Renter insurance": d,
    };
    return { data: counts };
  });
  return { counts: data, reload: () => void reload() };
}

const TAB_PARAM: Record<string, Tab> = {
  licenses: "Licenses",
  insurance: "Renter insurance",
  owners: "Owners",
};

export default function ApprovalsPage(): JSX.Element {
  // An alert email opens the queue its item is in (?tab=licenses or ?tab=insurance).
  const fromLink = TAB_PARAM[useSearchParams().get("tab") ?? ""] ?? null;
  const [picked, setPicked] = useState<Tab | null>(fromLink);
  const { counts, reload } = useTabCounts();
  if (!counts) {
    return (
      <div className="space-y-fl-s">
        <PageTitle
          title="Approvals"
          subtitle="Open each document before deciding. A rejection reason is sent to the member."
        />
        <Loading />
      </div>
    );
  }
  const tab = picked ?? TABS.find((t) => counts[t] > 0) ?? "Owners";
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="Approvals"
        subtitle="Open each document before deciding. A rejection reason is sent to the member."
      />
      <Tabs
        label="Approval queues"
        value={tab}
        onChange={setPicked}
        options={TABS.map((t) => ({ value: t, label: counts[t] > 0 ? `${t} (${counts[t]})` : t }))}
      />
      {tab === "Owners" ? <Owners onChanged={reload} /> : null}
      {tab === "Licenses" ? <Licenses onChanged={reload} /> : null}
      {tab === "Owner policies" ? <Policies onChanged={reload} /> : null}
      {tab === "Renter insurance" ? <RenterInsurance onChanged={reload} /> : null}
    </div>
  );
}
