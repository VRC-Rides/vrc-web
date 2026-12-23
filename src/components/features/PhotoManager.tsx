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
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
              className="absolute top-1 right-1"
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
      <label className="border-border hover:bg-muted flex cursor-pointer items-center justify-center rounded-md border border-dashed p-6 text-sm">
        <input
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => onFiles(e.target.files)}
        />
        {busy ? "Uploading…" : "Add photos (JPG, PNG or WebP, up to 5 MB each)"}
      </label>
      <FormError message={error} />
    </div>
  );
}
