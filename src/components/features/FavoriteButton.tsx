"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ROUTES } from "@/lib/constants";

import { rows, saved, type Favorite } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

export function FavoriteButton({
  vehicle,
  listing,
}: {
  vehicle?: number;
  listing?: number;
}): JSX.Element | null {
  const { user } = useAuth();
  const [fav, setFav] = useState<Favorite | null>(null);

  useEffect(() => {
    if (!user) return;
    saved
      .favorites()
      .then((r) =>
        setFav(
          rows(r.data).find((f) =>
            vehicle ? f.vehicle === vehicle : f.sale_listing === listing,
          ) ?? null,
        ),
      )
      .catch(() => undefined);
  }, [user, vehicle, listing]);

  if (!user) {
    const back = vehicle ? `/vehicles/${vehicle}` : `/buy/${listing}`;
    return (
      <Link
        href={`${ROUTES.LOGIN}?next=${encodeURIComponent(back)}`}
        className="text-textMuted hover:text-text underline underline-offset-[0.25em]"
      >
        Save
      </Link>
    );
  }
  async function toggle(): Promise<void> {
    if (fav) {
      await saved.removeFavorite(fav.id);
      setFav(null);
    } else {
      const res = await saved.addFavorite(vehicle ? { vehicle } : { sale_listing: listing });
      setFav(res.data);
    }
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={!!fav}
      className="text-textMuted hover:text-text underline underline-offset-[0.25em]"
    >
      {fav ? "Saved" : "Save"}
    </button>
  );
}
