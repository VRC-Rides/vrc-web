import { apiPost } from "@/lib/api";
import type { Booking } from "@/types/booking";

interface CreateBookingPayload {
  vehicle: string;
  package: string;
  start_at: string;
  end_at: string;
  total_amount: string;
}

export async function createBooking(payload: CreateBookingPayload): Promise<Booking> {
  const response = await apiPost<Booking, CreateBookingPayload>("/api/bookings/", payload);
  return response.data;
}
