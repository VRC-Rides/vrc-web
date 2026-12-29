"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Where the visitor is looking for cars. Kept in this browser only (localStorage), and only as much as the
 * search needs: a position rounded to 2 decimals (about 1 km), or the place as typed. Never an address.
 */
const KEY = "vrc.place";
const EVENT = "vrc:place";

export interface Place {
  lat?: number;
  lng?: number;
  /** An address, ZIP or postal code the person typed. */
  near?: string;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

export function readPlace(): Place | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Place;
    if (typeof p.lat === "number" && typeof p.lng === "number")
      return { lat: round2(p.lat), lng: round2(p.lng) };
    if (typeof p.near === "string" && p.near.trim()) return { near: p.near.trim().slice(0, 80) };
  } catch {
    /* storage off or damaged: no remembered place */
  }
  return null;
}

export function savePlace(p: Place | null): void {
  try {
    if (!p) window.localStorage.removeItem(KEY);
    else if (typeof p.lat === "number" && typeof p.lng === "number")
      window.localStorage.setItem(KEY, JSON.stringify({ lat: round2(p.lat), lng: round2(p.lng) }));
    else if (p.near?.trim())
      window.localStorage.setItem(KEY, JSON.stringify({ near: p.near.trim().slice(0, 80) }));
  } catch {
    /* the choice just is not remembered */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** The request parameters for a place: lat and lng, or from_near (distances only, no filtering). */
export function placeParams(p: Place | null): Record<string, string> {
  if (!p) return {};
  if (typeof p.lat === "number" && typeof p.lng === "number")
    return { lat: p.lat.toFixed(2), lng: p.lng.toFixed(2) };
  return p.near ? { from_near: p.near } : {};
}

/**
 * A distance line from the API, only when it is true for this visitor: "from you" needs a place the visitor
 * gave; "from this car" (one car compared with another) never does.
 */
export function showDistance(text: string | null | undefined, place: Place | null): string | null {
  if (!text) return null;
  if (!place && /\bfrom you\b/i.test(text)) return null;
  return text;
}

/** Straight-line kilometres between two points. */
export function kmBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const r = (d: number): number => (d * Math.PI) / 180;
  const h =
    Math.sin(r(b.lat - a.lat) / 2) ** 2 +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** The remembered place, kept in step across the page. `null` until it has been read. */
export function usePlace(): {
  place: Place | null;
  ready: boolean;
  set: (p: Place | null) => void;
} {
  const [place, setPlace] = useState<Place | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const read = (): void => {
      setPlace(readPlace());
      setReady(true);
    };
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  const set = useCallback((p: Place | null) => savePlace(p), []);
  return { place, ready, set };
}

/** Ask the browser where it is (the person is asked first). Rounded to 2 decimals. */
export function locate(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: round2(pos.coords.latitude), lng: round2(pos.coords.longitude) }),
      (err) => reject(new Error(err.code === 1 ? "denied" : "failed")),
      { timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  });
}
