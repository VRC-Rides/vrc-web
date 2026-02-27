"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { getAdminSnapshot } from "@/lib/admin";
import type { AdminSnapshot } from "@/lib/admin";
import { ROUTES } from "@/lib/constants";
import type { Booking } from "@/types/booking";
import type { Payment } from "@/types/payment";
import type { VehiclePublic } from "@/types/vehicle";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, H3, Muted, Text } from "@/components/ui/Typography";

function formatDate(value?: string): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

function useAdminOverview(): {
  snapshot: AdminSnapshot | null;
  loading: boolean;
} {
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getAdminSnapshot()
      .then((data) => {
        if (active) {
          setSnapshot(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setSnapshot(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { snapshot, loading };
}

function computeMetrics(snapshot: AdminSnapshot): {
  totalVehicles: number;
  activeVehicles: number;
  totalBookings: number;
  bookingsLast7Days: number;
  pendingConfirmations: number;
  cancelledCount: number;
  confirmedCount: number;
  pendingPayments: number;
  failedPayments: number;
  succeededPayments: number;
} {
  const vehicles = snapshot.vehicles;
  const totalVehicles = vehicles.length;
  const activeVehicles = vehicles.filter((v: VehiclePublic) => v.is_active === true).length;

  const bookings = snapshot.bookings;
  const totalBookings = bookings.length;
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const bookingsLast7Days = bookings.filter((b: Booking) => {
    const created = b.created_at ? new Date(b.created_at).getTime() : 0;
    return created >= sevenDaysAgo;
  }).length;
  const pendingConfirmations = bookings.filter(
    (b: Booking) => b.status === "created" || b.status === "pending",
  ).length;
  const cancelledCount = bookings.filter((b: Booking) => b.status === "cancelled").length;
  const confirmedCount = bookings.filter(
    (b: Booking) => b.status === "confirmed" || b.status === "completed",
  ).length;

  const payments = snapshot.payments;
  const pendingPayments = payments.filter((p: Payment) => p.status === "pending").length;
  const failedPayments = payments.filter((p: Payment) => p.status === "failed").length;
  const succeededPayments = payments.filter(
    (p: Payment) => p.status === "succeeded" || p.status === "success",
  ).length;

  return {
    totalVehicles,
    activeVehicles,
    totalBookings,
    bookingsLast7Days,
    pendingConfirmations,
    cancelledCount,
    confirmedCount,
    pendingPayments,
    failedPayments,
    succeededPayments,
  };
}

export default function AdminOverviewPage(): JSX.Element {
  const { snapshot, loading } = useAdminOverview();

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardBody>
            <Muted>Loading overview...</Muted>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="space-y-6">
        <Card>
          <CardBody>
            <p className="text-danger text-sm">Unable to load overview.</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  const metrics = computeMetrics(snapshot);
  const recentBookings = [...snapshot.bookings]
    .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))
    .slice(0, 10);
  const recentPayments = [...snapshot.payments]
    .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <H2>Admin Overview</H2>
          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.VEHICLES}>
              <Button size="sm" variant="secondary">
                Browse vehicles
              </Button>
            </Link>
            <Link href={ROUTES.HOST_BOOKINGS}>
              <Button size="sm" variant="secondary">
                Host bookings
              </Button>
            </Link>
            <Link href={ROUTES.CUSTOMER_BOOKINGS}>
              <Button size="sm" variant="secondary">
                Customer bookings
              </Button>
            </Link>
            <Link href={ROUTES.ADMIN_BOOKINGS}>
              <Button size="sm" variant="secondary">
                All bookings
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardBody>
          <Muted>Platform-level metrics and recent activity.</Muted>
        </CardBody>
      </Card>

      {snapshot.errors.length > 0 ? (
        <Card className="border-danger">
          <CardBody>
            <p className="text-danger text-sm font-medium">Some data could not be loaded:</p>
            <ul className="text-danger mt-1 list-inside list-disc text-sm">
              {snapshot.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardBody>
            <Muted className="text-xs">Total vehicles</Muted>
            <Text className="text-2xl font-semibold">{metrics.totalVehicles}</Text>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <Muted className="text-xs">Active vehicles</Muted>
            <Text className="text-2xl font-semibold">{metrics.activeVehicles}</Text>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <Muted className="text-xs">Pending confirmations</Muted>
            <Text className="text-2xl font-semibold">{metrics.pendingConfirmations}</Text>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <Muted className="text-xs">Total bookings</Muted>
            <Text className="text-2xl font-semibold">{metrics.totalBookings}</Text>
            {metrics.bookingsLast7Days > 0 ? (
              <Muted className="text-xs">({metrics.bookingsLast7Days} in last 7 days)</Muted>
            ) : null}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <H3>Recent bookings</H3>
            <Link href={ROUTES.ADMIN_BOOKINGS}>
              <Button size="sm" variant="secondary">
                View all
              </Button>
            </Link>
          </CardHeader>
          <CardBody className="p-0">
            {recentBookings.length === 0 ? (
              <div className="p-4">
                <Muted>No bookings yet.</Muted>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-border bg-muted/50 border-b">
                      <th className="p-3 text-left font-medium">Date</th>
                      <th className="p-3 text-left font-medium">Booking</th>
                      <th className="p-3 text-left font-medium">Status</th>
                      <th className="p-3 text-left font-medium">Customer</th>
                      <th className="p-3 text-left font-medium">City</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map((b) => (
                      <tr key={String(b.id)} className="border-border border-b last:border-0">
                        <td className="p-3">{formatDate(b.created_at)}</td>
                        <td className="p-3">
                          <Link
                            href={`${ROUTES.ADMIN_BOOKINGS}/${encodeURIComponent(String(b.id))}`}
                            className="text-primary hover:underline"
                          >
                            #{b.id}
                          </Link>
                        </td>
                        <td className="p-3">
                          <Badge>{b.status}</Badge>
                        </td>
                        <td className="p-3">{b.user_email ?? (b.user ? String(b.user) : "—")}</td>
                        <td className="p-3">{b.city ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <H3>Recent payments</H3>
          </CardHeader>
          <CardBody className="p-0">
            {recentPayments.length === 0 ? (
              <div className="p-4">
                <Muted>No payments yet.</Muted>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-border bg-muted/50 border-b">
                      <th className="p-3 text-left font-medium">ID</th>
                      <th className="p-3 text-left font-medium">Status</th>
                      <th className="p-3 text-left font-medium">Gateway</th>
                      <th className="p-3 text-left font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPayments.map((p) => (
                      <tr key={String(p.id)} className="border-border border-b last:border-0">
                        <td className="p-3">#{p.id}</td>
                        <td className="p-3">
                          <Badge
                            variant={
                              p.status === "succeeded" || p.status === "success"
                                ? "success"
                                : p.status === "failed"
                                  ? "danger"
                                  : undefined
                            }
                          >
                            {p.status}
                          </Badge>
                        </td>
                        <td className="p-3">{p.gateway ?? p.provider ?? "—"}</td>
                        <td className="p-3">
                          {p.amount != null && p.amount !== ""
                            ? `${p.amount} ${p.currency ?? ""}`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
