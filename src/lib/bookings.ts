import { apiPost } from "@/lib/api";
import type { Booking } from "@/types/booking";
import { apiGet } from "@/lib/api";

interface CreateBookingPayload {
  vehicle: string;
  package: string;
  start_at: string;
  end_at: string;
  total_amount: string;
}

interface PaginatedResponse<T> {
  results?: T[];
}

function toArray(payload: Booking[] | PaginatedResponse<Booking>): Booking[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  return Array.isArray(payload.results) ? payload.results : [];
}

export async function createBooking(payload: CreateBookingPayload): Promise<Booking> {
  const response = await apiPost<Booking, CreateBookingPayload>("/api/bookings/", payload);
  return response.data;
}

export async function listBookings(): Promise<Booking[]> {
  const response = await apiGet<Booking[] | PaginatedResponse<Booking>>("/api/bookings/");
  return toArray(response.data);
}

export async function getBookingById(id: string): Promise<Booking> {
  const response = await apiGet<Booking>(`/api/bookings/${id}/`);
  return response.data;
}

export async function cancelBooking(id: string): Promise<Booking> {
  await apiPost<{ ok: boolean; status: string }>(`/api/bookings/${id}/cancel/`, {});
  return getBookingById(id);
}

export async function confirmBooking(id: string): Promise<Booking> {
  await apiPost<{ ok: boolean; status: string }>(`/api/bookings/${id}/confirm/`, {});
  return getBookingById(id);
}
