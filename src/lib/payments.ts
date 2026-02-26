import { apiGet } from "@/lib/api";
import type { Payment } from "@/types/payment";

interface PaginatedResponse<T> {
  results?: T[];
}

function toArray(payload: Payment[] | PaginatedResponse<Payment>): Payment[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  return Array.isArray(payload.results) ? payload.results : [];
}

export async function listPayments(): Promise<Payment[]> {
  try {
    const response = await apiGet<Payment[] | PaginatedResponse<Payment>>("/api/payments/");
    return toArray(response.data);
  } catch {
    return [];
  }
}

export async function listPaymentsByBooking(bookingId: string): Promise<Payment[]> {
  try {
    const response = await apiGet<Payment[] | PaginatedResponse<Payment>>(
      `/api/payments/?booking=${encodeURIComponent(bookingId)}`,
    );
    const serverFiltered = toArray(response.data);
    if (serverFiltered.length > 0) {
      return serverFiltered;
    }
  } catch {
    // fallback below
  }

  const allPayments = await listPayments();
  return allPayments.filter((payment) => {
    const paymentBookingId = String(payment.booking ?? payment.bookingId ?? "");
    return paymentBookingId === String(bookingId);
  });
}
