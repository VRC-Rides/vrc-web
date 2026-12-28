"use client";

import dynamic from "next/dynamic";

import { Loading } from "@/components/common/States";

import type { MapArea } from "@/lib/map";

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => <Loading label="Loading map…" />,
});

/** Area map for a car page; renders nothing without coordinates. */
export function AreaMap({
  areas,
  height,
}: {
  areas: MapArea[];
  height?: number | string;
}): JSX.Element | null {
  if (areas.length === 0) return null;
  return <MapCanvas areas={areas} height={height} />;
}
