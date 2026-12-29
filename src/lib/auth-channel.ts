/**
 * Tells the other open tabs of this site when the signed-in account changes (log out, log in as
 * someone else, session ended), so they stop showing the previous person's trips, messages or
 * money. BroadcastChannel where the browser has it, a localStorage event otherwise. Only the
 * account id travels, never names, emails or tokens.
 */

export type AuthAnnouncement = { type: "signed-in"; id: string } | { type: "signed-out" };

const CHANNEL = "vrc-auth";
const STORAGE_KEY = "vrc:auth-change";

// One channel per tab for sending and listening: a channel never hears its own messages, so this
// tab does not react to the change it announced itself.
let tabChannel: BroadcastChannel | null = null;
function channel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  tabChannel ??= new BroadcastChannel(CHANNEL);
  return tabChannel;
}

function isAnnouncement(value: unknown): value is AuthAnnouncement {
  const v = value as { type?: unknown; id?: unknown } | null;
  return (
    !!v &&
    (v.type === "signed-out" || (v.type === "signed-in" && typeof v.id === "string" && !!v.id))
  );
}

export function announceAuth(message: AuthAnnouncement): void {
  if (typeof window === "undefined") return;
  const shared = channel();
  if (shared) {
    shared.postMessage(message);
    return;
  }
  try {
    // A changing value is what fires the event in the other tabs.
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...message, at: Date.now() }));
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked (private mode): the tabs still catch up when they are next used.
  }
}

/** Calls `listener` for each change announced by another tab. Returns the unsubscribe. */
export function onAuthAnnouncement(listener: (message: AuthAnnouncement) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const shared = channel();
  if (shared) {
    const onMessage = (event: MessageEvent): void => {
      if (isAnnouncement(event.data)) listener(event.data);
    };
    shared.addEventListener("message", onMessage);
    return () => shared.removeEventListener("message", onMessage);
  }
  const onStorage = (event: StorageEvent): void => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      const parsed: unknown = JSON.parse(event.newValue);
      if (isAnnouncement(parsed)) listener(parsed);
    } catch {
      // Not ours.
    }
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}
