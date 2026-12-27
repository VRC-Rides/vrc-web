"use client";

/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { CARD_SIZES, type Photo } from "@/lib/photos";
import { cn } from "@/lib/utils";

/** Remembers which photos were already asked for, so the next one is fetched once, just before it is needed. */
function prefetch(src: string | undefined): void {
  if (!src || typeof window === "undefined") return;
  const img = new window.Image();
  img.src = src;
}

function Chevron({ dir }: { dir: "prev" | "next" }): JSX.Element {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-[1.1em] w-[1.1em]"
      fill="none"
      stroke="currentColor"
      aria-hidden
    >
      <path
        d={dir === "prev" ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Left/right swipe on touch screens; returns handlers and whether the last touch was a swipe. */
function useSwipe(onPrev: () => void, onNext: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    /** True once after a swipe, so the tap that ended it does not also count as a click. */
    takeSwipe: (): boolean => {
      const was = swiped.current;
      swiped.current = false;
      return was;
    },
    handlers: {
      onTouchStart: (e: React.TouchEvent) => {
        swiped.current = false;
        start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      },
      onTouchEnd: (e: React.TouchEvent) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x;
        const dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          swiped.current = true;
          if (dx < 0) onNext();
          else onPrev();
        }
      },
    },
  };
}

const arrowClass =
  "absolute top-1/2 z-10 flex h-[2.4em] w-[2.4em] -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-text shadow-sm transition-opacity hover:bg-white focus-visible:opacity-100";

/**
 * A car's photos on a card: one photo at a time with previous/next arrows (always shown on touch
 * screens, on hover or focus with a mouse), swipe, and a "2 / 4" count. The photo fills the frame, cropped a little at the
 * top and bottom, and the full-screen viewer shows all of it. Only the photo on screen is loaded; the next one is fetched when
 * the pointer or focus comes near the arrows. Clicking the photo opens the viewer.
 */
export function PhotoCarousel({
  photos,
  title,
  eager = false,
  onOpen,
  overlay,
  className,
  sizes = CARD_SIZES,
}: {
  photos: Photo[];
  title: string;
  eager?: boolean;
  onOpen: (index: number) => void;
  /** Shown in the top right corner, e.g. the save heart. */
  overlay?: ReactNode;
  className?: string;
  /** The width the photo takes on screen, for the browser's choice of copy. */
  sizes?: string;
}): JSX.Element {
  const [index, setIndex] = useState(0);
  const n = photos.length;
  const go = useCallback(
    (step: number) =>
      setIndex((i) => {
        const next = (i + step + n) % n;
        prefetch(photos[(next + step + n) % n]?.src);
        return next;
      }),
    [n, photos],
  );
  const { takeSwipe, handlers } = useSwipe(
    () => go(-1),
    () => go(1),
  );
  const warm = (): void => {
    prefetch(photos[(index + 1) % n]?.src);
    prefetch(photos[(index - 1 + n) % n]?.src);
  };

  return (
    <div
      className={cn(
        "group/photos bg-muted relative aspect-[3/2] overflow-hidden rounded-md",
        className,
      )}
      onPointerEnter={n > 1 ? warm : undefined}
      onFocus={n > 1 ? warm : undefined}
      data-testid="card-photos"
    >
      {n ? (
        <button
          type="button"
          className="block h-full w-full cursor-zoom-in"
          aria-label={`Open the photos of the ${title}`}
          onClick={() => {
            if (!takeSwipe()) onOpen(index);
          }}
          {...handlers}
        >
          <img
            key={photos[index].src}
            src={photos[index].src}
            srcSet={photos[index].srcSet}
            sizes={photos[index].srcSet ? sizes : undefined}
            alt={`${title}, photo ${index + 1} of ${n}`}
            loading={eager && index === 0 ? "eager" : "lazy"}
            draggable={false}
            className="h-full w-full object-cover"
          />
        </button>
      ) : (
        <div className="text-textMuted flex h-full w-full items-center justify-center p-6 text-center">
          Photos coming soon
        </div>
      )}
      {n > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => go(-1)}
            className={cn(
              arrowClass,
              "left-[0.6em] opacity-0 group-hover/photos:opacity-100 [@media(hover:none)]:opacity-100",
            )}
          >
            <Chevron dir="prev" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => go(1)}
            className={cn(
              arrowClass,
              "right-[0.6em] opacity-0 group-hover/photos:opacity-100 [@media(hover:none)]:opacity-100",
            )}
          >
            <Chevron dir="next" />
          </button>
          <span
            aria-live="polite"
            className="tabular text-text pointer-events-none absolute bottom-[0.6em] left-[0.6em] rounded-md bg-white/95 px-[0.55em] py-[0.15em] text-sm font-semibold"
          >
            {index + 1} / {n}
          </span>
        </>
      ) : null}
      {overlay ? <div className="absolute top-[0.6em] right-[0.6em] z-10">{overlay}</div> : null}
    </div>
  );
}

