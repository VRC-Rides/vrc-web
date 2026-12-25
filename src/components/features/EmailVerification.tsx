"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { EMAIL_NOT_VERIFIED_EVENT } from "@/lib/api";
import { account, errorMessage } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

const DISMISS_KEY = "vrc:verify-banner-dismissed";
const dismissListeners = new Set<() => void>();
const subscribeDismissed = (cb: () => void): (() => void) => {
  dismissListeners.add(cb);
  return () => dismissListeners.delete(cb);
};
const isDismissed = (): boolean => sessionStorage.getItem(DISMISS_KEY) === "1";

/** "Resend email" button with its own status line. Shared by the banner, the gate dialog and settings. */
export function ResendEmailButton({
  size = "sm",
  variant = "secondary",
}: {
  size?: "sm" | "md";
  variant?: "primary" | "secondary";
}): JSX.Element {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function resend(): Promise<void> {
    setBusy(true);
    setStatus(null);
    try {
      const res = await account.resendVerification();
      setStatus({
        ok: true,
        text: res.data.already_verified
          ? "Your email is already verified."
          : "Email sent. Check your inbox (and spam).",
      });
    } catch (err) {
      const e = err as { status?: number };
      setStatus({
        ok: false,
        text:
          e.status === 429
            ? "Please wait a few minutes before asking for another email."
            : errorMessage(err, "Could not send the email. Please try again."),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size={size}
        variant={variant}
        loading={busy}
        onClick={() => void resend()}
      >
        Resend email
      </Button>
      {status ? (
        <span role="status" className={status.ok ? "text-success text-sm" : "text-danger text-sm"}>
          {status.text}
        </span>
      ) : null}
    </span>
  );
}

function formatDeadline(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** For signed-in users whose email is not verified. Dismissible for the rest of the session. */
export function VerifyEmailBanner(): JSX.Element | null {
  const { user } = useAuth();
  // Dismissal lasts for the browser session (server render assumes dismissed to avoid a flash).
  const dismissed = useSyncExternalStore(subscribeDismissed, isDismissed, () => true);

  if (!user || user.email_verified !== false || dismissed) return null;
  const deadline = user.email_verification_deadline;

  return (
    <div
      role="region"
      aria-label="Verify your email"
      data-testid="verify-banner"
      className="border-warning/40 bg-warning/10 text-text pr-gutter flex flex-wrap items-center justify-between gap-3 border-b py-2 pl-[var(--badge-side)] text-sm"
    >
      <p>
        <strong>Verify your email address.</strong>{" "}
        {deadline
          ? `Please verify by ${formatDeadline(deadline)} to keep booking, listing and messaging.`
          : "We sent you a link. You need it before you can book, list a car, make offers or send messages."}
      </p>
      <div className="flex items-center gap-3">
        <ResendEmailButton />
        <button
          type="button"
          className="focus-visible:ring-primary/50 rounded px-2 py-1 underline focus-visible:ring-2 focus-visible:outline-none"
          onClick={() => {
            sessionStorage.setItem(DISMISS_KEY, "1");
            dismissListeners.forEach((cb) => cb());
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

/**
 * Listens for any API call answered with 403 email_not_verified (booking, listing, offers,
 * messages) and explains it once, with a resend button. Mounted once in AppProviders.
 */
export function EmailGate(): JSX.Element {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = (): void => setOpen(true);
    window.addEventListener(EMAIL_NOT_VERIFIED_EVENT, show);
    return () => window.removeEventListener(EMAIL_NOT_VERIFIED_EVENT, show);
  }, []);

  return (
    <Modal open={open} title="Verify your email to continue" onClose={() => setOpen(false)}>
      <div className="space-y-fl-s" data-testid="email-gate">
        <p className="text-sm">
          Booking, listing a car, making offers and sending messages need a verified email address.
          Open the link in the email we sent you, or ask for a new one.
        </p>
        <ResendEmailButton size="md" variant="primary" />
      </div>
    </Modal>
  );
}
