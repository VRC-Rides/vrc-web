"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { apiGetBlob } from "@/lib/api";

/** One private photo: where it is on the API and how it is named. */
export interface PrivatePhoto {
  /** Unique among the photos shown together. */
  key: string;
  /** API path such as /api/trip-photos/check/12/. Read with the session or the trip link. */
  path: string;
  label: string;
}

const ZOOMS = [1, 1.5, 2, 3, 4];
const button =
  "border-white/40 text-white hover:bg-white/15 focus-visible:outline-3 focus-visible:outline-white min-h-10 min-w-10 rounded-md border px-3 text-sm outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40";

/**
 * The picture itself, read with the session cookie or the trip link and kept only in this page's memory
 * (a blob address that ends with the page). It is never a public address and is not cached anywhere shared.
 */
function usePrivateImage(path: string): { src: string | null; failed: boolean } {
  const [state, setState] = useState<{ path: string; src: string | null; failed: boolean }>({
    path,
    src: null,
    failed: false,
  });
  useEffect(() => {
    if (!path) return;
    let alive = true;
    let url: string | null = null;
    apiGetBlob(path)
      .then(({ blob }) => {
        url = URL.createObjectURL(blob);
        if (alive) setState({ path, src: url, failed: false });
        else URL.revokeObjectURL(url);
      })
      .catch(() => {
        if (alive) setState({ path, src: null, failed: true });
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  // A new path never shows the picture of the old one.
  return state.path === path ? state : { src: null, failed: false };
}

/** A small preview that opens the viewer. */
export function PhotoThumb({
  photo,
  onOpen,
}: {
  photo: PrivatePhoto;
  onOpen: () => void;
}): JSX.Element {
  const { src, failed } = usePrivateImage(photo.path);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${photo.label}`}
      title={photo.label}
      className="border-border bg-muted focus-visible:outline-accent relative block aspect-[4/3] w-full overflow-hidden rounded-md border outline-offset-2 hover:opacity-90 focus-visible:outline-3"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={photo.label} className="size-full object-cover" />
      ) : (
        <span className="text-textMuted absolute inset-0 flex items-center justify-center p-1 text-center text-xs">
          {failed ? "Cannot load" : "Loading"}
        </span>
      )}
    </button>
  );
}

/** A row of previews. Pass `onOpen(index)` to open the viewer at that photo. */
export function PhotoThumbs({
  photos,
  onOpen,
  testId,
}: {
  photos: PrivatePhoto[];
  onOpen: (key: string) => void;
  testId?: string;
}): JSX.Element {
  return (
    <ul
      data-testid={testId}
      className="gap-fl-xs grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(7*var(--u))),1fr))]"
    >
      {photos.map((p) => (
        <li key={p.key} className="min-w-0">
          <PhotoThumb photo={p} onOpen={() => onOpen(p.key)} />
          <span className="text-textMuted mt-1 block text-xs break-words">{p.label}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The viewer: one photo on the same page, with next, previous, zoom (buttons, double click or tap, two
 * fingers) and close (button, Escape). `photos` is everything it can step through.
 */
export function PhotoViewer({
  photos,
  openKey,
  onClose,
}: {
  photos: PrivatePhoto[];
  openKey: string | null;
  onClose: () => void;
}): JSX.Element | null {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const open = openKey !== null;
  const count = photos.length;
  const step = useCallback(
    (by: number) => {
      setIndex((i) => Math.min(count - 1, Math.max(0, i + by)));
      setZoom(1);
    },
    [count],
  );
  const zoomBy = useCallback((by: number) => {
    setZoom((z) => {
      const at = ZOOMS.indexOf(z);
      return ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (at < 0 ? 0 : at) + by))];
    });
  }, []);

  // Opening at a chosen photo.
  useEffect(() => {
    if (openKey === null) return;
    const at = photos.findIndex((p) => p.key === openKey);
    setIndex(at < 0 ? 0 : at);
    setZoom(1);
    // Only when it opens or another photo is chosen; stepping changes the index itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>("[data-first]")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
      } else if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "+" || event.key === "=") zoomBy(1);
      else if (event.key === "-") zoomBy(-1);
      else if (event.key === "Tab" && panel) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>("button:not([disabled])"));
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = scroll;
      previous?.focus?.();
    };
  }, [open, step, zoomBy]);

  const photo = open ? photos[Math.min(index, count - 1)] : undefined;
  const { src, failed } = usePrivateImage(photo?.path ?? "");
  if (!open || !photo) return null;

  const distance = (): number => {
    const [a, b] = Array.from(pointers.current.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="photo-viewer"
      className="fixed inset-0 z-50 flex flex-col bg-black/95"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3">
        <p id={titleId} className="min-w-0 text-sm break-words text-white" aria-live="polite">
          {photo.label}
          <span className="text-white/70">
            {" "}
            ({index + 1} of {count})
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={button}
            onClick={() => step(-1)}
            disabled={index === 0}
            aria-label="Previous photo"
          >
            Previous
          </button>
          <button
            type="button"
            className={button}
            onClick={() => step(1)}
            disabled={index >= count - 1}
            aria-label="Next photo"
          >
            Next
          </button>
          <button
            type="button"
            className={button}
            onClick={() => zoomBy(-1)}
            disabled={zoom === ZOOMS[0]}
            aria-label="Zoom out"
          >
            Zoom out
          </button>
          <button
            type="button"
            className={button}
            onClick={() => zoomBy(1)}
            disabled={zoom === ZOOMS[ZOOMS.length - 1]}
            aria-label="Zoom in"
          >
            Zoom in
          </button>
          <button type="button" data-first className={button} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      <div
        className="flex min-h-0 flex-1 overflow-auto"
        style={{ touchAction: zoom > 1 ? "pan-x pan-y" : "pan-y" }}
        onPointerDown={(e) => {
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size === 2) pinch.current = { distance: distance(), zoom };
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId)) return;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size === 2 && pinch.current && pinch.current.distance > 0) {
            const wanted = pinch.current.zoom * (distance() / pinch.current.distance);
            setZoom(Math.min(4, Math.max(1, wanted)));
          }
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          pinch.current = null;
        }}
        onPointerCancel={(e) => {
          pointers.current.delete(e.pointerId);
          pinch.current = null;
        }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={photo.label}
            draggable={false}
            onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
            className="m-auto select-none"
            style={
              zoom === 1
                ? { maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }
                : { width: `${zoom * 100}%`, maxWidth: "none", height: "auto", flex: "none" }
            }
          />
        ) : (
          <p className="m-auto p-4 text-white/80">
            {failed ? "This photo cannot be loaded." : "Loading"}
          </p>
        )}
      </div>
    </div>
  );
}

/** Previews with their own viewer: for one set of photos. */
export function PhotoGallery({
  photos,
  testId,
}: {
  photos: PrivatePhoto[];
  testId?: string;
}): JSX.Element | null {
  const [open, setOpen] = useState<string | null>(null);
  if (!photos.length) return null;
  return (
    <>
      <PhotoThumbs photos={photos} onOpen={setOpen} testId={testId} />
      <PhotoViewer photos={photos} openKey={open} onClose={() => setOpen(null)} />
    </>
  );
}
