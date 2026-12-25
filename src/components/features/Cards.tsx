/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import Link from "next/link";

import { BOOKING_STATUS, money, placeName } from "@/lib/format";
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
  sizes = "aspect-[3/2]",
  eager = false,
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
}): JSX.Element {
  return (
    <div className={cn("bg-muted relative overflow-hidden rounded-md", sizes, className)}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="text-textMuted flex h-full w-full items-center justify-center p-6 text-center">
          Photos coming soon
        </div>
      )}
    </div>
  );
}

/** Name and price on one line, the place below: the same for every car card. */
function CardText({
  name,
  price,
  per,
  children,
}: {
  name: string;
  price: string;
  per?: string;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <>
      <div className="mt-[0.8em] flex items-baseline justify-between gap-4">
        <h3 className="t-card group-hover:text-primary transition-colors">{name}</h3>
        <span className="price text-lg font-semibold whitespace-nowrap">
          {price}
          {per ? <span className="text-textMuted font-normal"> {per}</span> : null}
        </span>
      </div>
      {children}
    </>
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
  const away =
    typeof car.distance_km === "number" ? `, ${Math.round(car.distance_km)} km away` : "";
  return (
    <Link href={href ?? `/vehicles/${car.id}`} className="group block">
      <CarPhoto src={photoUrl(car.images)} alt={title} eager={eager} />
      <CardText name={title} price={money(car.daily_rate, car.currency)} per="a day">
        <p className="text-textMuted">
          {placeName(car.city, car.state)}
          {away}
        </p>
      </CardText>
    </Link>
  );
}

export function ListingCard({ listing }: { listing: SaleListing }): JSX.Element {
  return (
    <Link href={`/buy/${listing.id}`} className="group block">
      <CarPhoto src={photoUrl(listing.images)} alt={listing.title} />
      <CardText
        name={`${listing.year} ${listing.make} ${listing.model}`}
        price={money(listing.asking_price, listing.currency)}
      >
        <p className="text-textMuted">{placeName(listing.city, listing.state)}</p>
        {listing.status !== "active" ? (
          <p className="text-primary font-semibold">
            {BOOKING_STATUS[listing.status]?.label ?? listing.status}
          </p>
        ) : null}
      </CardText>
    </Link>
  );
}
