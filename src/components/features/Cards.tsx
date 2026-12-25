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

const ERA_NAME: Record<string, string> = { vintage: "Vintage", classic: "Classic", retro: "Retro" };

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
        <div className="text-textMuted flex h-full w-full items-center justify-center p-6 text-center text-sm">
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

export function CarCard({ car, eager = false }: { car: Vehicle; eager?: boolean }): JSX.Element {
  const name = `${car.make} ${car.model}`;
  const title = `${car.year} ${name}`;
  return (
    <Link
      href={`/vehicles/${car.id}`}
      className="group block focus-visible:outline-offset-4"
      aria-label={`${title}, ${car.city}, ${money(car.daily_rate, car.currency)} a day`}
    >
      <CarPhoto src={photoUrl(car.images)} alt={title} eager={eager} />
      <div className="mt-3.5 space-y-1">
        <p className="text-textMuted flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.16em] uppercase">
          <span>
            {car.year} · {ERA_NAME[car.era] ?? car.era}
          </span>
          {car.instant_book ? (
            <span className="text-primary inline-flex items-center gap-1 tracking-normal normal-case">
              <Bolt /> Instant book
            </span>
          ) : null}
        </p>
        <h3 className="font-display text-text group-hover:text-primary text-[1.35rem] leading-snug transition-colors">
          {name}
          {car.trim ? <span className="text-textMuted"> {car.trim}</span> : null}
        </h3>
        <p className="text-textMuted text-sm">
          {car.city}, {car.state}
          {typeof car.distance_km === "number" ? ` · ${Math.round(car.distance_km)} km away` : ""}
        </p>
        <p className="pt-1 text-[0.95rem]">
          <span className="font-semibold">{money(car.daily_rate, car.currency)}</span>
          <span className="text-textMuted"> / day</span>
          {car.for_sale_listing_id ? (
            <span className="text-textMuted"> · also for sale</span>
          ) : null}
        </p>
      </div>
    </Link>
  );
}

export function ListingCard({ listing }: { listing: SaleListing }): JSX.Element {
  const place = [listing.city, listing.state].filter(Boolean).join(", ");
  return (
    <Link href={`/buy/${listing.id}`} className="group block" aria-label={listing.title}>
      <CarPhoto src={photoUrl(listing.images)} alt={listing.title} />
      <div className="mt-3.5 space-y-1">
        <p className="text-textMuted text-[0.72rem] font-semibold tracking-[0.16em] uppercase">
          For sale · {ERA_NAME[listing.era] ?? listing.era}
        </p>
        <h3 className="font-display text-text group-hover:text-primary text-[1.35rem] leading-snug transition-colors">
          {listing.title}
        </h3>
        <p className="text-textMuted text-sm">
          {place}
          {listing.mileage ? ` · ${listing.mileage.toLocaleString()} ${listing.distance_unit}` : ""}
        </p>
        <p className="flex flex-wrap items-center gap-2 pt-1 text-[0.95rem]">
          <span className="font-semibold">{money(listing.asking_price, listing.currency)}</span>
          {listing.negotiable ? <span className="text-textMuted">· open to offers</span> : null}
          {listing.status !== "active" ? <StatusBadge status={listing.status} /> : null}
        </p>
      </div>
    </Link>
  );
}
