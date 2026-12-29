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
  const { data, reload, setData } = useLoad(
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
    // Show it at once; the server's copy replaces it when the answer comes.
    const before = data ?? [];
    if (conversationId)
      setData([
        ...before,
        {
          id: -Date.now(),
          body,
          created_at: new Date().toISOString(),
          is_mine: true,
          sender_name: "You",
        },
      ]);
    setText("");
    const ok = await send.run(async () => {
      if (conversationId) {
        const res = await inbox.send(conversationId, body);
        setData([...before, res.data]);
      } else await inbox.start({ booking: booking.id, body });
    });
    if (!ok) {
      if (conversationId) setData(before);
      setText(body);
      return;
    }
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
