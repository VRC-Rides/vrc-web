import type { ReactNode } from "react";

import { VerifyEmailBanner } from "@/components/features/EmailVerification";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

/** Public page frame: header, optional email-verification banner, main content, footer. */
export function PublicLayout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <div className={`theme-light bg-bg text-text flex min-h-screen flex-col ${className ?? ""}`}>
      <a
        href="#main-content"
        className="bg-primary absolute left-[-9999px] font-medium text-white focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:px-4 focus:py-2 focus:ring-2 focus:ring-white focus:outline-none"
      >
        Skip to main content
      </a>
      <Navbar />
      <VerifyEmailBanner />
      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
