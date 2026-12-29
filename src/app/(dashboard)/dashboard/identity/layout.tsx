import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Identity and driver's license" };

export default function Layout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
