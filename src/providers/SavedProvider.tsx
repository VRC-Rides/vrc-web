"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { rows, saved, type Favorite } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

type Kind = "vehicle" | "listing";

interface SavedState {
  isSaved: (kind: Kind, id: number) => boolean;
  /** Saves or unsaves; on failure the heart goes back and the error is thrown for the caller. */
  toggle: (kind: Kind, id: number) => Promise<void>;
}

const SavedContext = createContext<SavedState | null>(null);

/** The signed-in person's saved cars, loaded once and shared by every heart on the page. */
export function SavedProvider({ children }: { children: ReactNode }): JSX.Element {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<Favorite[]>([]);

  useEffect(() => {
    if (!user) return;
    saved
      .favorites()
      .then((r) => setFavorites(rows(r.data)))
      .catch(() => undefined);
  }, [user]);

  const find = useCallback(
    (kind: Kind, id: number) =>
      (user ? favorites : []).find((f) =>
        kind === "vehicle" ? f.vehicle === id : f.sale_listing === id,
      ),
    [favorites, user],
  );

  const toggle = useCallback(
    async (kind: Kind, id: number) => {
      const existing = find(kind, id);
      if (existing) {
        setFavorites((all) => all.filter((f) => f.id !== existing.id));
        try {
          await saved.removeFavorite(existing.id);
        } catch (err) {
          setFavorites((all) => [...all, existing]);
          throw err;
        }
      } else {
        const temp: Favorite = {
          id: -id,
          vehicle: kind === "vehicle" ? id : null,
          sale_listing: kind === "listing" ? id : null,
        };
        setFavorites((all) => [...all, temp]);
        try {
          const res = await saved.addFavorite(
            kind === "vehicle" ? { vehicle: id } : { sale_listing: id },
          );
          setFavorites((all) => all.map((f) => (f === temp ? res.data : f)));
        } catch (err) {
          setFavorites((all) => all.filter((f) => f !== temp));
          throw err;
        }
      }
    },
    [find],
  );

  const value = useMemo(
    () => ({ isSaved: (k: Kind, id: number) => !!find(k, id), toggle }),
    [find, toggle],
  );
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved(): SavedState {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used within SavedProvider");
  return ctx;
}
