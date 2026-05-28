import type { BookingQuote } from "@/lib/bookings";
import { Muted, Text } from "@/components/ui/Typography";

interface PriceBreakdownProps {
  quote: BookingQuote;
}

function money(amount: string, currency: string): string {
  const value = Number.parseFloat(amount);
  if (Number.isNaN(value)) return `${currency} ${amount}`;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

/** Server-authoritative price breakdown. Only shows fee/deposit rows when non-zero. */
export function PriceBreakdown({ quote }: PriceBreakdownProps): JSX.Element {
  const { currency } = quote;
  const hasServiceFee = Number.parseFloat(quote.service_fee) > 0;
  const hasDeposit = Number.parseFloat(quote.deposit) > 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Muted className="text-sm">
          {money(quote.base_price, currency)} × {quote.days} day{quote.days === 1 ? "" : "s"}
        </Muted>
        <Text className="text-sm">{money(quote.subtotal, currency)}</Text>
      </div>
      {hasServiceFee ? (
        <div className="flex items-center justify-between">
          <Muted className="text-sm">Service fee</Muted>
          <Text className="text-sm">{money(quote.service_fee, currency)}</Text>
        </div>
      ) : null}
      {hasDeposit ? (
        <div className="flex items-center justify-between">
          <Muted className="text-sm">Refundable deposit</Muted>
          <Text className="text-sm">{money(quote.deposit, currency)}</Text>
        </div>
      ) : null}
      <div className="border-border mt-2 flex items-center justify-between border-t pt-2">
        <Text className="font-semibold">Total</Text>
        <Text className="font-semibold">{money(quote.total, currency)}</Text>
      </div>
    </div>
  );
}
