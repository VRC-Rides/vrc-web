"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { placeParams, usePlace } from "@/lib/place";
import { hrefWith, type Params } from "@/lib/search";

const PLACE_KEYS = ["lat", "lng", "from_near"] as const;

/**
 * Nothing on screen. The place is chosen in the "Where" box of the search ("Use my location" is a choice in
 * it). When this browser remembers one, the first results page opens with it, so distances show on the cars
 * and "Nearest" works, unless the search already names a place.
 */
export function PlaceBar({ base, params }: { base: string; params: Params }): null {
  const router = useRouter();
  const { place, ready } = usePlace();
  const applied = useRef(false);
  const inUrl = PLACE_KEYS.some((k) => params[k]) || !!params.where;

  useEffect(() => {
    if (!ready || applied.current) return;
    applied.current = true;
    if (place && !inUrl) {
      const sort = params.sort ?? "";
      router.replace(
        hrefWith(
          base,
          { ...params, shown: undefined },
          { ...placeParams(place), sort: sort || "nearest" },
        ),
        { scroll: false },
      );
    }
  }, [ready, place, inUrl, base, params, router]);

  return null;
}
