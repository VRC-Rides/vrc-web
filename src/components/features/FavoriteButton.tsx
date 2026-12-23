"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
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

  if (!user) return null;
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
    <Button variant="secondary" size="sm" onClick={toggle} aria-pressed={!!fav}>
      {fav ? "♥ Saved" : "♡ Save"}
    </Button>
  );
}
