/** Admin Money lists and actions (/api/admin/money/...). Every call is checked again on the server. */
import { apiGet, apiPost } from "@/lib/api";
import type { AdminPage } from "@/lib/adminApi";

export type MoneyKind = "payments" | "refunds" | "payouts" | "deposits" | "claim_transfers";
export type MoneyVerb = "release" | "retry";

export interface MoneyRow {
  kind: MoneyKind;
  id: number;
  status: string;
  status_text: string;
  date: string | null;
  person: { id: string; name: string } | null;
  booking: { id: number; label: string; car: string } | null;
  amount: string;
  currency: string;
  refunded?: string;
  captured?: string;
  claim?: number;
  actions: MoneyVerb[];
  note: string;
}

export const MONEY_KINDS: { kind: MoneyKind; label: string; statuses: [string, string][] }[] = [
  {
    kind: "payments",
    label: "Payments",
    statuses: [
      ["authorized", "Held"],
      ["succeeded", "Paid"],
      ["refunded", "Refunded"],
      ["canceled", "Hold released"],
      ["failed", "Failed"],
    ],
  },
  {
    kind: "refunds",
    label: "Refunds",
    statuses: [
      ["failed", "Failed"],
      ["pending", "Pending"],
      ["succeeded", "Succeeded"],
    ],
  },
  {
    kind: "payouts",
    label: "Payouts",
    statuses: [
      ["failed", "Failed"],
      ["on_hold", "On hold"],
      ["upcoming", "Upcoming"],
      ["paid", "Paid"],
    ],
  },
  {
    kind: "deposits",
    label: "Deposits",
    statuses: [
      ["authorized", "Held"],
      ["failed", "Declined"],
      ["captured", "Taken"],
      ["released", "Released"],
      ["scheduled", "Scheduled"],
    ],
  },
  {
    kind: "claim_transfers",
    label: "Claim transfers",
    statuses: [
      ["failed", "Failed"],
      ["pending", "Waiting"],
      ["sent", "Sent"],
    ],
  },
];

type Params = Record<string, string>;

function qs(params: Params): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) sp.set(k, v);
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const adminMoney = {
  list: (p: Params) =>
    apiGet<AdminPage<MoneyRow> & { kind: MoneyKind }>(`/api/admin/money/${qs(p)}`),
  act: (kind: MoneyKind, id: number, verb: MoneyVerb, reason: string) =>
    apiPost<MoneyRow>(`/api/admin/money/${kind}/${id}/${verb}/`, { reason }),
  reopenClaim: (id: number, reason: string) =>
    apiPost<{ id: number; status: string }>(`/api/admin/claims/${id}/reopen/`, { reason }),
};
