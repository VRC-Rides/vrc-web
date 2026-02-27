import type { Booking, BookingFiltersState, BookingStatus } from "@/types/booking";

const STATUS_MAP: Record<BookingFiltersState["status"], BookingStatus[] | null> = {
  all: null,
  pending: ["created", "pending"],
  created: ["created"],
  confirmed: ["confirmed", "completed"],
  cancelled: ["cancelled"],
};

function matchesStatus(booking: Booking, statusFilter: BookingFiltersState["status"]): boolean {
  const allowed = STATUS_MAP[statusFilter];
  if (!allowed) return true;
  return allowed.includes(booking.status);
}

function matchesQuery(booking: Booking, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const id = String(booking.id).toLowerCase();
  const vehicle = String(booking.vehicle ?? booking.vehicleId ?? "").toLowerCase();
  const pkg = String(booking.package ?? "").toLowerCase();
  return id.includes(q) || vehicle.includes(q) || pkg.includes(q);
}

function inDateRange(booking: Booking, from?: string, to?: string): boolean {
  const start = booking.start_at ?? booking.startAt;
  const end = booking.end_at ?? booking.endAt;
  if (!from && !to) return true;
  if (from && end) {
    const endDate = end.slice(0, 10);
    if (endDate < from) return false;
  }
  if (to && start) {
    const startDate = start.slice(0, 10);
    if (startDate > to) return false;
  }
  return true;
}

export function filterAndSortBookings(
  bookings: Booking[],
  filters: BookingFiltersState,
): Booking[] {
  let result = bookings.filter(
    (b) =>
      matchesStatus(b, filters.status) &&
      matchesQuery(b, filters.query) &&
      inDateRange(b, filters.from, filters.to),
  );
  const sortKey = (b: Booking) => b.created_at ?? b.start_at ?? b.startAt ?? String(b.id);
  result = [...result].sort((a, b) => {
    const ka = sortKey(a);
    const kb = sortKey(b);
    const cmp = (ka ?? "").localeCompare(kb ?? "");
    return filters.sort === "newest" ? -cmp : cmp;
  });
  return result;
}
