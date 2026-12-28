import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/common/States";
import { BookingCheckout } from "@/components/features/BookingCheckout";
import { FitScreen } from "@/components/layout/FitScreen";

export const metadata: Metadata = { title: "Book", robots: { index: false } };

export default function CheckoutPage(): JSX.Element {
  return (
    <Suspense
      fallback={
        <FitScreen>
          <Loading />
        </FitScreen>
      }
    >
      <BookingCheckout />
    </Suspense>
  );
}
