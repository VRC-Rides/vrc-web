import { IS_QA } from "@/lib/env";

export const QA_NO_EMAIL_SIGNUP =
  "Test site: emails go to the test mailbox. Accounts are confirmed automatically.";
export const QA_NO_EMAIL_RESET =
  "Test site: emails go to the test mailbox, so a reset link will not reach your inbox. Contact VRC Rides at vrcrides@gmail.com to reset your password.";
export const QA_NO_REAL_DOCUMENTS = "Test site. Please do not upload real documents.";

/** A short notice shown only on the QA test site. */
export function TestSiteNote({ children }: { children: string }): JSX.Element | null {
  if (!IS_QA) return null;
  return (
    <p
      role="note"
      data-testid="test-site-note"
      className="border-border bg-muted text-text rounded-md border px-3 py-2 text-sm font-medium"
    >
      {children}
    </p>
  );
}
