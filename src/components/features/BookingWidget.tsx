"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Select } from "@/components/common/Fields";
import { PriceLines } from "@/components/features/PriceLines";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { addDays, money, POLICY_REFUND, POLICY_TEXT } from "@/lib/format";
import { zoneName } from "@/lib/zones";
import { cars, errorMessage, type BusyRange, type Quote, type Vehicle } from "@/lib/vrc";

function overlaps(start: string, end: string, busy: BusyRange[]): boolean {
  // Return day is exclusive (the car comes back that morning).
  return busy.some((b) => start <= b.end_date && addDays(end, -1) >= b.start_date);
}

export function BookingWidget({
  car,
  busy,
  initialStart = "",
  initialEnd = "",
}: {
  car: Vehicle;
  busy: BusyRange[];
  /** Dates already chosen in the search. */
  initialStart?: string;
  initialEnd?: string;
}): JSX.Element {
  const router = useRouter();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const valid = /^\d{4}-\d{2}-\d{2}$/;
  const [start, setStart] = useState(valid.test(initialStart) ? initialStart : "");
  const [end, setEnd] = useState(
    valid.test(initialEnd) && initialEnd > initialStart ? initialEnd : "",
  );
  const [addon, setAddon] = useState("");
  // The price and any error belong to the dates and add-on they were asked for; new dates clear them.
  const [answer, setAnswer] = useState<{ key: string; quote?: Quote; error?: string } | null>(null);

  const clash = start && end ? overlaps(start, end, busy) : false;
  const key = `${car.id}|${start}|${end}|${addon}`;
  const quote = answer?.key === key ? (answer.quote ?? null) : null;
  const error = answer?.key === key ? (answer.error ?? null) : null;

  useEffect(() => {
    if (!start || !end || end <= start || clash) return;
    const t = setTimeout(() => {
      cars
        .quote({ vehicle: car.id, start_date: start, end_date: end, package: addon || undefined })
        .then((r) => setAnswer({ key, quote: r.data }))
        .catch((err) => setAnswer({ key, error: errorMessage(err) }));
    }, 250);
    return () => clearTimeout(t);
  }, [car.id, start, end, addon, clash, key]);

  /** No account needed to get here: the checkout step asks how to continue (guest, log in or sign up). */
  function book(): void {
    const sp = new URLSearchParams({ vehicle: String(car.id), start_date: start, end_date: end });
    if (addon) sp.set("package", addon);
    window.scrollTo({ top: 0, behavior: "instant" });
    router.push(`/checkout?${sp.toString()}`, { scroll: false });
  }

  const deposit = Number(car.security_deposit)
    ? `${money(car.security_deposit, car.currency)} held on your card, not charged unless there is damage.`
    : null;

  return (
    <div className="border-border border border-t-[calc(0.35*var(--u))] border-t-[hsl(var(--panel))] bg-white p-[max(1.2rem,1.6vw)]">
      <p className="price" data-keep-clear>
        <span className="font-serif text-[length:var(--step-3)] leading-[1.1] font-medium">
          {money(car.daily_rate, car.currency)}
        </span>
        <span className="text-textMuted"> a day</span>
      </p>
      {car.weekend_rate && car.weekend_rate !== car.daily_rate ? (
        <p className="price text-textMuted mt-[0.2em]" data-keep-clear>
          {money(car.weekend_rate, car.currency)} on Saturdays and Sundays
        </p>
      ) : null}
      <div className="border-border border-b py-[calc(0.9*var(--u))]">
        <DateRangePicker
          id="book-dates"
          variant="split"
          fieldClassName="border-border hover:border-text/40 focus-visible:border-text bg-surface min-w-0 rounded-md border px-3 py-2 text-left"
          start={start}
          end={end}
          min={today}
          onChange={(s, e) => {
            setStart(s);
            setEnd(e);
          }}
          booked={(iso) => busy.some((b) => iso >= b.start_date && iso <= b.end_date)}
        />
        <p className="text-textMuted mt-1 text-sm">
          At 10:00 AM, {zoneName(car.timezone)}. Minimum {car.min_days} day
          {car.min_days === 1 ? "" : "s"}.
        </p>
      </div>
      {car.addons.length ? (
        <div className="border-border border-b py-[calc(0.9*var(--u))]">
          <Select
            label="Add-on (optional)"
            value={addon}
            onChange={(e) => setAddon(e.target.value)}
          >
            <option value="">None</option>
            {car.addons.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} (+{money(a.base_price, car.currency)})
              </option>
            ))}
          </Select>
        </div>
      ) : null}
      {clash ? (
        <p role="alert" className="text-danger mt-3">
          The car is not available on some of those dates.
        </p>
      ) : null}
      {quote ? (
        <div className="py-[calc(1.1*var(--u))]">
          <PriceLines
            currency={quote.currency}
            lines={[
              ...(quote.weekday_days
                ? [
                    {
                      label: `${money(quote.daily_rate, quote.currency)} × ${quote.weekday_days} ${quote.weekday_days === 1 ? "weekday" : "weekdays"}`,
                      amount: Number(quote.daily_rate) * quote.weekday_days,
                    },
                  ]
                : []),
              ...(quote.weekend_days
                ? [
                    {
                      label: `${money(quote.weekend_rate ?? quote.daily_rate, quote.currency)} × ${quote.weekend_days} weekend ${quote.weekend_days === 1 ? "day" : "days"}`,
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
                ? [{ label: "Deposit, held not charged", amount: quote.deposit, muted: true }]
                : []),
            ]}
          />
        </div>
      ) : deposit ? (
        <p className="py-[calc(1.1*var(--u))]">Deposit: {deposit}</p>
      ) : (
        <div className="py-2" />
      )}
      {error ? (
        <p role="alert" className="text-danger mb-3">
          {error}
        </p>
      ) : null}
      {start && end ? (
        <Button className="w-full" size="lg" disabled={!quote || clash} onClick={book}>
          {car.instant_book ? "Book this car" : "Request to book"}
        </Button>
      ) : (
        <Button
          className="w-full"
          size="lg"
          onClick={() => document.getElementById("book-dates")?.click()}
        >
          Choose dates
        </Button>
      )}
      <p className="mt-[0.9em]">
        {POLICY_REFUND[car.cancellation_policy] ?? POLICY_TEXT[car.cancellation_policy]}
      </p>
      <p className="text-textMuted mt-[0.6em]">
        We hold the total on your card when you book. You are charged only when your booking is
        approved.{car.instant_book ? "" : " The owner has 24 hours to answer."}
      </p>
      {car.for_sale_listing_id ? (
        <Link href={`/buy/${car.for_sale_listing_id}`} className="link mt-[0.9em] inline-block">
          This car is also for sale
        </Link>
      ) : null}
    </div>
  );
}
