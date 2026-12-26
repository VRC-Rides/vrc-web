"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { FormError } from "@/components/common/Fields";
import { Async, Notice, PageTitle } from "@/components/common/States";
import { ResendEmailButton } from "@/components/features/EmailVerification";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { H2, Muted } from "@/components/ui/Typography";
import { apiGetBlob } from "@/lib/api";
import { ROUTES } from "@/lib/constants";
import { useAction, useLoad } from "@/hooks/useLoad";
import { account, errorMessage, type NotificationSettings } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

function ChangePassword(): JSX.Element {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, run, setError } = useAction();

  async function submit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setDone(false);
    if (next !== confirm) {
      setError("The two new passwords do not match.");
      return;
    }
    const ok = await run(() => account.changePassword(current, next));
    if (ok) {
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    }
  }

  return (
    <Card>
      <H2 className="t-h3 mb-1">Change password</H2>
      <Muted className="mb-4">Changing your password signs out your other devices.</Muted>
      <form className="space-y-fl-s max-w-md" onSubmit={(e) => void submit(e)}>
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          required
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          helperText="At least 8 characters; avoid common passwords."
          required
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <FormError message={error} />
        {done ? (
          <Notice tone="success">
            <p data-testid="password-changed">Password changed. Other devices were logged out.</p>
          </Notice>
        ) : null}
        <Button type="submit" loading={busy}>
          Change password
        </Button>
      </form>
    </Card>
  );
}

const TOGGLES: { key: keyof NotificationSettings; label: string; hint: string }[] = [
  {
    key: "push_booking_requests",
    label: "Booking requests",
    hint: "When someone asks to rent your car.",
  },
  {
    key: "push_booking_updates",
    label: "Booking updates",
    hint: "Approvals, declines and changes to your trips.",
  },
  {
    key: "push_messages",
    label: "Messages",
    hint: "New messages from owners, renters, buyers and sellers.",
  },
  { key: "push_offers", label: "Offers", hint: "Offers and counter-offers on cars for sale." },
  { key: "push_trip_reminders", label: "Trip reminders", hint: "Pickup and return reminders." },
];

function Notifications(): JSX.Element {
  const load = useLoad(() => account.notificationSettings());
  const [saveError, setSaveError] = useState<string | null>(null);

  async function toggle(key: keyof NotificationSettings, value: boolean): Promise<void> {
    if (!load.data) return;
    const before = load.data;
    setSaveError(null);
    load.setData({ ...before, [key]: value });
    try {
      const res = await account.updateNotificationSettings({ [key]: value });
      load.setData(res.data);
    } catch (err) {
      load.setData(before);
      setSaveError(errorMessage(err, "Could not save that change."));
    }
  }

  return (
    <Card>
      <H2 className="t-h3 mb-1">Notifications</H2>
      <Muted className="mb-4">Choose which push notifications the mobile app may send you.</Muted>
      <Async
        loading={load.loading}
        error={load.error}
        data={load.data}
        onRetry={() => void load.reload()}
      >
        {(s) => (
          <fieldset>
            <legend className="sr-only">Push notifications</legend>
            <ul className="divide-border divide-y">
              {TOGGLES.map((t) => (
                <li key={t.key} className="flex items-center justify-between gap-4 py-3">
                  <label htmlFor={`n-${t.key}`} className="flex-1 cursor-pointer">
                    <span className="block text-sm font-medium">{t.label}</span>
                    <span className="text-textMuted block text-sm">{t.hint}</span>
                  </label>
                  <input
                    id={`n-${t.key}`}
                    type="checkbox"
                    role="switch"
                    checked={s[t.key]}
                    onChange={(e) => void toggle(t.key, e.target.checked)}
                    className="accent-primary focus-visible:ring-primary/50 h-5 w-5 focus-visible:ring-2"
                  />
                </li>
              ))}
            </ul>
            <FormError message={saveError} />
          </fieldset>
        )}
      </Async>
    </Card>
  );
}

function MyData(): JSX.Element {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function download(): Promise<void> {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const { blob, filename } = await apiGetBlob("/api/account/export/");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename ?? "vrc-rides-my-data.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSaved(true);
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(
        status === 429
          ? "You can download your data a few times per hour. Please try again later."
          : errorMessage(err, "Could not prepare your data. Please try again."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <H2 className="t-h3 mb-1">Download my data</H2>
      <Muted className="mb-4">
        Get a copy of your profile, cars, bookings, messages and other information as a JSON file.
      </Muted>
      <Button type="button" variant="secondary" loading={busy} onClick={() => void download()}>
        Download my data
      </Button>
      <div className="mt-3">
        <FormError message={error} />
        {saved ? (
          <p role="status" className="text-success text-sm">
            Your file was saved.
          </p>
        ) : null}
      </div>
    </Card>
  );
}

function DeleteAccount(): JSX.Element {
  const router = useRouter();
  const { logout } = useAuth();
  const check = useLoad(() => account.deletionCheck());
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const { busy, error, run, setError } = useAction();

  async function confirmDelete(e: FormEvent): Promise<void> {
    e.preventDefault();
    const ok = await run(() => account.deleteAccount(password, typed));
    if (ok) {
      // Leave first, so the dashboard guard does not send us to the login page.
      router.replace(ROUTES.HOME);
      try {
        await logout();
      } catch {
        // The server already cleared the session; local state is reset either way.
      }
    }
  }

  return (
    <Card className="border-danger/30">
      <H2 className="t-h3 mb-1">Delete my account</H2>
      <Muted className="mb-4">
        This removes your personal information and uploaded documents. Booking and payment records
        we must keep by law stay, without your personal details. It cannot be undone.
      </Muted>
      <Async
        loading={check.loading}
        error={check.error}
        data={check.data}
        onRetry={() => void check.reload()}
      >
        {(c) => (
          <div className="space-y-fl-s">
            {!c.can_delete ? (
              <Notice tone="warning">
                <p className="mb-2 font-medium">
                  Finish these first, then you can delete your account:
                </p>
                <ul className="list-disc space-y-1 pl-5" data-testid="deletion-blockers">
                  {c.blockers.map((b) => (
                    <li key={b.code}>{b.message}</li>
                  ))}
                </ul>
              </Notice>
            ) : null}
            <Button
              type="button"
              variant="danger"
              disabled={!c.can_delete}
              onClick={() => setOpen(true)}
            >
              Delete my account
            </Button>
          </div>
        )}
      </Async>
      <Modal
        open={open}
        title="Delete your account?"
        onClose={() => {
          setOpen(false);
          setError(null);
        }}
      >
        <form className="space-y-fl-s" onSubmit={(e) => void confirmDelete(e)}>
          <p className="text-sm">
            This permanently deletes your account and personal data. Enter your password and type{" "}
            <strong>DELETE</strong> to confirm.
          </p>
          <Input
            label="Your password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Input
            label="Type DELETE to confirm"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            required
          />
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={busy}
              disabled={typed !== "DELETE" || !password}
            >
              Permanently delete
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

export function AccountSettings(): JSX.Element {
  const { user } = useAuth();
  return (
    <div className="space-y-fl-m">
      <PageTitle title="Account settings" subtitle={user?.email} />
      {user && user.email_verified === false ? (
        <Notice tone="warning">
          <p className="mb-2">Your email address is not verified yet.</p>
          <ResendEmailButton />
        </Notice>
      ) : null}
      <ChangePassword />
      <Notifications />
      <MyData />
      <DeleteAccount />
    </div>
  );
}
