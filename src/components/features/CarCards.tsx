"use client";

import Link from "next/link";
import { useState } from "react";

import { PhotoCarousel, PhotoViewer } from "@/components/features/CarPhotos";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import {
  BOOKING_STATUS,
  carName,
  distanceFromYou,
  money,
  placeName,
  seatsLabel,
} from "@/lib/format";
import { photosOf } from "@/lib/photos";
import { kmBetween, showDistance, usePlace } from "@/lib/place";
import { distanceText, fromKm, type Unit } from "@/lib/search";
import type { SaleListing, Vehicle, VehicleImage } from "@/lib/vrc";

type AnyImage = VehicleImage | { url: string };

function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** Where the car is, relative to the search when there is one. */
export interface PlaceContext {
  place?: { city: string | null } | null;
  unit?: Unit | null;
  /** The results page, so the listing can link back to it. */
  from?: string;
}

/** The listing link: back to these results, and for a rental the dates already chosen in the search. */
function withFrom(href: string, from?: string, dates = false): string {
  if (!from) return href;
  const sp = new URLSearchParams({ from });
  if (dates) {
    const q = new URLSearchParams(from.split("?")[1] ?? "");
    const start = q.get("start_date");
    const end = q.get("end_date");
    if (start && end) {
      sp.set("start_date", start);
      sp.set("end_date", end);
      for (const k of ["start_time", "end_time"]) {
        const t = q.get(k);
        if (t) sp.set(k, t);
      }
    }
  }
  return `${href}?${sp.toString()}`;
}

/**
 * One car card, the same everywhere cars are listed: all photos on the card (arrows, swipe,
 * count), a full-screen viewer on click, the save heart, then name, price, place and two facts.
 * Only the name and details are a link, so the arrows and heart never open the listing.
 */
function Card({
  kind,
  id,
  title,
  images,
  price,
  per,
  where,
  distance,
  facts,
  status,
  href,
  eager,
}: {
  kind: "vehicle" | "listing";
  id: number;
  title: string;
  images: AnyImage[];
  price: string;
  per?: string;
  where: string;
  /** "12 miles from you", on its own line. */
  distance?: string | null;
  facts: string[];
  status?: string | null;
  href: string;
  eager: boolean;
}): JSX.Element {
  const photos = photosOf(images);
  const [viewer, setViewer] = useState<number | null>(null);
  return (
    <article className="min-w-0" data-testid="car-card">
      <PhotoCarousel
        photos={photos}
        title={title}
        eager={eager}
        onOpen={setViewer}
        overlay={
          <FavoriteButton
            variant="heart"
            name={title}
            {...(kind === "vehicle" ? { vehicle: id } : { listing: id })}
          />
        }
      />
      <Link href={href} className="group mt-[0.7em] block">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="t-card group-hover:text-primary min-w-0 transition-colors">{title}</h3>
          <span className="price shrink-0 text-lg font-semibold whitespace-nowrap">
            {price}
            {per ? <span className="text-textMuted text-base font-normal"> {per}</span> : null}
          </span>
        </div>
        <p className="text-textMuted mt-[0.15em]" data-testid="card-where">
          {where}
        </p>
        {distance ? (
          <p className="text-textMuted" data-testid="card-distance">
            {distance}
          </p>
        ) : null}
        {facts.some(Boolean) ? (
          <p className="text-textMuted" data-testid="card-facts">
            {facts.filter(Boolean).join(", ")}
          </p>
        ) : null}
        {status ? <p className="text-primary font-semibold">{status}</p> : null}
      </Link>
      {viewer !== null ? (
        <PhotoViewer
          photos={photos}
          start={viewer}
          title={title}
          price={per ? `${price} ${per}` : price}
          href={href}
          onClose={() => setViewer(null)}
        />
      ) : null}
    </article>
  );
}

/** "12 miles from you", worked out here from the place this browser remembers (never sent anywhere). */
function visitorDistance(
  car: Vehicle,
  place: { lat?: number; lng?: number } | null,
): string | null {
  const lat = Number(car.approx_latitude);
  const lng = Number(car.approx_longitude);
  if (!place || typeof place.lat !== "number" || typeof place.lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || car.approx_latitude == null) return null;
  const unit: Unit = car.distance_unit ?? "mi";
  const n = Math.max(
    1,
    Math.round(fromKm(kmBetween({ lat: place.lat, lng: place.lng }, { lat, lng }), unit)),
  );
  return `${n.toLocaleString("en-US")} ${unit === "mi" ? (n === 1 ? "mile" : "miles") : "km"} from you`;
}

export function CarCard({
  car,
  eager = false,
  href,
  place,
  unit,
  from,
}: { car: Vehicle; eager?: boolean; href?: string } & PlaceContext): JSX.Element {
  const title = `${car.year} ${car.make} ${car.model}`;
  const remembered = usePlace().place;
  return (
    <Card
      kind="vehicle"
      id={car.id}
      title={title}
      images={car.images}
      price={money(car.daily_rate, car.currency)}
      per="a day"
      where={
        distanceText(car, place, unit) ??
        (car.neighborhood
          ? [car.neighborhood, car.city].filter(Boolean).join(", ")
          : placeName(car.city, car.state))
      }
      distance={
        place
          ? null
          : (visitorDistance(car, remembered) ?? showDistance(distanceFromYou(car), remembered))
      }
      facts={[cap(car.transmission), seatsLabel(car.seats)]}
      href={href ?? withFrom(`/vehicles/${car.id}`, from, true)}
      eager={eager}
    />
  );
}

export function ListingCard({
  listing,
  eager = false,
  place,
  unit,
  from,
}: {
  listing: SaleListing & { distance_km?: number | null };
  eager?: boolean;
} & PlaceContext): JSX.Element {
  return (
    <Card
      kind="listing"
      id={listing.id}
      title={carName(listing)}
      images={listing.images}
      price={money(listing.asking_price, listing.currency)}
      where={distanceText(listing, place, unit) ?? placeName(listing.city, listing.state)}
      facts={[
        cap(listing.transmission),
        listing.mileage
          ? `${listing.mileage.toLocaleString("en-US")} ${listing.distance_unit}`
          : "",
      ]}
      status={
        listing.status !== "active"
          ? (BOOKING_STATUS[listing.status]?.label ?? listing.status)
          : null
      }
      href={withFrom(`/buy/${listing.id}`, from)}
      eager={eager}
    />
  );
}
