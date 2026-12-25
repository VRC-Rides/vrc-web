"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Select, TextArea } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { apiPost } from "@/lib/api";
import { ROUTES } from "@/lib/constants";
import { errorMessage } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

const TOPICS = [
  ["renting", "Renting a car"],
  ["listing", "Listing my car"],
  ["buying_selling", "Buying or selling"],
  ["account", "My account"],
  ["other", "Something else"],
] as const;

/** The contact form: posts to /api/contact/, which saves the message and emails support. */
export function ContactForm(): JSX.Element {
  const { user } = useAuth();
  const signedInName = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : "";
  // null until the person types, so a signed-in name/email can prefill the fields.
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const nameValue = name ?? signedInName;
  const emailValue = email ?? user?.email ?? "";
  const [topic, setTopic] = useState("renting");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // hidden from people; bots fill it in
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await apiPost("/api/contact/", {
        name: nameValue.trim(),
        email: emailValue.trim(),
        topic,
        message: message.trim(),
        website,
      });
      setSent(true);
    } catch (err) {
      setError(
        errorMessage(err, "We couldn't send your message. Please try again in a few minutes."),
      );
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="border-success/30 bg-success/5 p-fl-l rounded-2xl border">
        <h2 className="t-h3">Thanks, your message is on its way.</h2>
        <p className="text-textMuted mt-2">
          We reply by email to {emailValue}. If it&apos;s about a booking, you can also message the
          owner from the booking page.
        </p>
        <div className="mt-fl-m flex flex-wrap gap-3">
          <Link href={ROUTES.HOME} className="link">
            Back to the home page
          </Link>
          <button
            type="button"
            className="link"
            onClick={() => {
              setSent(false);
              setMessage("");
            }}
          >
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="border-border bg-surface shadow-card space-y-fl-m p-fl-l rounded-2xl border"
    >
      <div className="gap-fl-m grid sm:grid-cols-2">
        <Input
          id="contact-name"
          label="Your name"
          autoComplete="name"
          required
          maxLength={120}
          value={nameValue}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          id="contact-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={emailValue}
          onChange={(e) => setEmail(e.target.value)}
          helperText="We reply to this address."
        />
      </div>
      <Select label="What is it about?" value={topic} onChange={(e) => setTopic(e.target.value)}>
        {TOPICS.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </Select>
      <TextArea
        label="Message"
        required
        minLength={10}
        maxLength={5000}
        rows={6}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        hint="If it's about a booking or a car, include the car and dates."
      />
      {/* Spam trap: hidden from people and screen readers. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>
      {error ? (
        <p role="alert" className="text-danger font-medium">
          {error}
        </p>
      ) : null}
      <div className="gap-x-fl-m flex flex-wrap items-center gap-y-3">
        <Button type="submit" size="lg" loading={sending}>
          Send message
        </Button>
        <p className="text-textMuted text-sm">
          We use your message only to reply. See our{" "}
          <Link href={ROUTES.PRIVACY} className="link font-normal">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
