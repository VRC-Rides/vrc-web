"use client";

import Link from "next/link";

import { Section } from "@/components/admin/parts";
import { Async } from "@/components/common/States";
import { CheckPhotos, ClaimPhotos } from "@/components/features/PrivatePhotos";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { whenText } from "@/lib/adminFormat";
import { money } from "@/lib/format";

const ROLE: Record<string, string> = { renter: "Renter", owner: "Owner", admin: "Admin" };
const CLAIM_STATUS: Record<string, string> = {
  open: "Open",
  approved: "Approved",
  partly_approved: "Approved in part",
  rejected: "Rejected",
};

/**
 * What sits around one booking, for an admin: the conversation between renter and owner, the pickup and
 * return records with their private photos, the damage claims, and a timeline of what happened.
 * Photos open through the private photo route, which lets only the two parties and admins in.
 */
export function BookingCase({
  id,
  currency,
  timeZone,
}: {
  id: number;
  currency: string;
  /** The car's zone: every moment on the booking reads in it. */
  timeZone?: string;
}): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => adminApi.bookingCase(id), [id]);
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(c) => (
        <>
          <Section title="Conversation">
            {c.conversation.length === 0 ? (
              <p className="text-textMuted">
                The renter and the owner have not written to each other.
              </p>
            ) : (
              <ul className="border-border max-w-3xl border-t" data-testid="case-conversation">
                {c.conversation.map((m) => (
                  <li key={m.id} className="border-border border-b py-2">
                    <p className="text-sm">
                      <span className="font-semibold">{m.sender}</span>
                      <span className="text-textMuted">
                        {" "}
                        ({ROLE[m.role] ?? m.role}), {whenText(m.when, timeZone)}
                      </span>
                    </p>
                    <p className="break-words whitespace-pre-line">{m.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Pickup and return records">
            {c.records.length === 0 ? (
              <p className="text-textMuted">No pickup or return record yet.</p>
            ) : (
              <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
                {c.records.map((r) => (
                  <div key={r.id} className="border-border space-y-1 border p-4">
                    <h3 className="t-card">
                      {r.kind === "check_in" ? "Pickup" : "Return"}, by the{" "}
                      {r.party === "owner" ? "owner" : "renter"}
                    </h3>
                    <p className="text-textMuted text-sm">
                      {r.by}, {whenText(r.when, timeZone)}
                    </p>
                    <p>
                      Mileage {r.odometer.toLocaleString("en-US")}, fuel {r.fuel_level}%
                    </p>
                    {r.confirms_other ? (
                      <p className="text-textMuted text-sm">
                        Confirmed the other side&apos;s record.
                      </p>
                    ) : null}
                    {r.notes ? <p className="break-words">{r.notes}</p> : null}
                    {r.correction_note ? (
                      <p className="text-textMuted text-sm">Correction: {r.correction_note}</p>
                    ) : null}
                    <CheckPhotos photos={r.photos} />
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Damage claims">
            {c.claims.length === 0 ? (
              <p className="text-textMuted">No damage claim on this booking.</p>
            ) : (
              <ul className="border-border border-t">
                {c.claims.map((k) => (
                  <li key={k.id} className="border-border space-y-1 border-b py-3">
                    <p>
                      <Link className="link" href={`/admin/claims/${k.id}`}>
                        Claim {k.id}
                      </Link>
                      , {CLAIM_STATUS[k.status] ?? k.status}. Asked{" "}
                      {money(k.amount_requested, currency)}
                      {Number(k.capture_amount)
                        ? `, taken ${money(k.capture_amount, currency)}`
                        : ""}
                      .
                    </p>
                    {k.description ? <p className="break-words">{k.description}</p> : null}
                    {k.decision_note ? (
                      <p className="text-textMuted text-sm">Decision: {k.decision_note}</p>
                    ) : null}
                    <ClaimPhotos photos={k.photos} />
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Timeline">
            {c.timeline.length === 0 ? (
              <p className="text-textMuted">Nothing recorded yet.</p>
            ) : (
              <ol className="border-border max-w-3xl border-t" data-testid="case-timeline">
                {c.timeline.map((t, i) => (
                  <li key={i} className="border-border border-b py-2">
                    <p className="text-textMuted text-sm">
                      {whenText(t.when, timeZone)}, {t.who}
                    </p>
                    <p className="break-words">{t.text}</p>
                    {t.reason ? <p className="text-textMuted text-sm">Reason: {t.reason}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </>
      )}
    </Async>
  );
}
