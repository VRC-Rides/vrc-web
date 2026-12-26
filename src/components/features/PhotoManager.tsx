/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
"use client";

import { useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { errorMessage } from "@/lib/vrc";

interface Photo {
  id: number;
  url?: string;
  image?: string;
}

/** Upload / remove public photos (JPG, PNG, WebP; resized by the browser is fine). */
export function PhotoManager({
  photos,
  upload,
  remove,
  onChange,
}: {
  photos: Photo[];
  upload: (file: File) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
  onChange: () => void;
}): JSX.Element {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: FileList | null): Promise<void> {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      for (const file of Array.from(files)) await upload(file);
      onChange();
    } catch (err) {
      setError(errorMessage(err, "Upload failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-fl-s">
      <div className="gap-fl-xs grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(10*var(--u))),1fr))]">
        {photos.map((p, i) => (
          <figure key={p.id} className="relative">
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
          </figure>
        ))}
      </div>
      <label className="border-border hover:bg-muted focus-within:ring-primary/30 text-textMuted hover:text-text p-fl-m flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-center focus-within:ring-4">
        <input
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => onFiles(e.target.files)}
        />
        <span className="text-text font-semibold">{busy ? "Uploading…" : "Add photos"}</span>
        <span className="text-sm">
          JPG, PNG or WebP, up to 5 MB each. Start with the best side of the car.
        </span>
      </label>
      <FormError message={error} />
    </div>
  );
}
