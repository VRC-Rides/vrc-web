import { listBookings } from "@/lib/bookings";
import { listPayments } from "@/lib/payments";
import { listVehicles } from "@/lib/vehicles";
import type { Booking } from "@/types/booking";
import type { Payment } from "@/types/payment";
import type { VehiclePublic } from "@/types/vehicle";

export interface AdminSnapshot {
  vehicles: VehiclePublic[];
  bookings: Booking[];
  payments: Payment[];
  errors: string[];
}

async function safeListVehicles(): Promise<{ data: VehiclePublic[]; error?: string }> {
  try {
    const data = await listVehicles();
    return { data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load vehicles";
    return { data: [], error: message };
  }
}

async function safeListBookings(): Promise<{ data: Booking[]; error?: string }> {
  try {
    const data = await listBookings();
    return { data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load bookings";
    return { data: [], error: message };
  }
}

async function safeListPayments(): Promise<{ data: Payment[]; error?: string }> {
  try {
    const data = await listPayments();
    return { data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load payments";
    return { data: [], error: message };
  }
}

/**
 * Fetch vehicles, bookings, and payments in parallel for admin overview.
 * Returns empty arrays for any failed request and collects errors for banner.
 */
export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  const [vehiclesResult, bookingsResult, paymentsResult] = await Promise.all([
    safeListVehicles(),
    safeListBookings(),
    safeListPayments(),
  ]);

  const errors: string[] = [];
  if (vehiclesResult.error) errors.push(vehiclesResult.error);
  if (bookingsResult.error) errors.push(bookingsResult.error);
  if (paymentsResult.error) errors.push(paymentsResult.error);

  return {
    vehicles: vehiclesResult.data,
    bookings: bookingsResult.data,
    payments: paymentsResult.data,
    errors,
  };
}
