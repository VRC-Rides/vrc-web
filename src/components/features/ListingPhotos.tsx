"use client";

/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import { useState } from "react";

import { PhotoCarousel, PhotoViewer } from "@/components/features/CarPhotos";
import type { Photo } from "@/lib/photos";
import { cn } from "@/lib/utils";

/**
 * The photos on a listing page. Computer: one large photo (the whole car, limited by the window's
 * height) with arrows and a count, and every photo as a clickable thumbnail underneath. Phone:
 * a swipeable photo with a count. Any photo opens the full-screen viewer.
 */
export function ListingPhotos({
  photos,
  title,
  price,
}: {
  photos: Photo[];
  title: string;
  price: string;
}): JSX.Element {
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const n = photos.length;

  return (
    <div>
      {/* Phone and small tablets */}
      <div className="min-[56rem]:hidden">
        <PhotoCarousel
          photos={photos}
          title={title}
          eager
          onOpen={setViewer}
          className="rounded-none"
          sizes="100vw"
        />
      </div>

      {/* Computer */}
      <div className="hidden min-[56rem]:block">
        <div className="listing-stage group/photos bg-muted relative overflow-hidden rounded-md">
          {n ? (
            <button
              type="button"
              className="block h-full w-full cursor-zoom-in"
              aria-label={`Open the photos of the ${title}`}
              onClick={() => setViewer(index)}
            >
              <img
                key={photos[index].src}
                src={photos[index].src}
                srcSet={photos[index].srcSet}
                sizes="(min-width: 56rem) 56vw, 100vw"
                alt={`${title}, photo ${index + 1} of ${n}`}
                className="h-full w-full object-cover"
              />
            </button>
          ) : (
            <div className="text-textMuted flex h-full items-center justify-center">
              Photos coming soon
            </div>
          )}
          {n > 1 ? (
            <>
              <StageArrow dir="prev" onClick={() => setIndex((i) => (i - 1 + n) % n)} />
              <StageArrow dir="next" onClick={() => setIndex((i) => (i + 1) % n)} />
              <span className="tabular text-text pointer-events-none absolute bottom-[0.7em] left-[0.7em] rounded-md bg-white/95 px-[0.55em] py-[0.15em] text-sm font-semibold">
                {index + 1} / {n}
              </span>
            </>
          ) : null}
        </div>
        {n > 1 ? (
          <div className="mt-[0.5em] flex gap-[0.5em]" role="group" aria-label="All photos">
            {photos.map((photo, i) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "listing-thumb bg-muted min-w-0 flex-1 overflow-hidden rounded-[0.3em] border-2",
                  i === index ? "border-text" : "border-transparent opacity-80 hover:opacity-100",
                )}
              >
                <img
                  src={photo.thumb}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {viewer !== null ? (
        <PhotoViewer
          photos={photos}
          start={viewer}
          title={title}
          price={price}
          onClose={() => setViewer(null)}
        />
      ) : null}
    </div>
  );
}

function StageArrow({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }): JSX.Element {
  return (
    <button
      type="button"
      aria-label={dir === "prev" ? "Previous photo" : "Next photo"}
      onClick={onClick}
      className={cn(
        "text-text absolute top-1/2 flex h-[2.6em] w-[2.6em] -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-sm hover:bg-white",
        dir === "prev" ? "left-[0.7em]" : "right-[0.7em]",
      )}
    >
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
    </button>
  );
}
