"use client";

import "leaflet/dist/leaflet.css";

import type { LatLngBoundsExpression } from "leaflet";
import Link from "next/link";
import { Circle, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { useEffect } from "react";

import { MAPBOX_TOKEN } from "@/lib/env";

export interface MapArea {
  id: number;
  lat: number;
  lng: number;
  label: string;
  href?: string;
}

/** About 1 km: the same accuracy the API gives, so a circle is honest (never a pin at an address). */
const AREA_RADIUS_M = 1000;

function Fit({ areas }: { areas: MapArea[] }): null {
  const map = useMap();
  useEffect(() => {
    if (areas.length === 0) return;
    if (areas.length === 1) {
      map.setView([areas[0].lat, areas[0].lng], 12);
      return;
    }
    const bounds: LatLngBoundsExpression = areas.map((a) => [a.lat, a.lng] as [number, number]);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
  }, [areas, map]);
  return null;
}

/** Leaflet map with Mapbox raster tiles. Client-only; loaded with next/dynamic (ssr: false). */
export default function MapCanvas({
  areas,
  height = 420,
}: {
  areas: MapArea[];
  height?: number;
}): JSX.Element {
  const first = areas[0];
  return (
    <div
      role="region"
      aria-label="Map of approximate car locations"
      className="border-border overflow-hidden rounded-xl border"
      style={{ height }}
    >
      <MapContainer
        center={first ? [first.lat, first.lng] : [39.5, -98.35]}
        zoom={first ? 11 : 4}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url={`https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`}
          tileSize={512}
          zoomOffset={-1}
          maxZoom={18}
          attribution='&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <Fit areas={areas} />
        {areas.map((a) => (
          <Circle
            key={a.id}
            center={[a.lat, a.lng]}
            radius={AREA_RADIUS_M}
            pathOptions={{ color: "#e8532b", fillColor: "#e8532b", fillOpacity: 0.25, weight: 2 }}
          >
            <Popup>
              <strong>{a.label}</strong>
              <br />
              <span>Approximate area</span>
              {a.href ? (
                <>
                  <br />
                  <Link href={a.href}>View car</Link>
                </>
              ) : null}
            </Popup>
          </Circle>
        ))}
      </MapContainer>
    </div>
  );
}
