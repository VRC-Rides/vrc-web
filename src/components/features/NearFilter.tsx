"use client";

import { useRef, useState } from "react";

const field =
  "border-border bg-surface w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/50";

const RADII = [10, 25, 50, 100, 250, 500];

/** "Near" city or your location, plus a radius. Adds near, lat, lng and radius_km to the filter form. */
export function NearFilter({
  near,
  lat,
  lng,
  radius,
}: {
  near?: string;
  lat?: string;
  lng?: string;
  radius?: string;
}): JSX.Element {
  const [coords, setCoords] = useState<{ lat: string; lng: string } | null>(
    lat && lng ? { lat, lng } : null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const anchor = useRef<HTMLDivElement>(null);

  function useMyLocation(): void {
    if (!("geolocation" in navigator)) {
      setMessage("Your browser cannot share its location. Type a city instead.");
      return;
    }
    setMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude.toFixed(4), lng: pos.coords.longitude.toFixed(4) });
        setMessage("Using your location. Press Apply to search.");
      },
      () => setMessage("We could not get your location. Type a city instead."),
      { timeout: 10_000 },
    );
  }

  return (
    <div ref={anchor} className="space-y-fl-s">
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Near (city)</span>
        <input
          className={field}
          name="near"
          placeholder="Boise, Toronto…"
          defaultValue={near}
          onChange={() => setCoords(null)}
        />
      </label>
      {coords ? (
        <>
          <input type="hidden" name="lat" value={coords.lat} />
          <input type="hidden" name="lng" value={coords.lng} />
        </>
      ) : null}
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Distance</span>
        <select className={field} name="radius_km" defaultValue={radius ?? "50"}>
          {RADII.map((r) => (
            <option key={r} value={r}>
              Within {r} km
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={useMyLocation}
        className="border-border hover:bg-muted focus-visible:ring-primary/50 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
      >
        Use my location
      </button>
      {message ? (
        <p role="status" className="text-textMuted text-sm">
          {message}
        </p>
      ) : null}
    </div>
  );
}
