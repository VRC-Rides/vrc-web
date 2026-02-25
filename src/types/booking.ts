export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export interface Booking {
  id: string;
  vehicleId: string;
  customerId: string;
  startAt: string;
  endAt: string;
  status: BookingStatus;
}
