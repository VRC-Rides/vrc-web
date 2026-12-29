"use client";

import { hasTripToken } from "@/lib/api";
import { openPrivateFile, privateFileUrl } from "@/lib/vrc";

/** A private photo opens with the session, or with the trip link for a guest, so it is never a plain address. */
export function PrivatePhotoLink({ path, label }: { path: string; label: string }): JSX.Element {
  if (hasTripToken())
    return (
      <button type="button" className="link" onClick={() => void openPrivateFile(path)}>
        {label}
      </button>
    );
  return (
    <a className="link" href={privateFileUrl(path)} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

const KIND_LABEL: Record<string, string> = { car: "Car", odometer: "Mileage" };

/** The photos of one check, each named by what it shows ("Car 1", "Mileage 1"). */
export function CheckPhotos({
  photos,
}: {
  photos: { id: number; kind: string }[];
}): JSX.Element | null {
  if (!photos.length) return null;
  const seen: Record<string, number> = {};
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {photos.map((p) => {
        seen[p.kind] = (seen[p.kind] ?? 0) + 1;
        return (
          <PrivatePhotoLink
            key={p.id}
            path={`/api/trip-photos/check/${p.id}/`}
            label={`${KIND_LABEL[p.kind] ?? "Photo"} ${seen[p.kind]}`}
          />
        );
      })}
    </p>
  );
}

/** The photos of a damage claim, labeled by who added them. */
export function ClaimPhotos({
  photos,
}: {
  photos: { id: number; by: string }[];
}): JSX.Element | null {
  if (!photos.length) return null;
  const seen: Record<string, number> = {};
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {photos.map((p) => {
        seen[p.by] = (seen[p.by] ?? 0) + 1;
        return (
          <PrivatePhotoLink
            key={p.id}
            path={`/api/trip-photos/claim/${p.id}/`}
            label={`${p.by === "owner" ? "Owner" : "Renter"} photo ${seen[p.by]}`}
          />
        );
      })}
    </p>
  );
}
