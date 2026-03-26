import Link from "next/link";
import type { Metadata } from "next";

import { BookingRequestForm } from "@/components/features/BookingRequestForm";
import { SuggestedDates } from "@/components/features/SuggestedDates";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listPackages } from "@/lib/packages";
import { getVehicleById } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "Request Booking",
  description: "Start a booking request for your selected vintage ride.",
};

interface BookingRequestPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

export default async function BookingRequestPage({
  searchParams,
}: BookingRequestPageProps): Promise<JSX.Element> {
  const params = await searchParams;
  const vehicleId = firstValue(params.vehicleId);
  const from = firstValue(params.from);
  const to = firstValue(params.to);
  const type = firstValue(params.type).toLowerCase();
  const vehicle = vehicleId ? await getVehicleById(vehicleId) : null;
  const packages = await listPackages();
  const selectedPackageId = firstValue(params.packageId) || packages[0]?.id || "";

  if (!vehicleId || !vehicle) {
    return (
      <PublicLayout>
        <Section className="py-20">
          <Container className="max-w-3xl">
            <Card className="space-y-4 text-center">
              <H1 className="text-3xl">Select a vehicle first</H1>
              <Text className="text-textMuted">
                Booking starts from a vehicle details page so we can capture the right ride.
              </Text>
              <Link href={ROUTES.VEHICLES}>
                <Button>Browse vehicles</Button>
              </Link>
            </Card>
          </Container>
        </Section>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <Section>
        <Container className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Card className="space-y-4">
              <H1 className="text-3xl">Request booking</H1>
              <Text className="text-textMuted">
                Complete your trip details. You will review everything before moving to payment.
              </Text>
              <BookingRequestForm
                vehicleId={String(vehicle.id)}
                initialFrom={from}
                initialTo={to}
                initialType={type}
                initialPackageId={selectedPackageId}
                packages={packages}
              />
            </Card>
          </div>

          <div className="space-y-4 lg:col-span-2">
            <Card className="space-y-3">
              <H2 className="text-xl">{vehicle.name ?? "Vintage Ride"}</H2>
              <Text className="text-textMuted">
                {vehicle.city ?? "City coming soon"}
                {vehicle.state ? `, ${vehicle.state}` : ""}
              </Text>
              <Text className="text-sm">Pricing available at payment stage.</Text>
            </Card>
            <Card className="space-y-3 p-4">
              <SuggestedDates vehicleId={vehicle.id} />
            </Card>
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
