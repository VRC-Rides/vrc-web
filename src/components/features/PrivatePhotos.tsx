"use client";

import { hasTripToken } from "@/lib/api";
import { PhotoGallery, type PrivatePhoto } from "@/components/features/PhotoViewer";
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

/** The photos of one check, each named by what it shows ("Car 1", "Mileage 1"), as given prefix. */
export function checkPhotoList(
  photos: { id: number; kind: string }[],
  prefix = "",
): PrivatePhoto[] {
  const seen: Record<string, number> = {};
  return photos.map((p) => {
    seen[p.kind] = (seen[p.kind] ?? 0) + 1;
    return {
      key: `check-${p.id}`,
      path: `/api/trip-photos/check/${p.id}/`,
      label: `${prefix}${KIND_LABEL[p.kind] ?? "Photo"} ${seen[p.kind]}`,
    };
  });
}

/** Previews of the photos of one check; they open in a viewer on the same page. */
export function CheckPhotos({
  photos,
}: {
  photos: { id: number; kind: string }[];
}): JSX.Element | null {
  return <PhotoGallery photos={checkPhotoList(photos)} testId="check-photos" />;
}

/** The photos of a damage claim, labeled by who added them. */
export function claimPhotoList(photos: { id: number; by: string }[]): PrivatePhoto[] {
  const seen: Record<string, number> = {};
  return photos.map((p) => {
    seen[p.by] = (seen[p.by] ?? 0) + 1;
    return {
      key: `claim-${p.id}`,
      path: `/api/trip-photos/claim/${p.id}/`,
      label: `${p.by === "owner" ? "Owner" : "Renter"} photo ${seen[p.by]}`,
    };
  });
}

export function ClaimPhotos({
  photos,
}: {
  photos: { id: number; by: string }[];
}): JSX.Element | null {
  return <PhotoGallery photos={claimPhotoList(photos)} testId="claim-photos" />;
}
