"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listMyPayments, type Payment } from "@/lib/payments";

function formatDate(value: string | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

export default function CustomerTransactionsPage(): JSX.Element {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listMyPayments();
      setPayments(list);
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardBody>
            <Muted>Loading transactions...</Muted>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <H2>My transactions</H2>
          <Link href={ROUTES.CUSTOMER_BOOKINGS}>
            <Button size="sm" variant="secondary">
              My bookings
            </Button>
          </Link>
        </CardHeader>
        <CardBody>
          <Muted>Payment history for your bookings.</Muted>
        </CardBody>
      </Card>

      {payments.length === 0 ? (
        <Card>
          <CardBody>
            <Muted>No transactions yet.</Muted>
            <Link href={ROUTES.VEHICLES}>
              <Button className="mt-3">Browse vehicles</Button>
            </Link>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-border bg-muted/50 border-b">
                    <th className="p-3 text-left font-medium">Date</th>
                    <th className="p-3 text-left font-medium">Booking</th>
                    <th className="p-3 text-left font-medium">Amount</th>
                    <th className="p-3 text-left font-medium">Status</th>
                    <th className="p-3 text-left font-medium">Gateway</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-border border-b last:border-0">
                      <td className="p-3">{formatDate(p.created_at)}</td>
                      <td className="p-3">
                        <Link
                          href={`${ROUTES.CUSTOMER_BOOKINGS}/${encodeURIComponent(String(p.booking))}`}
                          className="text-primary hover:underline"
                        >
                          #{p.booking}
                        </Link>
                      </td>
                      <td className="p-3">
                        {p.amount != null ? `${p.amount} ${p.currency ?? ""}` : "—"}
                      </td>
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
                      <td className="p-3">{p.gateway ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
