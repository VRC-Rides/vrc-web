"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { locate, placeParams, usePlace } from "@/lib/place";
import { hrefWith, type Params } from "@/lib/search";

const PLACE_KEYS = ["lat", "lng", "from_near"] as const;

/**
 * "Cars near you": use my location, or type an address, ZIP or postal code. The choice is remembered in
 * this browser and added to the results (distances on every card, "Nearest" sort).
 */
export function PlaceBar({ base, params }: { base: string; params: Params }): JSX.Element {
  const router = useRouter();
  const { place, ready, set } = usePlace();
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const applied = useRef(false);
  const inUrl = PLACE_KEYS.some((k) => params[k]) || !!params.where;

  function go(next: ReturnType<typeof placeParams>): void {
    const clear: Params = { lat: undefined, lng: undefined, from_near: undefined };
    router.push(hrefWith(base, { ...params, shown: undefined }, { ...clear, ...next }), {
      scroll: false,
    });
  }

  // A remembered place is used for the results the first time, unless a search already names a place.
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

  async function useMyLocation(): Promise<void> {
    setBusy(true);
    setNote(null);
    try {
      const p = await locate();
      set(p);
      go({ ...placeParams(p), sort: "nearest" });
    } catch (e) {
      setNote(
        (e as Error).message === "denied"
          ? "Your location is blocked in this browser. Type an address or ZIP instead."
          : "We could not find your location. Type an address or ZIP instead.",
      );
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent): void {
    e.preventDefault();
    const near = typed.trim();
    if (!near) return;
    set({ near });
    go({ from_near: near, sort: "nearest" });
    setTyped("");
  }

  const current = params.from_near
    ? `Distances from ${params.from_near}`
    : params.lat && params.lng
      ? "Distances from your location"
      : null;

  return (
    <div className="mt-[0.7em] flex flex-wrap items-end gap-x-4 gap-y-2" data-testid="place-bar">
      <form onSubmit={submit} className="flex min-w-0 flex-1 flex-wrap items-end gap-2">
        <label className="min-w-[min(100%,calc(14*var(--u)))] flex-1">
          <span className="text-textMuted block">Near you</span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Address, ZIP or postal code"
            autoComplete="postal-code"
            maxLength={80}
            className="border-border focus-visible:border-primary h-[calc(2.6*var(--b))] w-full rounded-md border bg-white px-3 outline-none"
          />
        </label>
        <Button type="submit" variant="secondary" size="sm">
          Show distances
        </Button>
        <Button type="button" variant="secondary" size="sm" loading={busy} onClick={useMyLocation}>
          Use my location
        </Button>
      </form>
      {current ? (
        <p className="text-textMuted" data-testid="place-current">
          {current}.{" "}
          <button
            type="button"
            className="link"
            onClick={() => {
              set(null);
              go({});
            }}
          >
            Clear
          </button>
        </p>
      ) : null}
      {note ? (
        <p role="status" className="text-danger w-full">
          {note}
        </p>
      ) : null}
    </div>
  );
}
