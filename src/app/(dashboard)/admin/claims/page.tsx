"use client";

import Link from "next/link";
import { useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { linkedClass, useLinkedBooking } from "@/hooks/useLinkedBooking";
import { bookingHref } from "@/lib/constants";
import { money } from "@/lib/format";
import { admin, privateFileUrl, rows } from "@/lib/vrc";

function Decide({ id, onDone }: { id: number; onDone: () => void }): JSX.Element {
  const [capture, setCapture] = useState("");
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <Input
          label="Capture from deposit (0 for none)"
          type="number"
          min={0}
          step="0.01"
          value={capture}
          onChange={(e) => setCapture(e.target.value)}
        />
        <Input label="Decision note" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button
          size="sm"
          loading={busy}
          onClick={() =>
            run(async () => {
              await admin.decideClaim(id, true, capture, note);
              onDone();
            })
          }
        >
          Approve
        </Button>
        <Button
          size="sm"
          variant="danger"
          loading={busy}
          disabled={!note}
          onClick={() =>
            run(async () => {
              await admin.decideClaim(id, false, "0", note);
              onDone();
            })
          }
        >
          Reject
        </Button>
      </div>
      <p className="text-textMuted text-sm">
        Deciding releases the payout hold. Capturing more than the authorized deposit is refused.
      </p>
      <FormError message={error} />
    </div>
  );
}

export default function ClaimsPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.claims());
  const linked = useLinkedBooking(data);
  return (
    <div>
      <PageTitle
        title="Damage claims"
        subtitle="Open claims pause the owner's payout and the renter's deposit release."
      />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <div className="space-y-fl-s">
              {rows(d).map((c) => (
                <Card
                  key={c.id}
                  id={`booking-${c.booking}`}
                  className={`space-y-2 p-4 ${linkedClass(linked === c.booking)}`}
                >
                  <p className="font-medium">
                    <Link className="link" href={bookingHref(c.booking)}>
                      Booking #{c.booking}
                    </Link>
                    , asks {money(c.amount_requested, c.currency)}
                  </p>
                  <p className="text-sm">{c.description}</p>
                  <p className="flex gap-3 text-sm">
                    {c.photo_ids.map((pid, i) => (
                      <a
                        key={pid}
                        className="link"
                        href={privateFileUrl(`/api/trip-photos/claim/${pid}/`)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Photo {i + 1}
                      </a>
                    ))}
                    <Link className="link" href={bookingHref(c.booking)}>
                      Check-in/out records
                    </Link>
                  </p>
                  <Decide id={c.id} onDone={reload} />
                </Card>
              ))}
            </div>
          ) : (
            <Empty message="No open claims." />
          )
        }
      </Async>
    </div>
  );
}
