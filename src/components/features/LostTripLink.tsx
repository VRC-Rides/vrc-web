"use client";

import { useState, type FormEvent } from "react";

import { FormError } from "@/components/common/Fields";
import { Notice } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { errorMessage, guest } from "@/lib/vrc";

/** "Lost your trip link?": always the same answer, whether or not the email has guest trips. */
export function LostTripLink({ embedded = false }: { embedded?: boolean } = {}): JSX.Element {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await guest.lost(email.trim());
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-fl-s mx-auto w-full max-w-lg" data-testid="lost-trip-link">
      {embedded ? (
        <h2 className="t-card">Resend my trip link</h2>
      ) : (
        <h1 className="t-h2">Resend my trip link</h1>
      )}
      {sent ? (
        <Notice tone="success">
          <p role="status">
            If that email has guest trips, we sent their links to it. Check your inbox.
          </p>
        </Notice>
      ) : (
        <form onSubmit={submit} className="space-y-fl-s">
          <p className="text-textMuted">
            Enter the email you booked with and we will send your trip links to it.
          </p>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <FormError message={error} />
          <Button type="submit" loading={busy}>
            Resend my trip link
          </Button>
        </form>
      )}
    </Card>
  );
}
