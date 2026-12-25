/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import Link from "next/link";

import { StatusBadge } from "@/components/common/States";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { money } from "@/lib/format";
import { getVehiclePlaceholderImage } from "@/lib/vehicle-media";
import type { SaleListing, Vehicle, VehicleImage } from "@/lib/vrc";

export function photoUrl(
  images: (VehicleImage | { url: string })[] | undefined,
  era?: string,
): string {
  const first = images?.[0] as (VehicleImage & { url?: string }) | undefined;
  return first?.url ?? first?.image ?? getVehiclePlaceholderImage(era);
}

function Photo({ src, alt }: { src: string; alt: string }): JSX.Element {
  return (
    <div className="bg-muted border-border relative aspect-[16/10] overflow-hidden rounded-lg border">
      <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />
    </div>
  );
}

export function CarCard({ car }: { car: Vehicle }): JSX.Element {
  const title = `${car.year} ${car.make} ${car.model}`;
  return (
    <Link
      href={`/vehicles/${car.id}`}
      className="block h-full"
      aria-label={`${title}, ${car.city}`}
    >
      <Card className="hover:border-primary/40 flex h-full flex-col gap-3 p-4">
        <Photo src={photoUrl(car.images, car.era)} alt={title} />
        <div>
          <h3 className="line-clamp-1 text-lg font-semibold">{title}</h3>
          <p className="text-textMuted text-sm">
            {car.city}, {car.state}
            {typeof car.distance_km === "number" ? ` � ${car.distance_km} km away` : ""}
          </p>
        </div>
        <p className="text-sm">
          <span className="font-semibold">{money(car.daily_rate, car.currency)}</span> / day
          {car.weekend_rate ? (
            <span className="text-textMuted">
              {" "}
              · weekends {money(car.weekend_rate, car.currency)}
            </span>
          ) : null}
        </p>
        <div className="mt-auto flex flex-wrap gap-2">
          <Badge className="capitalize">{car.era}</Badge>
          {car.instant_book ? (
            <Badge variant="success">Instant book</Badge>
          ) : (
            <Badge>Request to book</Badge>
          )}
          {car.for_sale_listing_id ? <Badge variant="warning">Also for sale</Badge> : null}
          {car.owner?.rating ? (
            <Badge>
              ★ {car.owner.rating.toFixed(1)} ({car.owner.review_count})
            </Badge>
          ) : null}
        </div>
      </Card>
    </Link>
  );
}

export function ListingCard({ listing }: { listing: SaleListing }): JSX.Element {
  return (
    <Link href={`/buy/${listing.id}`} className="block h-full" aria-label={listing.title}>
      <Card className="hover:border-primary/40 flex h-full flex-col gap-3 p-4">
        <Photo src={photoUrl(listing.images, listing.era)} alt={listing.title} />
        <div>
          <h3 className="line-clamp-1 text-lg font-semibold">{listing.title}</h3>
          <p className="text-textMuted text-sm">
            {[listing.city, listing.state].filter(Boolean).join(", ")}
            {listing.mileage
              ? ` · ${listing.mileage.toLocaleString()} ${listing.distance_unit}`
              : ""}
          </p>
        </div>
        <p className="text-lg font-semibold">
          {money(listing.asking_price, listing.currency)}
          {listing.negotiable ? (
            <span className="text-textMuted text-sm font-normal"> · open to offers</span>
          ) : null}
        </p>
        <div className="mt-auto flex flex-wrap gap-2">
          <Badge className="capitalize">{listing.era}</Badge>
          {listing.status !== "active" ? <StatusBadge status={listing.status} /> : null}
          {listing.seller.verified ? <Badge variant="success">Verified seller</Badge> : null}
        </div>
      </Card>
    </Link>
  );
}
