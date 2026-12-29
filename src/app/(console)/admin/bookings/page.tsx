"use client";

import { Suspense, useMemo } from "react";

import { useConsole } from "@/components/admin/AdminShell";
import {
  DataTable,
  FilterBar,
  Pager,
  ReasonAction,
  Section,
  useListParams,
} from "@/components/admin/parts";
import { Async, Empty, ListSkeleton, PageTitle, StatusBadge } from "@/components/common/States";
import { Select } from "@/components/common/Fields";
import { Input } from "@/components/ui/Input";
import { useLoad } from "@/hooks/useLoad";
import { adminApi, type SuspendedTrip } from "@/lib/adminApi";
import { adminBookingHref } from "@/lib/constants";
import { BOOKING_STATUS, localDate, money } from "@/lib/format";
import { admin, rows, type Booking } from "@/lib/vrc";

const PAGE = 25;
const STATUSES = [
  "requested",
  "awaiting_payment",
  "held",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "expired",
  "declined",
];

function SuspendedTrips(): JSX.Element | null {
  const { reload: reloadMenu } = useConsole();
  const { data, reload } = useLoad(() => adminApi.suspendedTrips());
  if (!data?.length) return null;
  const decide = (b: SuspendedTrip, decision: "keep" | "cancel") => async (reason: string) => {
    await adminApi.decideTrip(b.id, decision, reason);
    await reload();
    reloadMenu();
  };
  return (
    <Section title="Trips with a suspended person">
      <p className="text-textMuted measure text-sm">
        These trips are not canceled automatically. Keep a trip, or cancel it with the usual refund
        rules. Both sides are told only that the booking is under review.
      </p>
      <DataTable
        label="Trips with a suspended person"
        rows={data}
        rowKey={(b) => b.id}
        rowHref={(b) => adminBookingHref(b.id)}
        columns={[
          { key: "trip", label: "Booking", render: (b) => `#${b.id} ${b.car}` },
          { key: "renter", label: "Renter", render: (b) => b.renter },
          { key: "owner", label: "Owner", render: (b) => b.owner },
          {
            key: "who",
            label: "Suspended",
            render: (b) => (b.suspended === "renter" ? "Renter" : "Owner"),
          },
          { key: "start", label: "Pickup", render: (b) => localDate(b.start_at, undefined, true) },
          {
            key: "act",
            label: "Decision",
            render: (b) => (
              <span className="flex flex-wrap justify-end gap-2">
                <ReasonAction
                  label="Keep"
                  confirmLabel="Keep this trip"
                  onSubmit={decide(b, "keep")}
                />
                <ReasonAction
                  label="Cancel"
                  confirmLabel="Cancel this trip"
                  variant="danger"
                  onSubmit={decide(b, "cancel")}
                />
              </span>
            ),
          },
        ]}
      />
    </Section>
  );
}

function Bookings(): JSX.Element {
  const { params, set } = useListParams({
    q: "",
    status: "",
    from: "",
    to: "",
    sort: "-start",
    page: "1",
  });
  const list = useLoad(() => admin.bookings(params.status || undefined), [params.status]);

  const view = useMemo(() => {
    let all: Booking[] = rows(list.data);
    const q = params.q.trim().toLowerCase();
    if (q)
      all = all.filter((b) =>
        [`#${b.id}`, String(b.id), b.vehicle_name, b.renter_name, b.user_email ?? "", b.city]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    if (params.from) all = all.filter((b) => b.start_at.slice(0, 10) >= params.from);
    if (params.to) all = all.filter((b) => b.start_at.slice(0, 10) <= params.to);
    const key = params.sort.replace(/^-/, "");
    const dir = params.sort.startsWith("-") ? -1 : 1;
    const value = (b: Booking): string | number =>
      key === "total"
        ? Number(b.total_amount)
        : key === "status"
          ? b.status
          : key === "car"
            ? b.vehicle_name
            : b.start_at;
    all = [...all].sort((a, b) => (value(a) < value(b) ? -dir : value(a) > value(b) ? dir : 0));
    return all;
  }, [list.data, params.q, params.from, params.to, params.sort]);

  const page = Math.max(1, Number(params.page) || 1);
  const pages = Math.max(1, Math.ceil(view.length / PAGE));
  const shown = view.slice((page - 1) * PAGE, page * PAGE);

  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="Bookings"
        subtitle="Every booking. Open one to see the money, cancel it or refund it."
      />
      <SuspendedTrips />
      <Section title="All bookings">
        <FilterBar>
          <Input
            label="Search"
            type="search"
            placeholder="Car, renter, email or number"
            defaultValue={params.q}
            onChange={(e) => set({ q: e.target.value })}
          />
          <Select
            label="Status"
            value={params.status}
            onChange={(e) => set({ status: e.target.value })}
          >
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {BOOKING_STATUS[s]?.label ?? s}
              </option>
            ))}
          </Select>
          <Input
            label="Pickup from"
            type="date"
            value={params.from}
            onChange={(e) => set({ from: e.target.value })}
          />
          <Input
            label="Pickup to"
            type="date"
            value={params.to}
            onChange={(e) => set({ to: e.target.value })}
          />
        </FilterBar>
        <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
          {() =>
            shown.length === 0 ? (
              <Empty message="No bookings match." />
            ) : (
              <>
                <DataTable
                  label="Bookings"
                  rows={shown}
                  rowKey={(b) => b.id}
                  rowHref={(b) => adminBookingHref(b.id)}
                  sort={params.sort}
                  onSort={(s) => set({ sort: s })}
                  columns={[
                    {
                      key: "car",
                      label: "Booking",
                      sort: "car",
                      render: (b) => `#${b.id} ${b.vehicle_name}`,
                    },
                    { key: "renter", label: "Renter", render: (b) => b.renter_name },
                    {
                      key: "start",
                      label: "Pickup",
                      sort: "start",
                      render: (b) => localDate(b.start_at, b.timezone),
                    },
                    {
                      key: "status",
                      label: "Status",
                      sort: "status",
                      render: (b) => <StatusBadge status={b.status} />,
                    },
                    {
                      key: "total",
                      label: "Total",
                      sort: "total",
                      render: (b) => money(b.total_amount, b.currency),
                    },
                    {
                      key: "refund",
                      label: "Refunded",
                      render: (b) =>
                        Number(b.refund_amount) ? money(b.refund_amount, b.currency) : "None",
                    },
                  ]}
                />
                <Pager
                  page={page}
                  pages={pages}
                  count={view.length}
                  onPage={(p) => set({ page: p })}
                />
              </>
            )
          }
        </Async>
      </Section>
    </div>
  );
}

export default function AdminBookingsPage(): JSX.Element {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <Bookings />
    </Suspense>
  );
}
