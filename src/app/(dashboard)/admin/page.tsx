"use client";

import Link from "next/link";

import { ListSkeleton, PageTitle } from "@/components/common/States";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { admin, rows } from "@/lib/vrc";

export default function AdminHome(): JSX.Element {
  const { data, loading } = useLoad(async () => {
    const [v, l, p, bi, c, d, r, fr] = await Promise.all([
      admin.verifications(),
      admin.licenses(),
      admin.policies(),
      admin.bookingInsurance(),
      admin.claims(),
      admin.disputes(),
      admin.reports(),
      admin.unresolvedRefundCount(),
    ]);
    return {
      data: {
        approvals:
          rows(v.data).length + rows(l.data).length + rows(p.data).length + rows(bi.data).length,
        claims: rows(c.data).length,
        disputes: rows(d.data).filter((x) => !["won", "lost", "warning_closed"].includes(x.status))
          .length,
        reports: rows(r.data).length,
        refunds: Number(fr.data.count) || 0,
      },
    };
  });
  if (loading || !data) return <ListSkeleton rows={4} />;
  const tiles = [
    { label: "Waiting for approval", value: data.approvals, href: "/admin/approvals" },
    { label: "Open damage claims", value: data.claims, href: "/admin/claims" },
    { label: "Failed refunds (block payouts)", value: data.refunds, href: "/admin/refunds" },
    { label: "Open disputes", value: data.disputes, href: "/admin/disputes" },
    { label: "Open reports", value: data.reports, href: "/admin/reports" },
  ];
  return (
    <div>
      <PageTitle title="Admin" subtitle="Approvals, money and safety." />
      <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="group block rounded-md">
            <Card className="group-hover:border-text/40 h-full transition-colors">
              <p className="text-textMuted text-sm">{t.label}</p>
              <p className="price t-h2 mt-1">{t.value}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