/**
 * Full-screen photos over the page: arrows, thumbnails, keyboard (left/right, Escape) and swipe,
 * with the car's name, price and a link to the car. Closing puts focus back where it was, and the
 * page behind never moves, so the list is exactly where it was.
 */
export function PhotoViewer({
  photos,
  start,
  title,
  price,
  href,
  onClose,
}: {
  photos: Photo[];
  start: number;
  title: string;
  price?: string;
  /** "View car" goes here; leave out on the car's own page. */
  href?: string;
  onClose: () => void;
}): JSX.Element | null {
  const [index, setIndex] = useState(start);
  const n = photos.length;
  const go = useCallback((step: number) => setIndex((i) => (i + step + n) % n), [n]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const { handlers } = useSwipe(
    () => go(-1),
    () => go(1),
  );

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const before = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prevOverflow;
      before?.focus({ preventScroll: true });
    };
  }, [go, onClose]);

  useEffect(() => {
    thumbs.current
      ?.querySelector<HTMLElement>(`[data-index="${index}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [index]);

  // Opened by a click, so the page is already in the browser and document.body exists.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photos of the ${title}`}
      className="fixed inset-0 z-[70] flex flex-col bg-[hsl(var(--ink-deep))] text-white"
      data-testid="photo-viewer"
    >
      <div className="px-gutter flex items-center justify-between gap-4 py-[0.8em]">
        <div className="min-w-0">
          <p className="t-card line-clamp-2">{title}</p>
          {price ? <p className="text-white/75">{price}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-[0.6em]">
          {href ? (
            <Link
              href={href}
              className="bg-primary hover:bg-primaryHover inline-flex min-h-10 items-center rounded-md px-[1.1em] font-semibold"
            >
              View car
            </Link>
          ) : null}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center rounded-md border border-white/40 px-[1em] font-semibold hover:bg-white/10"
          >
            Close
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1" {...handlers}>
        <img
          key={photos[index].large}
          src={photos[index].large}
          alt={`${title}, photo ${index + 1} of ${n}`}
          className="h-full w-full object-contain select-none"
          draggable={false}
        />
        {n > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
              className={cn(arrowClass, "left-[max(0.6rem,2vw)]")}
            >
              <Chevron dir="prev" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(1)}
              className={cn(arrowClass, "right-[max(0.6rem,2vw)]")}
            >
              <Chevron dir="next" />
            </button>
          </>
        ) : null}
      </div>

      <div className="px-gutter flex items-center gap-4 py-[0.8em]">
        <span className="tabular shrink-0 text-sm text-white/80" aria-live="polite">
          {index + 1} / {n}
        </span>
        <div ref={thumbs} className="no-scrollbar flex min-w-0 gap-[0.5em] overflow-x-auto">
          {photos.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              data-index={i}
              aria-label={`Photo ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => setIndex(i)}
              className={cn(
                "h-[3.4em] w-[5.1em] shrink-0 overflow-hidden rounded-[0.3em] border-2 bg-black/30",
                i === index ? "border-white" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <img src={photo.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
