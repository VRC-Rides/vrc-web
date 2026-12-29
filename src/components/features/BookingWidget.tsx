"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Select } from "@/components/common/Fields";
import { PriceLines } from "@/components/features/PriceLines";
import { TimeSelect } from "@/components/features/TimePick";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { addDays, money, POLICY_REFUND, POLICY_TEXT } from "@/lib/format";
import { zoneName } from "@/lib/zones";
import {
  addDaysIso,
  DAY_RULE,
  DEFAULT_HOURS,
  freeEndSlots,
  freeStartSlots,
  hourSlots,
  isTime,
  stretchFree,
  timeLabel,
  todayIso,
} from "@/lib/times";
import {
  cars,
  errorMessage,
  type Availability,
  type BusyRange,
  type Quote,
  type Vehicle,
} from "@/lib/vrc";

function overlaps(start: string, end: string, busy: BusyRange[]): boolean {
  // Return day is exclusive (the car comes back that morning).
  return busy.some((b) => start <= b.end_date && addDays(end, -1) >= b.start_date);
}

export function BookingWidget({
  car,
  busy,
  initialStart = "",
  initialEnd = "",
  initialStartTime,
  initialEndTime,
}: {
  car: Vehicle;
  busy: BusyRange[];
  /** Dates already chosen in the search. */
  initialStart?: string;
  initialEnd?: string;
  /** Times already chosen in the search or on the checkout page (24-hour, "10:00"). */
  initialStartTime?: string;
  initialEndTime?: string;
}): JSX.Element {
  const router = useRouter();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const valid = /^\d{4}-\d{2}-\d{2}$/;
  const [start, setStart] = useState(valid.test(initialStart) ? initialStart : "");
  const [end, setEnd] = useState(
    valid.test(initialEnd) && initialEnd > initialStart ? initialEnd : "",
  );
  const hours = car.pickup_hours ?? DEFAULT_HOURS;
  const slots = hourSlots(hours);
  const [startPick, setStartTime] = useState(
    isTime(initialStartTime) ? initialStartTime : slots[0],
  );
  const [endPick, setEndTime] = useState(isTime(initialEndTime) ? initialEndTime : slots[0]);
  const [avail, setAvail] = useState<Availability | null>(null);
  const [addon, setAddon] = useState("");

  // Which days and hours are taken (with the gap kept between trips). Without it, the older calendar is used.
  useEffect(() => {
    let stale = false;
    cars
      .availability(car.id, todayIso(), addDaysIso(todayIso(), 179))
      .then((r) => !stale && setAvail(r.data))
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [car.id]);
  const taken = avail?.busy ?? [];
  const startSlots = freeStartSlots(slots, start, taken);
  // A time that became taken (new dates) shows the first free one instead.
  const startTime = startSlots.includes(startPick) ? startPick : (startSlots[0] ?? startPick);
  const endSlots = freeEndSlots(slots, start, startTime, end, taken);
  const endTime = endSlots.includes(endPick) ? endPick : (endSlots[0] ?? endPick);
  // The price and any error belong to the dates and add-on they were asked for; new dates clear them.
  const [answer, setAnswer] = useState<{ key: string; quote?: Quote; error?: string } | null>(null);

  const clash =
    start && end
      ? avail
        ? !stretchFree(taken, start, startTime, end, endTime)
        : overlaps(start, end, busy)
      : false;
  const key = `${car.id}|${start}|${end}|${startTime}|${endTime}|${addon}`;
  const quote = answer?.key === key ? (answer.quote ?? null) : null;
  const error = answer?.key === key ? (answer.error ?? null) : null;

  useEffect(() => {
    if (!start || !end || end <= start || clash) return;
    const t = setTimeout(() => {
      cars
        .quote({
          vehicle: car.id,
          start_date: start,
          end_date: end,
          start_time: startTime,
          end_time: endTime,
          package: addon || undefined,
        })
        .then((r) => setAnswer({ key, quote: r.data }))
        .catch((err) => setAnswer({ key, error: errorMessage(err) }));
    }, 250);
    return () => clearTimeout(t);
  }, [car.id, start, end, startTime, endTime, addon, clash, key]);

  // Back from the checkout (or any page) to this car: the dates and times chosen here are still there.
  // Kept for this tab only, per car; dates already in the address win.
  const memory = `vrc.pick.${car.id}`;
  useEffect(() => {
    if (initialStart) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(memory) ?? "null") as {
        start: string;
        end: string;
        startTime: string;
        endTime: string;
      } | null;
      if (!saved || !valid.test(saved.start) || !valid.test(saved.end) || saved.end <= saved.start)
        return;
      if (saved.start < today) return;
      setStart(saved.start);
      setEnd(saved.end);
      if (isTime(saved.startTime)) setStartTime(saved.startTime);
      if (isTime(saved.endTime)) setEndTime(saved.endTime);
    } catch {
      /* no saved choice */
    }
    // Only once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!start || !end) return;
    try {
      sessionStorage.setItem(memory, JSON.stringify({ start, end, startTime, endTime }));
    } catch {
      /* private mode: nothing is kept */
    }
  }, [memory, start, end, startTime, endTime]);

  /** No account needed to get here: the checkout step asks how to continue (guest, log in or sign up). */
  function book(): void {
    const sp = new URLSearchParams({
      vehicle: String(car.id),
      start_date: start,
      end_date: end,
      start_time: startTime,
      end_time: endTime,
    });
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
      <p className="text-textMuted mt-[0.2em]" data-testid="day-rule">
        {quote?.day_rule_text ?? DAY_RULE}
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
          booked={(iso) =>
            avail
              ? avail.days?.[iso] === "taken"
              : busy.some((b) => iso >= b.start_date && iso <= b.end_date)
          }
        />
        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(8*var(--u))),1fr))] gap-2">
          <TimeSelect
            id="book-start-time"
            label="Pickup time"
            value={startTime}
            options={startSlots}
            onChange={setStartTime}
          />
          <TimeSelect
            id="book-end-time"
            label="Return time"
            value={endTime}
            options={endSlots}
            onChange={setEndTime}
          />
        </div>
        <p className="text-textMuted mt-1 text-sm" data-testid="hours-note">
          Pickup and return between {timeLabel(hours.start)} and {timeLabel(hours.end)},{" "}
          {zoneName(car.timezone)}. Minimum {car.min_days} day{car.min_days === 1 ? "" : "s"}.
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
          The car is not available at some of those dates and times.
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
        {car.instant_book
          ? "Instant booking: no owner approval. Your card is charged when you book, or once your driver\u2019s license is checked."
          : "We hold the total on your card when you book. You are charged only when the owner approves. The owner has 24 hours to answer."}
      </p>
      {car.for_sale_listing_id ? (
        <Link href={`/buy/${car.for_sale_listing_id}`} className="link mt-[0.9em] inline-block">
          This car is also for sale
        </Link>
      ) : null}
    </div>
  );
}
