export type BookingStatus = "created" | "pending" | "confirmed" | "cancelled" | "completed";

/** UI filter: All, Pending (created/pending), Created (needs confirmation), Confirmed, Cancelled */
export type BookingStatusFilter = "all" | "pending" | "created" | "confirmed" | "cancelled";

export type BookingSort = "newest" | "oldest";

export interface BookingFiltersState {
  status: BookingStatusFilter;
  query: string;
  sort: BookingSort;
  from?: string;
  to?: string;
}

export interface Booking {
  id: string | number;
  vehicle?: string;
  package?: string;
  user?: string;
  vehicleId?: string;
  customerId?: string;
  /** Present when API expands user (e.g. admin list) */
  user_email?: string;
  /** Present when API includes location (e.g. admin list) */
  city?: string;
  start_at?: string;
  end_at?: string;
  startAt?: string;
  endAt?: string;
  total_amount?: string;
  status: BookingStatus;
  created_at?: string;
}
