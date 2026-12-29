import type { Metadata } from "next";
import { Suspense } from "react";

import { Checkout } from "@/components/features/Checkout";
import { Loading } from "@/components/common/States";
import { FitScreen } from "@/components/layout/FitScreen";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

/** Checkout frames itself: the one-screen card step, or the full page for anything else. */
export default function PaymentPage(): JSX.Element {
  return (
    <Suspense
      fallback={
        <FitScreen>
          <Loading />
        </FitScreen>
      }
    >
      <Checkout />
    </Suspense>
  );
}
