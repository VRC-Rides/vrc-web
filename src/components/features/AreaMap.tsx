"use client";

import dynamic from "next/dynamic";

import { Loading } from "@/components/common/States";
import { MAPBOX_TOKEN } from "@/lib/env";

import type { MapArea } from "./MapCanvas";

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => <Loading label="Loading map…" />,
});

export function toArea(
  id: number,
  lat: number | string | null | undefined,
  lng: number | string | null | undefined,
  label: string,
  href?: string,
): MapArea | null {
  if (lat === null || lat === undefined || lng === null || lng === undefined) return null;
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  return { id, lat: la, lng: ln, label, href };
}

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
