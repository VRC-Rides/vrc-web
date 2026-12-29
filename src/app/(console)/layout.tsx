import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: { default: "VRC Rides Admin", template: "%s | VRC Rides Admin" },
  robots: { index: false, follow: false },
};

export default function ConsoleRouteLayout({ children }: { children: ReactNode }): JSX.Element {
  return <AdminShell>{children}</AdminShell>;
}
