import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Your sale listing" };

export default function Layout({ children }: { children: ReactNode }): ReactNode {
  return children;
}
