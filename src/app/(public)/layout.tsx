import type { ReactNode } from "react";

import { PublicLayout } from "@/components/layout/PublicLayout";

export default function PublicRouteLayout({ children }: { children: ReactNode }): JSX.Element {
  return <PublicLayout>{children}</PublicLayout>;
}
