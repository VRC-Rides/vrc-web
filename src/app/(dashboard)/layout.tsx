import type { ReactNode } from "react";

import { DashboardLayout } from "@/components/layout/DashboardLayout";

export default function DashboardRouteLayout({ children }: { children: ReactNode }): JSX.Element {
  return <DashboardLayout>{children}</DashboardLayout>;
}
