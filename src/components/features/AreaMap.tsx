"use client";

import dynamic from "next/dynamic";

import { Loading } from "@/components/common/States";
import { MAPBOX_TOKEN } from "@/lib/env";

import type { MapArea } from "@/lib/map";

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => <Loading label="Loading map…" />,
});

/** Area map for a car page; renders nothing without a map key or coordinates. */
export function AreaMap({
  areas,
  height,
}: {
  areas: MapArea[];
  height?: number;
}): JSX.Element | null {
  if (!MAPBOX_TOKEN || areas.length === 0) return null;
  return <MapCanvas areas={areas} height={height} />;
}
