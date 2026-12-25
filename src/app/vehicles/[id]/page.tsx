/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AreaMap } from "@/components/features/AreaMap";
import { toArea } from "@/lib/map";
import { BookingWidget } from "@/components/features/BookingWidget";
import { photoUrl } from "@/components/features/Cards";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted } from "@/components/ui/Typography";
import { ERA_LABEL, localDate, POLICY_TEXT } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import { rows, type BusyRange, type Paged, type Review, type Vehicle } from "@/lib/vrc";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const car = await serverGet<Vehicle>(`/api/vehicles/${id}/`, 60);
  if (!car) return { title: "Car not found" };
  return {
    title: `Rent a ${car.year} ${car.make} ${car.model} in ${car.city}`,
    description:
      car.description?.slice(0, 160) || `Rent this ${car.era} ${car.make} from a verified owner.`,
  };
}

export default async function VehiclePage({ params }: Props): Promise<JSX.Element> {
  const { id } = await params;
  const [car, busy, reviewData] = await Promise.all([
    serverGet<Vehicle>(`/api/vehicles/${id}/`, 30),
    serverGet<BusyRange[]>(`/api/vehicles/${id}/calendar/`, 30),
    serverGet<Paged<Review>>(`/api/reviews/?vehicle=${id}`, 120),
  ]);
  if (!car) notFound();
  const reviews = rows(reviewData);
  const title = `${car.year} ${car.make} ${car.model}${car.trim ? ` ${car.trim}` : ""}`;
  const approxArea = toArea(car.id, car.approx_latitude, car.approx_longitude, title);
  const facts: [string, string | number | null][] = [
    ["Era", ERA_LABEL[car.era] ?? car.era],
    ["Transmission", car.transmission],
    ["Fuel", car.fuel],
    ["Seats", car.seats],
    ["Mileage", car.mileage ? `${car.mileage.toLocaleString()} ${car.distance_unit}` : null],
    [
      "Daily distance included",
      car.daily_distance_limit ? `${car.daily_distance_limit} ${car.distance_unit}` : "Unlimited",
    ],
    [
      "Driving",
      car.drive_mode === "chauffeur_only" ? "Driven by the owner" : "You drive (licence check)",
    ],
    ["Minimum renter age", car.drive_mode === "chauffeur_only" ? null : car.min_renter_age],
  ];

  return (
    <PublicLayout>
      <Section>
        <Container className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <H1>{title}</H1>
                <Muted>
                  {car.city}, {car.state} · {car.country === "CA" ? "Canada" : "United States"}
                </Muted>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge className="capitalize">{car.era}</Badge>
                  {car.instant_book ? (
                    <Badge variant="success">Instant book</Badge>
                  ) : (
                    <Badge>Request to book</Badge>
                  )}
                  <Badge className="capitalize">{car.cancellation_policy} cancellation</Badge>
                </div>
              </div>
              <FavoriteButton vehicle={car.id} />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(car.images.length
                ? car.images
                : [{ id: 0, url: photoUrl([], car.era), position: 0 }]
              )
                .slice(0, 4)
                .map((img, i) => (
                  <img
                    key={img.id}
                    src={img.url ?? img.image}
                    alt={`${title} photo ${i + 1}`}
                    className={`border-border w-full rounded-lg border object-cover ${i === 0 ? "aspect-[16/10] sm:col-span-2" : "aspect-[4/3]"}`}
                  />
                ))}
            </div>
            {car.description ? (
              <Card>
                <H2 className="mb-2 text-xl">About this car</H2>
                <p className="leading-relaxed whitespace-pre-line">{car.description}</p>
              </Card>
            ) : null}
            <Card>
              <H2 className="mb-3 text-xl">Details</H2>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {facts
                  .filter(([, v]) => v !== null && v !== "")
                  .map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-textMuted">{k}</dt>
                      <dd className="capitalize">{v}</dd>
                    </div>
                  ))}
              </dl>
            </Card>
            {approxArea ? (
              <Card>
                <H2 className="mb-2 text-xl">Approximate area</H2>
                <AreaMap areas={[approxArea]} height={260} />
                <p className="text-textMuted mt-2 text-sm">
                  The circle shows the general area only. The exact pickup address is shared after
                  your booking is confirmed.
                </p>
              </Card>
            ) : null}
            <Card>
              <H2 className="mb-2 text-xl">Cancellation</H2>
              <p className="text-sm">{POLICY_TEXT[car.cancellation_policy]}</p>
              <p className="text-textMuted mt-2 text-sm">
                If the owner cancels, you get a full refund.
              </p>
            </Card>
            {car.owner ? (
              <Card>
                <H2 className="mb-2 text-xl">Owner</H2>
                <p>
                  {car.owner.name}
                  {car.owner.approved ? (
                    <Badge variant="success" className="ml-2">
                      Verified owner
                    </Badge>
                  ) : null}
                </p>
                <Muted>
                  {car.owner.rating
                    ? `★ ${car.owner.rating.toFixed(1)} · ${car.owner.review_count} reviews · `
                    : ""}
                  Member since{" "}
                  {car.owner.member_since ? new Date(car.owner.member_since).getFullYear() : "—"}
                </Muted>
                <p className="text-textMuted mt-2 text-sm">
                  The exact pickup address is shared after your booking is confirmed. You can
                  message the owner from your booking.
                </p>
              </Card>
            ) : null}
            <Card>
              <H2 className="mb-3 text-xl">Reviews</H2>
              {reviews.length ? (
                <ul className="space-y-4">
                  {reviews.map((r) => (
                    <li key={r.id}>
                      <p className="font-medium">
                        {"★".repeat(r.rating)}
                        <span className="text-textMuted">{"★".repeat(5 - r.rating)}</span>{" "}
                        {r.author_name}
                      </p>
                      {r.comment ? <p className="text-sm">{r.comment}</p> : null}
                      <Muted className="text-xs">{localDate(r.created_at)}</Muted>
                    </li>
                  ))}
                </ul>
              ) : (
                <Muted>No reviews yet.</Muted>
              )}
            </Card>
          </div>
          <div>
            <BookingWidget car={car} busy={busy ?? []} />
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
