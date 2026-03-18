import Link from "next/link";
import type { Metadata } from "next";

import { PayBookingButton } from "@/components/features/PayBookingButton";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { getVehicleById } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "Payment",
  description: "Complete payment for your VRC Rides booking.",
};

interface BookingPaymentPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

export default async function BookingPaymentPage({
  searchParams,
}: BookingPaymentPageProps): Promise<JSX.Element> {
  const params = await searchParams;
  const bookingId = firstValue(params.bookingId);
  const vehicleId = firstValue(params.vehicleId);
  const packageId = firstValue(params.packageId);
  const from = firstValue(params.from);
  const to = firstValue(params.to);
  const type = firstValue(params.type) || "any";
  const vehicle = vehicleId ? await getVehicleById(vehicleId) : null;

  if (!bookingId) {
    if (!vehicle) {
      return (
        <PublicLayout>
          <Section className="py-20">
            <Container className="max-w-3xl">
              <Card className="space-y-4 text-center">
                <H1 className="text-3xl">Payment session unavailable</H1>
                <Text className="text-textMuted">
                  Please restart your booking from the vehicle page to generate a fresh summary.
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
    const recommendedProvider = vehicle.state?.toLowerCase().includes("india")
      ? "Razorpay"
      : "Stripe";
    return (
      <PublicLayout>
        <Section>
          <Container className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Card className="space-y-4">
                <H1 className="text-3xl">Payment step</H1>
                <Text className="text-textMuted">
                  Complete your booking by proceeding to payment. You will need to be signed in.
                </Text>
                <div className="flex flex-wrap gap-2">
                  <Badge>Stripe</Badge>
                  <Badge>Razorpay</Badge>
                </div>
                <Card className="bg-muted p-4">
                  <Muted className="text-xs">Recommended provider</Muted>
                  <Text>
                    For this booking: <strong>{recommendedProvider}</strong>
                  </Text>
                </Card>
              </Card>
            </div>
            <div className="lg:col-span-2">
              <Card className="space-y-3">
                <H2 className="text-xl">Booking summary</H2>
                <Text>{vehicle.name ?? "Vintage Ride"}</Text>
                <Muted>
                  {vehicle.city ?? "City coming soon"}
                  {vehicle.state ? `, ${vehicle.state}` : ""}
                </Muted>
                <Text className="text-sm">From: {from || "TBD"}</Text>
                <Text className="text-sm">To: {to || "TBD"}</Text>
                <Muted className="text-xs">
                  No booking ID yet. Confirm on the previous step first.
                </Muted>
                <Link href={ROUTES.VEHICLES}>
                  <Button className="w-full">Browse vehicles</Button>
                </Link>
              </Card>
            </div>
          </Container>
        </Section>
      </PublicLayout>
    );
  }

  const recommendedProvider = vehicle?.state?.toLowerCase().includes("india")
    ? "Razorpay"
    : "Stripe";

  return (
    <PublicLayout>
      <Section>
        <Container className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Card className="space-y-4">
              <H1 className="text-3xl">Payment</H1>
              <Text className="text-textMuted">
                Complete payment for booking #{bookingId}. Amount will be charged per your booking
                summary.
              </Text>
              <div className="flex flex-wrap gap-2">
                <Badge>Stripe</Badge>
                <Badge>Razorpay</Badge>
              </div>
              <Card className="bg-muted p-4">
                <Muted className="text-xs">Provider</Muted>
                <Text>
                  Gateway for this booking: <strong>{recommendedProvider}</strong>
                </Text>
              </Card>
              <PayBookingButton bookingId={bookingId} />
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="space-y-3">
              <H2 className="text-xl">Booking summary</H2>
              <Text>{vehicle?.name ?? "Vintage Ride"}</Text>
              <Muted>
                {vehicle?.city ?? "—"}
                {vehicle?.state ? `, ${vehicle.state}` : ""}
              </Muted>
              <Text className="text-sm">From: {from || "TBD"}</Text>
              <Text className="text-sm">To: {to || "TBD"}</Text>
              <Text className="text-sm">Booking ID: {bookingId}</Text>
              <div className="space-y-2 pt-2">
                <Link href={`${ROUTES.CUSTOMER_BOOKINGS}/${encodeURIComponent(bookingId)}`}>
                  <Button variant="secondary" className="w-full">
                    View booking
                  </Button>
                </Link>
                <Link href={ROUTES.VEHICLES}>
                  <Button className="w-full">Browse vehicles</Button>
                </Link>
              </div>
            </Card>
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
