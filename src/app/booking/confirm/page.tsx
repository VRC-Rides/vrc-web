import Link from "next/link";
import type { Metadata } from "next";

import { ConfirmBookingButton } from "@/components/features/ConfirmBookingButton";
import { PriceBreakdown } from "@/components/features/PriceBreakdown";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
import { getQuote, type BookingQuote } from "@/lib/bookings";
import { ROUTES } from "@/lib/constants";
import { listPackages } from "@/lib/packages";
import { getVehicleById } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "Confirm Booking",
  description: "Review your booking summary before moving to payment.",
};

interface BookingConfirmPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

function diffInDays(from: string, to: string): number | null {
  const fromDate = new Date(from);
  const toDate = new Date(to);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    return null;
  }
  const diffMs = toDate.getTime() - fromDate.getTime();
  if (diffMs < 0) {
    return null;
  }
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export default async function BookingConfirmPage({
  searchParams,
}: BookingConfirmPageProps): Promise<JSX.Element> {
  const params = await searchParams;
  const vehicleId = firstValue(params.vehicleId);
  const packageId = firstValue(params.packageId);
  const from = firstValue(params.from);
  const to = firstValue(params.to);
  const type = firstValue(params.type) || "any";

  const vehicle = vehicleId ? await getVehicleById(vehicleId) : null;
  const packages = await listPackages();
  const selectedPackage = packages.find((pkg) => pkg.id === packageId) ?? null;
  const days = diffInDays(from, to);
  const isValid = Boolean(vehicle && selectedPackage && from && to && days);

  if (!isValid || !vehicle) {
    const backUrl = vehicleId
      ? (() => {
          const search = new URLSearchParams();
          search.set("vehicleId", vehicleId);
          if (packageId) search.set("packageId", packageId);
          if (from) search.set("from", from);
          if (to) search.set("to", to);
          if (type) search.set("type", type);
          const qs = search.toString();
          return qs ? `${ROUTES.BOOKING_REQUEST}?${qs}` : ROUTES.BOOKING_REQUEST;
        })()
      : ROUTES.VEHICLES;

    return (
      <PublicLayout>
        <Section className="py-20">
          <Container className="max-w-3xl">
            <Card className="space-y-4 text-center">
              <H1 className="text-3xl">Booking details are incomplete</H1>
              <Text className="text-textMuted">
                Please return to booking request and select a valid date range.
              </Text>
              <Link href={backUrl}>
                <Button>Back to request form</Button>
              </Link>
            </Card>
          </Container>
        </Section>
      </PublicLayout>
    );
  }

  // Server-authoritative quote. Falls back to a local estimate only if the
  // quote endpoint is unreachable, so the page still renders.
  let quote: BookingQuote | null = null;
  try {
    quote = await getQuote({
      packageId: packageId,
      startAt: `${from}T00:00:00Z`,
      endAt: `${to}T23:59:59Z`,
    });
  } catch {
    quote = null;
  }
  const basePrice = Number.parseFloat(selectedPackage?.base_price ?? "0");
  const estimatedTotal = quote ? Number.parseFloat(quote.total) : basePrice * (days ?? 1);

  return (
    <PublicLayout>
      <Section>
        <Container className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Card className="space-y-4">
              <H1 className="text-3xl">Confirm booking</H1>
              <Text className="text-textMuted">
                Review this summary, then continue to secure payment.
              </Text>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Muted className="text-xs">Vehicle</Muted>
                  <Text>{vehicle.name ?? "Vintage Ride"}</Text>
                </div>
                <div>
                  <Muted className="text-xs">Ride type</Muted>
                  <Text className="capitalize">{type}</Text>
                </div>
                <div>
                  <Muted className="text-xs">Package</Muted>
                  <Text>{selectedPackage?.name ?? "N/A"}</Text>
                </div>
                <div>
                  <Muted className="text-xs">Pickup</Muted>
                  <Text>{from}</Text>
                </div>
                <div>
                  <Muted className="text-xs">Return</Muted>
                  <Text>{to}</Text>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="space-y-4">
              <H2 className="text-xl">Trip summary</H2>
              <Text className="text-sm">
                Location: {vehicle.city ?? "City coming soon"}
                {vehicle.state ? `, ${vehicle.state}` : ""}
              </Text>
              {quote ? (
                <PriceBreakdown quote={quote} />
              ) : (
                <div className="space-y-1">
                  <Text>Duration: {days} day(s)</Text>
                  <Text>Estimated total: {estimatedTotal.toFixed(2)}</Text>
                  <Muted className="text-xs">Final total is confirmed at checkout.</Muted>
                </div>
              )}
              <Badge>Creates booking, then moves to payment</Badge>
              <ConfirmBookingButton
                vehicleId={String(vehicle.id)}
                packageId={packageId}
                from={from}
                to={to}
                type={type}
                totalAmount={estimatedTotal.toFixed(2)}
              />
            </Card>
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
