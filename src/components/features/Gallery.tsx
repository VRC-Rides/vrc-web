"use client";

/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import { useCallback, useEffect, useRef, useState } from "react";

import { CarPhoto, imageSrc } from "@/components/features/Cards";
import { cn } from "@/lib/utils";
import type { VehicleImage } from "@/lib/vrc";

type Img = VehicleImage | { id: number; url: string };

/**
 * Listing photos. Desktop: one large photo with up to four beside it. Phone: swipe, with a counter.
 * Any photo opens a full-screen viewer (arrow keys, Escape, swipe).
 */
export function Gallery({ images, title }: { images: Img[]; title: string }): JSX.Element {
  const srcs = images.map(imageSrc).filter(Boolean);
  const [open, setOpen] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  // Shape of the first photo, kept between 1.25:1 and 2.2:1 so the whole car shows without bars.
  const [ratio, setRatio] = useState(1.5);
  const measure = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth && img.naturalHeight) {
      setRatio(Math.min(2.2, Math.max(1.25, img.naturalWidth / img.naturalHeight)));
    }
  }, []);

  const onScroll = useCallback(() => {
    const el = rail.current;
    if (el) setSlide(Math.round(el.scrollLeft / el.clientWidth));
  }, []);

  if (!srcs.length) {
    return <CarPhoto src={null} alt={title} sizes="aspect-[16/9]" />;
  }

  const side = srcs.slice(1, 5);
  return (
    <>
      {/* Phone and small tablets: swipe */}
      <div className="-mx-gutter relative md:hidden">
        <div
          ref={rail}
          onScroll={onScroll}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
          aria-label={`${title} photos`}
        >
          {srcs.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setOpen(i)}
              className="w-full shrink-0 snap-center"
              style={{ aspectRatio: ratio }}
              aria-label={`Open photo ${i + 1} of ${srcs.length}`}
            >
              <img
                src={src}
                alt={`${title}, photo ${i + 1}`}
                loading={i === 0 ? "eager" : "lazy"}
                onLoad={i === 0 ? (e) => measure(e.currentTarget) : undefined}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
        {srcs.length > 1 ? (
          <span className="bg-ink/70 absolute right-4 bottom-3 rounded-full px-2.5 py-1 text-xs font-semibold text-white">
            {slide + 1} / {srcs.length}
          </span>
        ) : null}
      </div>

      {/* Desktop: the main photo keeps its own shape (within 1.25:1 to 2.2:1), so the whole car shows;
          up to four more photos fill the column beside it at the same height. */}
      <div
        className="hidden gap-2 overflow-hidden rounded-2xl md:grid"
        style={{
          gridTemplateColumns: side.length ? "minmax(0,3fr) minmax(0,2fr)" : "minmax(0,1fr)",
        }}
      >
        <button
          type="button"
          onClick={() => setOpen(0)}
          className={cn("group relative w-full overflow-hidden", !side.length && "mx-auto")}
          style={{
            aspectRatio: ratio,
            maxWidth: side.length ? undefined : `min(100%, calc(75svh * ${ratio}))`,
          }}
          aria-label={`Open photo 1 of ${srcs.length}`}
        >
          <img
            ref={measure}
            onLoad={(e) => measure(e.currentTarget)}
            src={srcs[0]}
            alt={`${title}, photo 1`}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          />
        </button>
        {side.length ? (
          <div className="grid min-h-0 grid-cols-2 grid-rows-2 gap-2">
            {side.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setOpen(i + 1)}
                className={cn(
                  "group relative min-h-0 overflow-hidden",
                  side.length === 1 && "col-span-2 row-span-2",
                  side.length === 2 && "col-span-2",
                  side.length === 3 && i === 2 && "col-span-2",
                )}
                aria-label={`Open photo ${i + 2} of ${srcs.length}`}
              >
                <img
                  src={src}
                  alt={`${title}, photo ${i + 2}`}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                {i === side.length - 1 ? (
                  <span className="bg-surface/95 text-text absolute right-3 bottom-3 rounded-lg px-3 py-1.5 text-xs font-semibold shadow">
                    View all {srcs.length} photos
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {open !== null ? (
        <Lightbox srcs={srcs} start={open} title={title} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}

function Lightbox({
  srcs,
  start,
  title,
  onClose,
}: {
  srcs: string[];
  start: number;
  title: string;
  onClose: () => void;
}): JSX.Element {
  const [i, setI] = useState(start);
  const touchX = useRef<number | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const go = useCallback((d: number) => setI((v) => (v + d + srcs.length) % srcs.length), [srcs]);

  useEffect(() => {
    closeBtn.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photos`}
      className="bg-ink/95 fixed inset-0 z-50 flex flex-col"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white/85 sm:px-6">
        <span>
          {i + 1} / {srcs.length}
        </span>
        <button
          ref={closeBtn}
          type="button"
          onClick={onClose}
          className="rounded-lg px-3 py-2 font-semibold text-white hover:bg-white/10"
        >
          Close
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-2 pb-6 sm:px-16">
        <img
          src={srcs[i]}
          alt={`${title}, photo ${i + 1}`}
          className="max-h-full max-w-full rounded-md object-contain"
        />
        {srcs.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-3 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:flex"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-3 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:flex"
            >
              ›
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
