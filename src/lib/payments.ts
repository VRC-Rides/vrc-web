import { apiGet, apiPost } from "@/lib/api";
import type { Payment } from "@/types/payment";

export type { Payment };

export async function createPaymentForBooking(
  bookingId: number | string,
  idempotencyKey?: string,
): Promise<Payment> {
  const headers: Record<string, string> = {};
  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }
  const res = await apiPost<Payment>(
    "/api/payments/",
    { booking_id: Number(bookingId) },
    { headers },
  );
  return res.data;
}

export async function listMyPayments(): Promise<Payment[]> {
  const res = await apiGet<Payment[] | { results: Payment[] }>("/api/payments/");
  const list = Array.isArray(res.data) ? res.data : (res.data?.results ?? []);
  return list;
}

/** Alias: same API as `listMyPayments` — list is scoped by role (admin sees all, etc.). */
export async function listPayments(): Promise<Payment[]> {
  return listMyPayments();
}

/**
 * Payments for one booking. The API returns a role-scoped full list; we filter client-side.
 * (For large datasets, add `?booking=` filtering on the backend.)
 */
export async function listPaymentsByBooking(bookingId: number | string): Promise<Payment[]> {
  const id = String(bookingId);
  const all = await listMyPayments();
  return all.filter((p) => String(p.booking) === id);
}

/**
 * Refund a payment (full if amount omitted, else partial). Backend enforces
 * who may refund (admin: any; host: own org; customer: own). Idempotent on the
 * server — a second call won't double-refund.
 */
export async function refundPayment(paymentId: number | string, amount?: string): Promise<Payment> {
  const body = amount ? { amount } : {};
  const res = await apiPost<Payment>(`/api/payments/${paymentId}/refund/`, body);
  return res.data;
}
