import { BookingDetailPanel } from "@/components/common/BookingDetailPanel";

interface HostBookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function HostBookingDetailPage({
  params,
}: HostBookingDetailPageProps): Promise<JSX.Element> {
  const { id } = await params;
  return <BookingDetailPanel bookingId={id} actor="host" backHref="/host" />;
}
