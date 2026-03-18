import Link from "next/link";
import type { Metadata } from "next";
import Image from "next/image";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { getVehiclePlaceholderImage } from "@/lib/vehicle-media";
import { getVehicleById } from "@/lib/vehicles";

interface VehicleDetailsPageProps {
  params: Promise<{ id: string }>;
}

function getVehicleDisplayName(name?: string): string {
  return name?.trim() ? name : "Vintage Ride";
}

function getLocation(city?: string | null, state?: string | null): string {
  return `${city ?? "Location coming soon"}${state ? `, ${state}` : ""}`;
}

export async function generateMetadata({ params }: VehicleDetailsPageProps): Promise<Metadata> {
  const { id } = await params;
  const vehicle = await getVehicleById(id);
  const title = getVehicleDisplayName(vehicle?.name);

  return {
    title: `${title}`,
    description: `Explore details for ${title} on VRC Rides. Pricing and instant booking features are coming soon.`,
  };
}

export const revalidate = 300;

export default async function VehicleDetailsPage({
  params,
}: VehicleDetailsPageProps): Promise<JSX.Element> {
  const { id } = await params;
  const vehicle = await getVehicleById(id);

  if (!vehicle) {
    return (
      <PublicLayout>
        <Section className="py-20">
          <Container className="max-w-3xl">
            <Card className="space-y-4 text-center">
              <H1 className="text-3xl">Vehicle details coming soon</H1>
              <Text className="text-textMuted">
                We could not load this vehicle right now. Please try again shortly or explore
                available rides.
              </Text>
              <div className="flex justify-center gap-3">
                <Link href="/">
                  <Button>Back to homepage</Button>
                </Link>
                <Link href="/cars-in/hyderabad">
                  <Button variant="secondary">Browse by city</Button>
                </Link>
              </div>
            </Card>
          </Container>
        </Section>
      </PublicLayout>
    );
  }

  const title = getVehicleDisplayName(vehicle.name);
  const location = getLocation(vehicle.city, vehicle.state);
  const citySlug = vehicle.city?.trim()
    ? vehicle.city.toLowerCase().replaceAll(" ", "-")
    : "hyderabad";
  const tags = [vehicle.category, vehicle.capacity ? `${vehicle.capacity} seats` : null].filter(
    Boolean,
  ) as string[];
  const images = vehicle.images ?? [];
  const mainImageUrl = images[0]?.url;
  const placeholderSrc = getVehiclePlaceholderImage(vehicle.category);

  return (
    <PublicLayout>
      <Section>
        <Container className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Card className="space-y-4 p-4 sm:p-6">
              <div className="bg-muted border-border relative aspect-[16/10] overflow-hidden rounded-lg border">
                {mainImageUrl ? (
                  <img src={mainImageUrl} alt={title} className="h-full w-full object-cover" />
                ) : (
                  <Image
                    src={placeholderSrc}
                    alt={title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 60vw"
                  />
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {images.slice(1, 6).map((img) => (
                    <div
                      key={img.id}
                      className="border-border h-16 w-24 shrink-0 overflow-hidden rounded border"
                    >
                      {img.url ? (
                        <img src={img.url} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <H1 className="text-3xl">{title}</H1>
                <Text className="text-textMuted">{location}</Text>
                <div className="flex flex-wrap gap-2">
                  {(tags.length > 0 ? tags : ["Vintage"]).map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </div>
              </div>

              <div className="border-border grid gap-3 border-t pt-4 sm:grid-cols-2">
                <div>
                  <Muted className="text-xs">Category</Muted>
                  <Text>{vehicle.category ?? "To be updated"}</Text>
                </div>
                <div>
                  <Muted className="text-xs">Capacity</Muted>
                  <Text>{vehicle.capacity ? `${vehicle.capacity} seats` : "To be updated"}</Text>
                </div>
                <div>
                  <Muted className="text-xs">Listed on</Muted>
                  <Text>
                    {vehicle.created_at
                      ? new Date(vehicle.created_at).toLocaleDateString()
                      : "Recently"}
                  </Text>
                </div>
                <div>
                  <Muted className="text-xs">Status</Muted>
                  <Text>{vehicle.is_active ? "Available" : "Unavailable"}</Text>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="space-y-4">
              <H2 className="text-2xl">Pricing available soon</H2>
              <Text className="text-textMuted text-sm">
                This is a preview listing page while detailed pricing, availability calendar, and
                booking flow are being finalized.
              </Text>
              <Muted className="text-xs">Vehicle ID: {vehicle.id}</Muted>
              <div className="space-y-2">
                <Link
                  href={`${ROUTES.BOOKING_REQUEST}?vehicleId=${encodeURIComponent(vehicle.id)}`}
                >
                  <Button className="w-full">Request booking</Button>
                </Link>
                <Link href="/">
                  <Button className="w-full" variant="secondary">
                    Explore more rides
                  </Button>
                </Link>
                <Link href={`/cars-in/${citySlug}`}>
                  <Button variant="secondary" className="w-full">
                    More in this city
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
