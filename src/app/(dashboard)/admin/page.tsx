"use client";

import { AdminQueues } from "@/components/features/AdminQueues";
import { PageTitle } from "@/components/common/States";

export default function AdminHome(): JSX.Element {
  return (
    <div className="space-y-fl-m">
      <PageTitle
        title="Admin"
        subtitle="Approvals, money and safety. Only what is waiting is shown."
      />
      <AdminQueues variant="list" />
    </div>
  );
}
