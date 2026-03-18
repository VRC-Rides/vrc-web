import { apiGet, apiPost } from "@/lib/api";

export interface Payment {
  id: number;
  booking: number;
  status: string;
  amount?: string;
  currency?: string;
  gateway?: string;
  created_at?: string;
  booking_details?: { vehicle_name?: string; total_amount?: string };
}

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
