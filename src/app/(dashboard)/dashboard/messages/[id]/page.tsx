"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { FormError, Select } from "@/components/common/Fields";
import { Async, Notice } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { controlClass } from "@/components/ui/control";
import { useAction, useLoad } from "@/hooks/useLoad";
import { bookingHref } from "@/lib/constants";
import { localDate } from "@/lib/format";
import { inbox, type Message } from "@/lib/vrc";
import { cn } from "@/lib/utils";

export default function ConversationPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const conv = useLoad(() => inbox.get(id), [id]);
  const msgs = useLoad(() => inbox.messages(id), [id]);
  const [body, setBody] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const send = useAction();
  const end = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs.data]);

  // Light polling while the page is open.
  useEffect(() => {
    const t = setInterval(() => void msgs.reload(), 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function onSend(e: FormEvent): Promise<void> {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    // Show it at once; the server's copy replaces it when the answer comes.
    const temp: Message = {
      id: -Date.now(),
      body: text,
      created_at: new Date().toISOString(),
      is_mine: true,
      sender_name: "You",
    };
    const before = msgs.data ?? [];
    msgs.setData([...before, temp]);
    setBody("");
    const ok = await send.run(async () => {
      const res = await inbox.send(id, text);
      msgs.setData([...before, res.data]);
    });
    if (!ok) {
      msgs.setData(before);
      setBody(text);
    } else {
      void msgs.reload();
    }
  }

  return (
    <Async loading={conv.loading} error={conv.error} data={conv.data} onRetry={conv.reload}>
      {(c) => (
        <div className="gap-fl-s flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="t-h3">{c.other_party?.first_name ?? "Member"}</h1>
              <Link
                className="link text-sm"
                href={
                  c.subject.type === "booking" ? bookingHref(c.subject.id) : `/buy/${c.subject.id}`
                }
              >
                {c.subject.title}
              </Link>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await (c.blocked ? inbox.unblock(id) : inbox.block(id));
                  await conv.reload();
                }}
              >
                {c.blocked ? "Unblock" : "Block"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setReporting((v) => !v)}>
                Report
              </Button>
            </div>
          </div>
          {reporting && !reported ? (
            <Card className="flex flex-wrap items-end gap-2">
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const reason = new FormData(e.currentTarget).get("reason") as string;
                  await inbox.report({ kind: "conversation", object_id: c.id, reason });
                  setReported(true);
                }}
              >
                <Select label="Reason" name="reason" defaultValue="spam">
                  <option value="spam">Spam or scam</option>
                  <option value="off_platform">Asked to pay outside VRC Rides</option>
                  <option value="abuse">Harassment</option>
                  <option value="other">Other</option>
                </Select>
                <Button size="sm" type="submit">
                  Send report
                </Button>
              </form>
            </Card>
          ) : null}
          {reported ? (
            <Notice tone="success">Thanks. An admin will review this conversation.</Notice>
          ) : null}
          <Notice>
            {c.subject.type === "booking"
              ? "Never pay or share card details outside VRC Rides for a rental."
              : "VRC Rides takes no payment on sales. Check the title and VIN, meet somewhere safe, and use a secure payment method."}
          </Notice>
          <div
            className="border-border bg-muted/50 p-fl-s space-y-fl-xs min-h-[calc(12*var(--u))] rounded-md border"
            aria-live="polite"
          >
            {msgs.data?.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "w-fit max-w-[min(85%,calc(36*var(--u)))] rounded-md px-4 py-2.5 text-base",
                  m.is_mine ? "bg-primary ml-auto text-white" : "bg-surface border-border border",
                )}
              >
                <p className="whitespace-pre-line">{m.body}</p>
                <p className={cn("mt-1 text-sm", m.is_mine ? "text-white/80" : "text-textMuted")}>
                  {localDate(m.created_at, undefined, true)}
                </p>
              </div>
            ))}
            <div ref={end} />
          </div>
          {c.blocked ? (
            <Notice tone="warning">Messaging is blocked in this conversation.</Notice>
          ) : (
            <form
              onSubmit={onSend}
              className="bg-bg sticky bottom-0 z-10 flex items-end gap-2 py-2"
            >
              <label htmlFor="msg" className="sr-only">
                Message
              </label>
              <textarea
                id="msg"
                value={body}
                maxLength={4000}
                onChange={(e) => setBody(e.target.value)}
                className={`${controlClass} flex-1`}
                rows={2}
                placeholder="Write a message"
              />
              <Button type="submit" loading={send.busy} disabled={!body.trim()}>
                Send
              </Button>
            </form>
          )}
          <FormError message={send.error} />
        </div>
      )}
    </Async>
  );
}
