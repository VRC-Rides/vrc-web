export type PaymentProvider = "stripe" | "razorpay";
export type PaymentStatus = "pending" | "succeeded" | "success" | "failed" | "refunded";

export interface Payment {
  id: string | number;
  booking?: string | number;
  bookingId?: string | number;
  gateway?: PaymentProvider;
  provider?: PaymentProvider;
  amount: number | string;
  currency: "USD" | "INR" | string;
  status: PaymentStatus;
  transaction_id?: string;
  created_at?: string;
  updated_at?: string;
}
