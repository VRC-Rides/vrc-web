/** What the API said when it refused a suspended account, kept for the visit so every page can show it. */
let suspendedText: string | null = null;
const listeners = new Set<() => void>();

/** The refusal's own words; null clears it (a new login, a restore). */
export function setSuspendedText(text: string | null): void {
  if (suspendedText === text) return;
  suspendedText = text;
  listeners.forEach((l) => l());
}

export function getSuspendedText(): string | null {
  return suspendedText;
}

export function subscribeSuspended(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** True when a 403's message is the suspended refusal. */
export function isSuspendedRefusal(status: number, message: unknown): boolean {
  return status === 403 && typeof message === "string" && /suspended/i.test(message);
}
