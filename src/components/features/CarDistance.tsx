"use client";

import { useEffect, useState } from "react";

import { apiGet } from "@/lib/api";
import { distanceFromYou } from "@/lib/format";
import { placeParams, usePlace } from "@/lib/place";
import type { Vehicle } from "@/lib/vrc";

/** "12 miles from you", when this browser remembers where the visitor is. Nothing otherwise. */
export function CarDistance({ carId }: { carId: number }): JSX.Element | null {
  const { place, ready } = usePlace();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!ready || !place) return;
    let stale = false;
    const q = new URLSearchParams(placeParams(place)).toString();
    apiGet<Vehicle>(`/api/vehicles/${carId}/?${q}`)
      .then((r) => !stale && setText(distanceFromYou(r.data)))
      .catch(() => !stale && setText(null));
    return () => {
      stale = true;
    };
  }, [carId, place, ready]);
  if (!place || !text) return null;
  return (
    <p className="text-textMuted" data-testid="car-distance">
      {text}
    </p>
  );
}
