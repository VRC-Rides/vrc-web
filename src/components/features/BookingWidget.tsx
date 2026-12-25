"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Select, TextArea } from "@/components/common/Fields";
import { PriceLines } from "@/components/features/PriceLines";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { bookingHref, ROUTES } from "@/lib/constants";
import { addDays, money, POLICY_TEXT } from "@/lib/format";
import { bookings, cars, errorMessage, type BusyRange, type Quote, type Vehicle } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

function overlaps(start: string, end: string, busy: BusyRange[]): boolean {
  // Return day is exclusive (the car comes back that morning).
  return busy.some((b) => start <= b.end_date && addDays(end, -1) >= b.start_date);
}

export function BookingWidget({ car, busy }: { car: Vehicle; busy: BusyRange[] }): JSX.Element {
  const router = useRouter();
  const { user } = useAuth();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [addon, setAddon] = useState("");
  const [message, setMessage] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyState, setBusyState] = useState(false);

  const clash = start && end ? overlaps(start, end, busy) : false;

  useEffect(() => {
    setQuote(null);
    setError(null);
    if (!start || !end || end <= start || clash) return;
    const t = setTimeout(() => {
      cars
        .quote({ vehicle: car.id, start_date: start, end_date: end, package: addon || undefined })
        .then((r) => setQuote(r.data))
        .catch((err) => setError(errorMessage(err)));
    }, 250);
    return () => clearTimeout(t);
  }, [car.id, start, end, addon, clash]);

  async function book(): Promise<void> {
    if (!user) {
      router.push(`${ROUTES.LOGIN}?next=/vehicles/${car.id}`);
      return;
    }
    setBusyState(true);
    setError(null);
    try {
      const res = await bookings.create({
        vehicle: car.id,
        start_date: start,
        end_date: end,
        package: addon ? Number(addon) : undefined,
        message,
      });
      router.push(
        res.data.status === "awaiting_payment"
          ? `${ROUTES.BOOKING_PAYMENT}?bookingId=${res.data.id}`
          : bookingHref(res.data.id),
      );
    } catch (err) {
      setError(errorMessage(err, "Could not book these dates."));
    } finally {
      setBusyState(false);
    }
  }

  return (
    <div className="bg-surface border-border shadow-panel p-fl-m space-y-5 rounded-2xl border lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
      <div>
        <p className="price">
          <span className="text-3xl font-bold">{money(car.daily_rate, car.currency)}</span>
          <span className="text-textMuted"> / day</span>
        </p>
        {car.weekend_rate ? (
          <p className="price text-textMuted mt-1 text-sm">
            Saturdays and Sundays {money(car.weekend_rate, car.currency)} / day
          </p>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <p className="text-text text-sm font-semibold">Pickup and return</p>
        <DateRangePicker
          id="book-dates"
          label="Pickup and return dates"
          start={start}
          end={end}
          min={today}
          onChange={(s, e) => {
            setStart(s);
            setEnd(e);
          }}
          isUnavailable={(iso) => busy.some((b) => iso >= b.start_date && iso <= b.end_date)}
        />
      </div>
      <p className="text-textMuted text-sm">
        Pickup and return at 10:00 local time ({car.timezone.replace("_", " ")}). Minimum{" "}
        {car.min_days} day
        {car.min_days === 1 ? "" : "s"}.
      </p>
      {car.addons.length ? (
        <Select label="Add-on (optional)" value={addon} onChange={(e) => setAddon(e.target.value)}>
          <option value="">None</option>
          {car.addons.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} (+{money(a.base_price, car.currency)})
            </option>
          ))}
        </Select>
      ) : null}
      {clash ? (
        <p role="alert" className="text-danger text-sm">
          The car is not available on some of those dates.
        </p>
      ) : null}
      {quote ? (
        <PriceLines
          currency={quote.currency}
          lines={[
            ...(quote.weekday_days
              ? [
                  {
                    label: `${money(quote.daily_rate, quote.currency)} × ${quote.weekday_days} weekday${quote.weekday_days === 1 ? "" : "s"}`,
                    amount: Number(quote.daily_rate) * quote.weekday_days,
                  },
                ]
              : []),
            ...(quote.weekend_days
              ? [
                  {
                    label: `${money(quote.weekend_rate ?? quote.daily_rate, quote.currency)} × ${quote.weekend_days} weekend day${quote.weekend_days === 1 ? "" : "s"}`,
                    amount: Number(quote.weekend_rate ?? quote.daily_rate) * quote.weekend_days,
                  },
                ]
              : []),
            ...(Number(quote.addon_amount)
              ? [{ label: "Add-on", amount: quote.addon_amount }]
              : []),
            ...(Number(quote.service_fee)
              ? [{ label: "Service fee", amount: quote.service_fee }]
              : []),
            ...(Number(quote.tax)
              ? [{ label: `Tax (${quote.tax_percent}%)`, amount: quote.tax }]
              : []),
            { label: "Total", amount: quote.total, strong: true },
            ...(Number(quote.deposit)
              ? [
                  {
                    label: "Refundable deposit hold (not charged)",
                    amount: quote.deposit,
                    muted: true,
                  },
                ]
              : []),
          ]}
        />
      ) : null}
      {!car.instant_book && quote ? (
        <TextArea
          label="Message to the owner (optional)"
          value={message}
          maxLength={1000}
          onChange={(e) => setMessage(e.target.value)}
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
      <div className="bg-muted space-y-1 rounded-xl p-4 text-sm">
        <p className="font-semibold">Before you book</p>
        <p className="text-textMuted">
          {car.instant_book
            ? "You'll pay right away to confirm."
            : "The owner has 24 hours to accept. You pay only after they accept."}
        </p>
        {Number(car.security_deposit) ? (
          <p className="text-textMuted">
            Deposit: {money(car.security_deposit, car.currency)} held on your card, released after
            the trip unless there is damage.
          </p>
        ) : null}
        <p className="text-textMuted">Refunds: {POLICY_TEXT[car.cancellation_policy]}</p>
      </div>
      <Button
        className="w-full"
        size="lg"
        disabled={!quote || clash}
        loading={busyState}
        onClick={book}
      >
        {car.instant_book ? "Book now" : "Request to book"}
      </Button>
      {car.for_sale_listing_id ? (
        <Link href={`/buy/${car.for_sale_listing_id}`} className="link block text-sm">
          This car is also for sale
        </Link>
      ) : null}
    </div>
  );
}
