export type PaymentProvider = "stripe" | "razorpay";
export type PaymentStatus = "pending" | "succeeded" | "success" | "failed" | "refunded";

/**
 * Transient gateway-specific data returned on POST /api/payments/.
 * Used by the client to complete the charge with the payment provider directly
 * (so card data never touches our backend). Never populated on list/retrieve.
 */
export interface PaymentProviderData {
  gateway: PaymentProvider;
  transaction_id: string;
  // Stripe-only:
  client_secret?: string;
  publishable_key?: string;
  // Razorpay-only:
  order_id?: string;
  key_id?: string;
  amount?: number;
  currency?: string;
}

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
  provider_data?: PaymentProviderData | null;
}
