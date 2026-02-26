import Link from "next/link";
import type { Metadata } from "next";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { Section } from "@/components/ui/Section";
import { H1, H2, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listPackages } from "@/lib/packages";
import { getVehicleById } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "Request Booking | VRCRides",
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

              <form action={ROUTES.BOOKING_CONFIRM} method="get" className="space-y-3">
                <input type="hidden" name="vehicleId" value={vehicle.id} />
                <Input name="from" type="date" label="Pickup date" required defaultValue={from} />
                <Input name="to" type="date" label="Return date" required defaultValue={to} />
                <div className="w-full space-y-1.5">
                  <label htmlFor="request-package" className="text-text text-sm font-medium">
                    Package
                  </label>
                  <select
                    id="request-package"
                    name="packageId"
                    required
                    defaultValue={selectedPackageId}
                    className="border-border bg-surface text-text focus-visible:ring-primary/50 h-10 w-full rounded-md border px-3 text-sm transition outline-none focus-visible:ring-2"
                  >
                    {packages.length === 0 ? <option value="">No package available</option> : null}
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} - {pkg.base_price}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-full space-y-1.5">
                  <label htmlFor="request-type" className="text-text text-sm font-medium">
                    Ride type
                  </label>
                  <select
                    id="request-type"
                    name="type"
                    defaultValue={type || "any"}
                    className="border-border bg-surface text-text focus-visible:ring-primary/50 h-10 w-full rounded-md border px-3 text-sm transition outline-none focus-visible:ring-2"
                  >
                    <option value="any">Any</option>
                    <option value="vintage">Vintage</option>
                    <option value="retro">Retro</option>
                    <option value="classic">Classic</option>
                  </select>
                </div>
                <Button type="submit" className="w-full sm:w-auto" disabled={packages.length === 0}>
                  Continue to summary
                </Button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="space-y-3">
              <H2 className="text-xl">{vehicle.name ?? "Vintage Ride"}</H2>
              <Text className="text-textMuted">
                {vehicle.city ?? "City coming soon"}
                {vehicle.state ? `, ${vehicle.state}` : ""}
              </Text>
              <Text className="text-sm">Pricing available at payment stage (placeholder).</Text>
            </Card>
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
