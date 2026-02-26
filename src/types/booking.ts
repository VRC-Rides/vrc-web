export type BookingStatus = "created" | "pending" | "confirmed" | "cancelled" | "completed";

export interface Booking {
  id: string | number;
  vehicle?: string;
  package?: string;
  user?: string;
  vehicleId?: string;
  customerId?: string;
  start_at?: string;
  end_at?: string;
  startAt?: string;
  endAt?: string;
  total_amount?: string;
  status: BookingStatus;
  created_at?: string;
}
