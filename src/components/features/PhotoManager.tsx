/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
"use client";

import { useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { PHOTO_ACCEPT, PHOTO_HINT, photoProblem, preparePhoto } from "@/lib/photoPrep";
import { errorMessage } from "@/lib/vrc";

interface Photo {
  id: number;
  url?: string;
  image?: string;
}

/** Upload / remove public photos (JPEG, PNG, WebP or HEIC; big ones are shrunk first). */
export function PhotoManager({
  photos,
  upload,
  remove,
  reorder,
  onChange,
}: {
  photos: Photo[];
  upload: (file: File) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
  /** Saves a new order (all photo ids). The first photo is the cover. */
  reorder?: (order: number[]) => Promise<unknown>;
  onChange: () => void;
}): JSX.Element {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: FileList | null): Promise<void> {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        const problem = photoProblem(file);
        if (problem) throw new Error(problem);
        await upload(await preparePhoto(file));
      }
      onChange();
    } catch (err) {
      setError(errorMessage(err, "Upload failed."));
    } finally {
      setBusy(false);
    }
  }

  async function move(from: number, to: number): Promise<void> {
    if (!reorder || to < 0 || to >= photos.length) return;
    const order = photos.map((p) => p.id);
    order.splice(to, 0, order.splice(from, 1)[0]);
    setBusy(true);
    setError(null);
    try {
      await reorder(order);
      onChange();
    } catch (err) {
      setError(errorMessage(err, "Could not change the order."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-fl-s">
      {reorder && photos.length > 1 ? (
        <p className="text-textMuted text-sm">
          The first photo is the cover, the one renters and buyers see in search. Use the arrows to
          change the order.
        </p>
      ) : null}
      <div
        data-testid="photo-grid"
        className="gap-fl-xs grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(10*var(--u))),1fr))]"
      >
        {photos.map((p, i) => (
          <figure key={p.id} className="relative" data-testid="photo-item">
            <img
              src={p.url ?? p.image}
              alt={`Photo ${i + 1}`}
              className="border-border aspect-[4/3] w-full rounded-md border object-cover"
            />
            <Button
              size="sm"
              variant="secondary"
              className="absolute top-1.5 right-1.5 !min-h-9 !px-2.5"
              aria-label={`Remove photo ${i + 1}`}
              onClick={async () => {
                await remove(p.id);
                onChange();
              }}
            >
              ✕
            </Button>
            {reorder && photos.length > 1 ? (
              <figcaption className="mt-1 flex items-center justify-between gap-1 text-sm">
                <span className={i === 0 ? "font-semibold" : "text-textMuted"}>
                  {i === 0 ? "Cover" : `Photo ${i + 1}`}
                </span>
                <span className="flex gap-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="!min-h-9 !px-2.5"
                    disabled={busy || i === 0}
                    aria-label={`Move photo ${i + 1} earlier`}
                    onClick={() => move(i, i - 1)}
                  >
                    ←
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="!min-h-9 !px-2.5"
                    disabled={busy || i === photos.length - 1}
                    aria-label={`Move photo ${i + 1} later`}
                    onClick={() => move(i, i + 1)}
                  >
                    →
                  </Button>
                </span>
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>
      <label className="border-border hover:bg-muted focus-within:ring-primary/30 text-textMuted hover:text-text p-fl-m flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-center focus-within:ring-4">
        <input
          type="file"
          className="sr-only"
          accept={PHOTO_ACCEPT}
          multiple
          onChange={(e) => onFiles(e.target.files)}
        />
        <span className="text-text font-semibold">{busy ? "Uploading…" : "Add photos"}</span>
        <span className="text-sm">{PHOTO_HINT} Start with the best side of the car.</span>
      </label>
      <FormError message={error} />
    </div>
  );
}
