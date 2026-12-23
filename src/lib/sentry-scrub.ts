/**
 * What may leave the app in an error report. Every Sentry event and breadcrumb goes
 * through these functions: no licence, insurance, identity or payment data, no
 * cookies, headers, request bodies or query strings (Stripe puts the PaymentIntent
 * client secret in the return URL), and only the user's id.
 * Mobile keeps a copy in vrc-mobile/src/lib/sentry-scrub.ts: change both together.
 */

type Dict = Record<string, unknown>;

const SENSITIVE_KEY =
  /licen[cs]e|insurance|policy|proof|document|passport|identity|kyc|ssn|\bsin\b|date_of_birth|dob|birth|card|cvc|cvv|iban|routing|account_number|bank|payment|stripe|client_?secret|secret|token|password|authorization|cookie|email|phone|address/i;
const REDACTED = "[redacted]";
const MAX_DEPTH = 6;

function stripQuery(url: unknown): unknown {
  if (typeof url !== "string") return url;
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

function scrubValue(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return REDACTED;
  if (Array.isArray(value)) return value.map((v) => scrubValue(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Dict = {};
    for (const [key, v] of Object.entries(value as Dict)) {
      out[key] = SENSITIVE_KEY.test(key) ? REDACTED : scrubValue(v, depth + 1);
    }
    return out;
  }
  if (typeof value === "string") {
    // URLs anywhere in a value lose their query string.
    return value.replace(/(https?:\/\/[^\s?#"']+)[?#][^\s"']*/g, "$1");
  }
  return value;
}

export interface ScrubbableBreadcrumb {
  category?: string;
  message?: string;
  data?: Dict;
  [key: string]: unknown;
}

export function scrubBreadcrumb<B extends ScrubbableBreadcrumb>(crumb: B): B | null {
  const data: Dict = {};
  if (crumb.data) {
    // Keep only what helps debugging; never bodies.
    for (const key of ["url", "method", "status_code", "from", "to"]) {
      if (key in crumb.data)
        data[key] =
          key === "url" || key === "from" || key === "to"
            ? stripQuery(crumb.data[key])
            : crumb.data[key];
    }
  }
  return {
    ...crumb,
    message:
      typeof crumb.message === "string" ? (scrubValue(crumb.message) as string) : crumb.message,
    data,
  };
}

export interface ScrubbableEvent {
  request?: Dict & { url?: string };
  user?: Dict;
  extra?: Dict;
  contexts?: Dict;
  tags?: Dict;
  breadcrumbs?: ScrubbableBreadcrumb[];
  [key: string]: unknown;
}

export function scrubEvent<E extends ScrubbableEvent>(event: E): E | null {
  const out: E = { ...event };
  if (event.request) {
    out.request = { url: stripQuery(event.request.url) as string, method: event.request.method };
  }
  if (event.user) {
    out.user = event.user.id !== undefined ? { id: event.user.id } : undefined;
  }
  for (const key of ["extra", "contexts", "tags"] as const) {
    if (event[key]) out[key] = scrubValue(event[key]) as Dict;
  }
  if (event.breadcrumbs) {
    out.breadcrumbs = event.breadcrumbs
      .map((b) => scrubBreadcrumb(b))
      .filter((b): b is ScrubbableBreadcrumb => b !== null);
  }
  return out;
}
