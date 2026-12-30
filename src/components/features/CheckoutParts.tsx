"use client";

import Link from "next/link";
import { useState } from "react";

import { CarPhoto, photoUrl } from "@/components/features/Cards";
import { PriceLines } from "@/components/features/PriceLines";
import { buttonClass } from "@/components/ui/Button";
import { bookingRangeText, dayRangeText, distanceFromYou, money } from "@/lib/format";
import { showDistance, usePlace } from "@/lib/place";
import { DAY_RULE, timeLabel } from "@/lib/times";
import type { Alternative, CheckoutInfo, NearestWindow, Quote } from "@/lib/vrc";

export function quoteLines(
  q: Quote,
): { label: string; amount: string | number; strong?: boolean; muted?: boolean }[] {
  return [
    ...(q.weekday_days
      ? [
          {
            label: `${money(q.daily_rate, q.currency)} × ${q.weekday_days} ${q.weekday_days === 1 ? "weekday" : "weekdays"}`,
            amount: Number(q.daily_rate) * q.weekday_days,
          },
        ]
      : []),
    ...(q.weekend_days
      ? [
          {
            label: `${money(q.weekend_rate ?? q.daily_rate, q.currency)} × ${q.weekend_days} weekend ${q.weekend_days === 1 ? "day" : "days"}`,
            amount: Number(q.weekend_rate ?? q.daily_rate) * q.weekend_days,
          },
        ]
      : []),
    ...(Number(q.addon_amount) ? [{ label: "Add-on", amount: q.addon_amount }] : []),
    ...(Number(q.service_fee) ? [{ label: "Service fee", amount: q.service_fee }] : []),
    ...(Number(q.tax) ? [{ label: `Tax (${q.tax_percent}%)`, amount: q.tax }] : []),
    { label: "Total", amount: q.total, strong: true },
    ...(Number(q.deposit)
      ? [{ label: "Deposit, held not charged", amount: q.deposit, muted: true }]
      : []),
  ];
}

/**
 * The car, the dates and the total, on every step. One short block; "Price details" opens the full
 * price over the page without moving anything.
 */
