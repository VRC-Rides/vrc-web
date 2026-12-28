"use client";

import "leaflet/dist/leaflet.css";

import type { LatLngBoundsExpression } from "leaflet";
import Link from "next/link";
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { useEffect } from "react";

import { MAPBOX_TOKEN } from "@/lib/env";
import type { MapArea } from "@/lib/map";

/** About 1 km: the same accuracy the API gives, so a circle is honest (never a pin at an address). */
const AREA_RADIUS_M = 1000;

function Fit({ areas }: { areas: MapArea[] }): null {
  const map = useMap();
  useEffect(() => {
    if (areas.length === 0) return;
    if (areas.length === 1) {
      map.setView([areas[0].lat, areas[0].lng], areas[0].exact ? 15 : 12);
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
  height = "clamp(15rem, 42dvh, 30rem)",
}: {
  areas: MapArea[];
  /** A CSS length; follows the window by default. */
  height?: number | string;
}): JSX.Element {
  const first = areas[0];
  return (
    <div
      role="region"
      aria-label="Map of approximate car locations"
      className="border-border overflow-hidden rounded-md border"
      style={{ height }}
    >
      <MapContainer
        center={first ? [first.lat, first.lng] : [39.5, -98.35]}
        zoom={first ? 11 : 4}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        {MAPBOX_TOKEN ? (
          <TileLayer
            url={`https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${MAPBOX_TOKEN}`}
            tileSize={512}
            zoomOffset={-1}
            maxZoom={18}
            attribution='&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
        ) : (
          // No Mapbox key (QA): the free OpenStreetMap tiles, with their credit.
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={18}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
        )}
        <Fit areas={areas} />
        {areas.map((a) => {
          const Shape = a.exact ? CircleMarker : Circle;
          const size = a.exact ? { radius: 9 } : { radius: a.radius_m || AREA_RADIUS_M };
          return (
            <Shape
              key={a.id}
              center={[a.lat, a.lng]}
              {...size}
              pathOptions={{ color: "#7d1a20", fillColor: "#7d1a20", fillOpacity: 0.22, weight: 2 }}
            >
              <Popup>
                <strong>{a.label}</strong>
                <br />
                <span>{a.exact ? "Pickup address" : "Approximate area"}</span>
                {a.href ? (
                  <>
                    <br />
                    <Link href={a.href}>View car</Link>
                  </>
                ) : null}
              </Popup>
            </Shape>
          );
        })}
      </MapContainer>
    </div>
  );
}
