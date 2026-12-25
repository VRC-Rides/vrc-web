/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import Link from "next/link";

import { StatusBadge } from "@/components/common/States";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SaleListing, Vehicle, VehicleImage } from "@/lib/vrc";

type AnyImage = VehicleImage | { url: string };

/** URL of a listing's first photo, or null when the owner has not added one yet. */
export function photoUrl(images: AnyImage[] | undefined): string | null {
  const first = images?.[0] as (VehicleImage & { url?: string }) | undefined;
  return first?.url ?? first?.image ?? null;
}

export function imageSrc(img: AnyImage): string {
  const i = img as VehicleImage & { url?: string };
  return i.url ?? i.image ?? "";
}

/** A listing photo, or a quiet text panel when there is none (never a placeholder picture). */
export function CarPhoto({
  src,
  alt,
  className,
  sizes = "aspect-[4/3]",
  eager = false,
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
}): JSX.Element {
  return (
    <div className={cn("bg-muted relative overflow-hidden rounded-xl", sizes, className)}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="text-textMuted flex h-full w-full items-center justify-center p-6 text-center text-base">
          Photos coming soon
        </div>
      )}
    </div>
  );
}

function Bolt(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      <path d="M9.3 1 3 9h4.2L6.6 15 13 7H8.8z" />
    </svg>
  );
}

export function CarCard({
  car,
  eager = false,
  href,
}: {
  car: Vehicle;
  eager?: boolean;
  href?: string;
}): JSX.Element {
  const title = `${car.year} ${car.make} ${car.model}`;
  const weekend =
    car.weekend_rate && car.weekend_rate !== car.daily_rate
      ? money(car.weekend_rate, car.currency)
      : null;
  return (
    <Link
      href={href ?? `/vehicles/${car.id}`}
      className="group cq block rounded-xl focus-visible:outline-offset-4"
    >
      <CarPhoto src={photoUrl(car.images)} alt={title} eager={eager} />
      <div className="mt-3 space-y-0.5">
        <h3 className="t-card text-text group-hover:text-primary transition-colors">
          {title}
          {car.trim ? <span className="text-textMuted font-normal"> {car.trim}</span> : null}
        </h3>
        <p className="text-textMuted text-sm">
          {car.city}, {car.state}
          {typeof car.distance_km === "number" ? ` · ${Math.round(car.distance_km)} km away` : ""}
        </p>
        <p className="price flex flex-wrap items-baseline gap-x-2 pt-1 text-base">
          <span>
            <span className="font-semibold">{money(car.daily_rate, car.currency)}</span>
            <span className="text-textMuted"> / day</span>
          </span>
          {weekend ? <span className="text-textMuted text-sm">Weekends {weekend}</span> : null}
        </p>
        {car.instant_book || car.for_sale_listing_id ? (
          <p className="flex flex-wrap gap-x-3 pt-1 text-sm">
            {car.instant_book ? (
              <span className="text-primary inline-flex items-center gap-1 font-semibold">
                <Bolt /> Instant book
              </span>
            ) : null}
            {car.for_sale_listing_id ? <span className="text-textMuted">Also for sale</span> : null}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

export function ListingCard({ listing }: { listing: SaleListing }): JSX.Element {
  const place = [listing.city, listing.state].filter(Boolean).join(", ");
  return (
    <Link href={`/buy/${listing.id}`} className="group cq block rounded-xl">
      <CarPhoto src={photoUrl(listing.images)} alt={listing.title} />
      <div className="mt-3 space-y-0.5">
        <h3 className="t-card text-text group-hover:text-primary transition-colors">
          {listing.title}
        </h3>
        <p className="text-textMuted text-sm">
          {place}
          {listing.mileage
            ? ` · ${listing.mileage.toLocaleString("en-US")} ${listing.distance_unit}`
            : ""}
        </p>
        <p className="price flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-base">
          <span className="font-semibold">{money(listing.asking_price, listing.currency)}</span>
          {listing.negotiable ? (
            <span className="text-textMuted text-sm">Open to offers</span>
          ) : null}
          {listing.status !== "active" ? <StatusBadge status={listing.status} /> : null}
        </p>
      </div>
    </Link>
  );
}
