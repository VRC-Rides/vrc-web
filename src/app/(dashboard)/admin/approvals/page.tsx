"use client";

import Link from "next/link";
import { useState } from "react";

import { AdminDecision } from "@/components/features/AdminDecision";
import { Async, PageTitle } from "@/components/common/States";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { bookingHref } from "@/lib/constants";
import { localDate } from "@/lib/format";
import { admin, privateFileUrl, rows } from "@/lib/vrc";
import { cn } from "@/lib/utils";

const TABS = ["Owners", "Licences", "Owner policies", "Renter insurance"] as const;

function DocLink({ href, label }: { href: string; label: string }): JSX.Element {
  return (
    <a
      className="text-primary underline"
      href={privateFileUrl(href)}
      target="_blank"
      rel="noreferrer"
    >
      {label}
    </a>
  );
}

function Owners(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.verifications());
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-3">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((v) => (
            <Card key={v.id} className="space-y-2 p-4">
              <p className="font-medium">
                {v.legal_name || "—"} · {v.user_email}
              </p>
              <p className="text-sm">
                {v.document_type} {v.document_number_masked} · submitted {localDate(v.submitted_at)}
                {v.submission_count > 1 ? ` · attempt ${v.submission_count}` : ""}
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
                }}
                onReject={async (r) => {
                  await admin.decide("kyc", v.id, "deny", r);
                  await reload();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

function Licences(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.licences());
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-3">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((l) => (
            <Card key={l.id} className="space-y-2 p-4">
              <p className="font-medium">
                {l.legal_name} · {l.user_email}
              </p>
              <p className="text-sm">
                {l.license_number_masked} · {l.issuing_region}, {l.issuing_country} · born{" "}
                {localDate(l.date_of_birth)} · expires {localDate(l.expiry_date)}
              </p>
              <p className="flex gap-3 text-sm">
                <DocLink href={`/api/licenses/${l.id}/document/front_image/`} label="Front" />
                <DocLink href={`/api/licenses/${l.id}/document/back_image/`} label="Back" />
              </p>
              <AdminDecision
                onApprove={async () => {
                  await admin.decide("licenses", l.id, "approve");
                  await reload();
                }}
                onReject={async (r) => {
                  await admin.decide("licenses", l.id, "deny", r);
                  await reload();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

function Policies(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.policies());
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-3">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((p) => (
            <Card key={p.id} className="space-y-2 p-4">
              <p className="font-medium">
                {p.provider_name} · {p.policy_number}{" "}
                {p.vehicle ? `· car #${p.vehicle}` : "· all cars in garage"}
              </p>
              <p className="text-sm">
                Coverage {p.coverage_amount} · {localDate(p.active_from)} – {localDate(p.active_to)}{" "}
                {p.has_document ? (
                  <DocLink href={`/api/policies/${p.id}/document/`} label="Document" />
                ) : null}
              </p>
              <AdminDecision
                approveLabel="Verify"
                onApprove={async () => {
                  await admin.decide("policies", p.id, "verify");
                  await reload();
                }}
                onReject={async (r) => {
                  await admin.decide("policies", p.id, "reject", r);
                  await reload();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

function RenterInsurance(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.bookingInsurance());
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => (
        <div className="space-y-3">
          {rows(d).length === 0 ? <p className="text-textMuted text-sm">Nothing waiting.</p> : null}
          {rows(d).map((x) => (
            <Card key={x.id} className="space-y-2 p-4">
              <p className="font-medium">
                <Link className="text-primary underline" href={bookingHref(x.booking)}>
                  Booking #{x.booking}
                </Link>{" "}
                · {x.provider_name} {x.policy_number}
              </p>
              <DocLink href={`/api/booking-insurance/${x.id}/document/`} label="Proof" />
              <AdminDecision
                approveLabel="Verify"
                onApprove={async () => {
                  await admin.decide("booking-insurance", x.id, "verify");
                  await reload();
                }}
                onReject={async (r) => {
                  await admin.decide("booking-insurance", x.id, "reject", r);
                  await reload();
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </Async>
  );
}

export default function ApprovalsPage(): JSX.Element {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Owners");
  return (
    <div className="space-y-4">
      <PageTitle
        title="Approvals"
        subtitle="Open each document before deciding. A rejection reason is sent to the member."
      />
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm",
              tab === t ? "bg-primary text-white" : "bg-muted",
            )}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Owners" ? <Owners /> : null}
      {tab === "Licences" ? <Licences /> : null}
      {tab === "Owner policies" ? <Policies /> : null}
      {tab === "Renter insurance" ? <RenterInsurance /> : null}
    </div>
  );
}