export function CheckoutSummary({ info }: { info: CheckoutInfo }): JSX.Element {
  const [open, setOpen] = useState(false);
  const photo = photoUrl(info.vehicle.image ? [{ url: info.vehicle.image }] : []);
  return (
    <div
      className="border-border relative flex items-center gap-3 border-b pb-[var(--space-xs)]"
      data-testid="checkout-summary"
    >
      {photo ? (
        <CarPhoto
          src={photo}
          alt=""
          sizes="aspect-[3/2] w-[calc(5*var(--u))] shrink-0"
          className="rounded-md"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-serif font-medium">{info.vehicle.name}</span>
          <span className="price font-semibold" data-testid="checkout-total">
            {money(info.quote.total, info.quote.currency)} total
          </span>
        </p>
        <p className="text-textMuted" data-testid="checkout-when">
          {bookingRangeText({
            pickup_text: info.pickup_text,
            return_text: info.return_text,
            start_at: info.start_at,
            end_at: info.end_at,
            timezone: "",
            timezone_label: info.timezone_label,
          })}
        </p>
      </div>
      <button
        type="button"
        className="link shrink-0 self-start"
        aria-expanded={open}
        aria-controls="price-details"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Hide price" : "Price details"}
      </button>
      {open ? (
        <div
          id="price-details"
          className="border-border bg-bg p-fl-s absolute inset-x-0 top-full z-20 max-h-[60dvh] space-y-2 overflow-y-auto border"
        >
          <PriceLines currency={info.quote.currency} lines={quoteLines(info.quote)} />
          <p className="text-textMuted">{DAY_RULE}</p>
          <p className="text-textMuted">{info.hold_text}</p>
          {info.quote.late_pickup_text ? (
            <p className="text-textMuted" data-testid="late-pickup">
              {info.quote.late_pickup_text}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** The chosen time is taken: the nearest free dates for this car, and other cars free for exactly this time. */
export function Unavailable({
  info,
  message,
  pick,
  carHref,
  alternativeHref,
}: {
  info: CheckoutInfo;
  message: string;
  /** Choose one of the free windows: the checkout reloads with these dates and times. */
  pick: (w: NearestWindow) => void;
  carHref: string;
  alternativeHref: (car: Alternative) => string;
}): JSX.Element {
  const nearest = info.nearest ?? [];
  const others = info.alternatives ?? [];
  // Older servers do not send "taken": then the only reason shown here was a taken time.
  const taken = info.taken !== false;
  return (
    <div className="space-y-fl-m max-w-[calc(52*var(--u))]" data-testid="unavailable">
      <div className="space-y-1">
        <h1 className="t-h2">{taken ? "These dates are taken" : "Choose another time"}</h1>
        <p role="alert" className="text-danger font-medium">
          {message}
        </p>
        <p>
          <Link className="link" href={carHref}>
            Choose other dates for this car
          </Link>
        </p>
      </div>
      <NearestWindows nearest={nearest} pick={pick} />
      <OtherCars others={others} alternativeHref={alternativeHref} />
      {taken && !nearest.length && !others.length ? (
        <p className="text-textMuted">No other free dates or cars were found for this time.</p>
      ) : null}
    </div>
  );
}

/** Free windows of the same length for this car, nearest before and after. One tap picks one. */
export function NearestWindows({
  nearest,
  pick,
  heading: H = "h2",
}: {
  nearest: NearestWindow[];
  pick: (w: NearestWindow) => void;
  heading?: "h2" | "h3";
}): JSX.Element | null {
  if (!nearest.length) return null;
  return (
    <section className="space-y-2" aria-labelledby="nearest-h">
      <H id="nearest-h" className="t-card">
        Nearest free dates for this car
      </H>
      <ul className="flex flex-wrap gap-3">
        {nearest.map((w) => (
          <li key={`${w.when}-${w.start_date}-${w.start_time}`}>
            <button
              type="button"
              className={buttonClass("secondary", "md", "h-auto flex-col items-start gap-1 py-3")}
              onClick={() => pick(w)}
              data-testid="nearest-window"
            >
              <span>
                {w.when === "before" ? "Earlier" : "Later"}:{" "}
                {dayRangeText(w.start_date, w.end_date)}
              </span>
              <span className="text-textMuted font-normal">
                {timeLabel(w.start_time)} to {timeLabel(w.end_time)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Other cars free for exactly these dates and times, nearest first. */
export function OtherCars({
  others,
  alternativeHref,
  heading: H = "h2",
}: {
  others: Alternative[];
  alternativeHref: (car: Alternative) => string;
  heading?: "h2" | "h3";
}): JSX.Element | null {
  const { place } = usePlace();
  if (!others.length) return null;
  return (
    <section className="space-y-2" aria-labelledby="others-h">
      <H id="others-h" className="t-card">
        Other cars free for these dates and times
      </H>
      <ul className="space-y-3">
        {others.map((car) => {
          const far = showDistance(distanceFromYou(car), place);
          return (
            <li key={car.id}>
              <Link
                href={alternativeHref(car)}
                data-testid="alternative-car"
                className="border-border hover:border-text/40 flex items-center gap-3 border p-2"
              >
                <CarPhoto
                  src={photoUrl(car.images)}
                  alt=""
                  sizes="aspect-[3/2] w-[calc(7*var(--u))] shrink-0"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-serif font-medium">{car.name}</span>
                  <span className="text-textMuted block">
                    {car.neighborhood ? `${car.neighborhood}, ` : ""}
                    {car.city}
                    {far ? `, ${far}` : ""}
                  </span>
                </span>
                <span className="price shrink-0 text-right">
                  <span className="block font-semibold">
                    {money(car.daily_rate, car.currency)} a day
                  </span>
                  {car.total ? (
                    <span className="text-textMuted block">
                      {money(car.total, car.currency)} total
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
