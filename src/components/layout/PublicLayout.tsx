import type { ReactNode } from "react";

import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export function PublicLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="bg-bg text-text min-h-screen">
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
