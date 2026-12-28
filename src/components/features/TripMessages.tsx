"use client";

import { useState } from "react";

import { FormError, TextArea } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { localDate } from "@/lib/format";
import { inbox, type Booking } from "@/lib/vrc";

/** Messages with the owner about one trip, on the page itself (a guest has no inbox). */
export function TripMessages({
  booking,
  conversationId,
  onStarted,
}: {
  booking: Booking;
  conversationId: number | null;
  onStarted: () => void;
}): JSX.Element {
  const [text, setText] = useState("");
  const { data, reload } = useLoad(
    async () =>
      conversationId
        ? inbox.messages(conversationId)
        : { data: [] as Awaited<ReturnType<typeof inbox.messages>>["data"] },
    [conversationId],
  );
  const send = useAction();

  async function submit(): Promise<void> {
    const body = text.trim();
    if (!body) return;
    const ok = await send.run(async () => {
      if (conversationId) await inbox.send(conversationId, body);
      else await inbox.start({ booking: booking.id, body });
    });
    if (!ok) return;
    setText("");
    if (conversationId) await reload();
    else onStarted();
  }

  return (
    <Card className="space-y-2" data-testid="trip-messages">
      <h2 className="t-card">Messages with the owner</h2>
      {data?.length ? (
        <ul className="space-y-1.5">
          {data.map((m) => (
            <li key={m.id}>
              <span className="font-semibold">{m.is_mine ? "You" : m.sender_name}</span>
              <span className="text-textMuted">
                , {localDate(m.created_at, booking.timezone, true)}
              </span>
              <p className="break-words">{m.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-textMuted">No messages yet.</p>
      )}
      <TextArea
        label="Your message"
        value={text}
        maxLength={2000}
        onChange={(e) => setText(e.target.value)}
      />
      <FormError message={send.error} />
      <Button variant="secondary" loading={send.busy} disabled={!text.trim()} onClick={submit}>
        Send message
      </Button>
    </Card>
  );
}
