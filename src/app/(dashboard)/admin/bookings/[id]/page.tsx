import { BookingDetailPanel } from "@/components/common/BookingDetailPanel";

interface AdminBookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminBookingDetailPage({
  params,
}: AdminBookingDetailPageProps): Promise<JSX.Element> {
  const { id } = await params;
  return <BookingDetailPanel bookingId={id} actor="admin" backHref="/admin" />;
}
