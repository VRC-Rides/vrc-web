export type PaymentProvider = "stripe" | "razorpay";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface Payment {
  id: string;
  bookingId: string;
  provider: PaymentProvider;
  amount: number;
  currency: "USD" | "INR";
  status: PaymentStatus;
}
