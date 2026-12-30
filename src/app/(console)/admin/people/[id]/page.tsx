"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { useConsole } from "@/components/admin/AdminShell";
import { HistoryTable } from "@/components/admin/HistoryTable";
import { DataTable, Facts, Field, ReasonAction, Section } from "@/components/admin/parts";
import { Async, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Badge } from "@/components/ui/Badge";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { adminBookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";

export default function PersonPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { reload: reloadMenu } = useConsole();
  const { data, loading, error, reload } = useLoad(() => adminApi.person(id), [id]);
  const act = (verb: "suspend" | "restore") => async (reason: string) => {
    await adminApi.personAction(id, verb, reason);
    await reload();
    reloadMenu();
  };
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(p) => (
        <div className="space-y-fl-l">
          <PageTitle
            title={p.name}
            subtitle={p.email}
            actions={
              p.suspended ? (
                <ReasonAction
                  label="Restore"
                  confirmLabel="Restore this person"
                  variant="primary"
                  prompt="Reason for restoring (kept in the history)"
                  onSubmit={act("restore")}
                />
              ) : (
                <ReasonAction
                  label="Suspend"
                  confirmLabel="Suspend this person"
                  variant="danger"
                  prompt="Reason for suspending (the person is told; kept in the history)"
                  onSubmit={act("suspend")}
                />
              )
            }
          />
          {p.suspended ? (
            <Notice tone="warning">
              <p className="font-semibold">Suspended {localDate(p.suspended_at)}</p>
              <p>{p.suspended_reason}</p>
            </Notice>
          ) : null}
          <Facts>
            <Field label="Country">{p.country}</Field>
            <Field label="Joined">{localDate(p.created_at)}</Field>
            <Field label="Email">
              {p.email_stopped
                ? `Stopped: ${p.email_stopped.toLowerCase()}${p.email_stopped_at ? `, ${localDate(p.email_stopped_at)}` : ""}. Emails go out again once the address is changed.`
                : p.email_verified
                  ? "Verified"
                  : "Not verified"}
            </Field>
            <Field label="Role">
              {p.is_super_admin ? "Super admin" : p.is_admin ? "Admin" : "Member"}
            </Field>
            <Field label="Driver's license">
              {p.license ? (
                <Link className="link" href="/admin/approvals?tab=licenses">
                  {p.license.status}
                  {p.license.expiry_date ? `, expires ${localDate(p.license.expiry_date)}` : ""}
                </Link>
              ) : (
                "None"
              )}
            </Field>
            <Field label="Owner verification">
              {p.owner_verification ? p.owner_verification.status : "None"}
            </Field>
          </Facts>

          <Section title={`Trips (${p.trips.length})`}>
            {p.trips.length ? (
              <DataTable
                label="Trips"
                rows={p.trips}
                rowKey={(b) => b.id}
                rowHref={(b) => adminBookingHref(b.id)}
                columns={[
                  { key: "car", label: "Booking", render: (b) => `#${b.id} ${b.car}` },
                  {
                    key: "start",
                    label: "Pickup",
                    render: (b) => localDate(b.start_at, b.timezone),
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (b) => <StatusBadge status={b.status} />,
                  },
                ]}
              />
            ) : (
              <p className="text-textMuted">No trips.</p>
            )}
          </Section>
          <Section title={`Hosted (${p.hosted.length})`}>
            {p.hosted.length ? (
              <DataTable
                label="Hosted trips"
                rows={p.hosted}
                rowKey={(b) => b.id}
                rowHref={(b) => adminBookingHref(b.id)}
                columns={[
                  { key: "car", label: "Booking", render: (b) => `#${b.id} ${b.car}` },
                  { key: "renter", label: "Renter", render: (b) => b.renter },
                  { key: "start", label: "Pickup", render: (b) => localDate(b.start_at) },
                  {
                    key: "status",
                    label: "Status",
                    render: (b) => <StatusBadge status={b.status} />,
                  },
                ]}
              />
            ) : (
              <p className="text-textMuted">No bookings of their cars.</p>
            )}
          </Section>
          <Section title={`Cars (${p.cars.length})`}>
            {p.cars.length ? (
              <ul className="border-border border-t">
                {p.cars.map((c) => (
                  <li
                    key={c.id}
                    className="border-border flex flex-wrap items-center justify-between gap-2 border-b py-3"
                  >
                    <Link className="link" href={`/vehicles/${c.id}`}>
                      {c.name}
                    </Link>
                    <span className="text-sm">
                      {c.city}, {money(c.daily_rate, c.currency)} a day, {c.state}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-textMuted">No cars.</p>
            )}
          </Section>
          <Section title={`Sale listings (${p.listings.length})`}>
            {p.listings.length ? (
              <ul className="border-border border-t">
                {p.listings.map((l) => (
                  <li
                    key={l.id}
                    className="border-border flex flex-wrap items-center justify-between gap-2 border-b py-3"
                  >
                    <Link className="link" href={`/buy/${l.id}`}>
                      {l.title}
                    </Link>
                    <span className="text-sm">
                      {l.status.replaceAll("_", " ")}
                      {l.hidden ? ", hidden" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-textMuted">No sale listings.</p>
            )}
          </Section>
          <Section title={`Damage claims (${p.claims.length})`}>
            {p.claims.length ? (
              <ul className="border-border border-t">
                {p.claims.map((c) => (
                  <li
                    key={c.id}
                    className="border-border flex flex-wrap items-center justify-between gap-2 border-b py-3"
                  >
                    <Link className="link" href={`/admin/claims/${c.id}`}>
                      Claim #{c.id}, booking #{c.booking}
                    </Link>
                    <span className="text-sm">
                      {money(c.amount_requested, c.currency)}, <Badge>{c.status}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-textMuted">No claims.</p>
            )}
          </Section>
          <Section title={`Reports they made (${p.reports_made.length})`}>
            {p.reports_made.length ? (
              <ul className="border-border border-t">
                {p.reports_made.map((r) => (
                  <li key={r.id} className="border-border border-b py-3">
                    {r.kind.replaceAll("_", " ")}, {r.status}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-textMuted">None.</p>
            )}
          </Section>
          <Section title="History">
            <HistoryTable rows={p.history} />
          </Section>
        </div>
      )}
    </Async>
  );
}
