import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/common/States";
import { GuestTripView } from "@/components/features/GuestTrip";
import { FitScreen } from "@/components/layout/FitScreen";

// The link is private: never indexed, never sent on to another site.
export const metadata: Metadata = {
  title: "Your trip",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** The trip view frames itself: the one-screen card step before payment, the full trip page after. */
export default function TripPage(): JSX.Element {
  return (
    <Suspense
      fallback={
        <FitScreen>
          <Loading />
        </FitScreen>
      }
    >
      <GuestTripView />
    </Suspense>
  );
}
