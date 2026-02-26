import { BookingDetailPanel } from "@/components/common/BookingDetailPanel";

interface CustomerBookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function CustomerBookingDetailPage({
  params,
}: CustomerBookingDetailPageProps): Promise<JSX.Element> {
  const { id } = await params;
  return <BookingDetailPanel bookingId={id} actor="customer" backHref="/customer" />;
}
