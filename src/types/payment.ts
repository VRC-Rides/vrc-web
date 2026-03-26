export type PaymentProvider = "stripe" | "razorpay";
export type PaymentStatus = "pending" | "succeeded" | "success" | "failed" | "refunded";

export interface Payment {
  id: string | number;
  booking?: string | number;
  bookingId?: string | number;
  /** API may return a plain string (e.g. stripe / razorpay). */
  gateway?: PaymentProvider | string;
  provider?: PaymentProvider | string;
  amount?: number | string;
  currency?: "USD" | "INR" | string;
  status?: PaymentStatus | string;
  booking_details?: { vehicle_name?: string; total_amount?: string };
  transaction_id?: string;
  created_at?: string;
  updated_at?: string;
}
