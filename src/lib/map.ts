export interface MapArea {
  id: number;
  lat: number;
  lng: number;
  label: string;
  href?: string;
}

/** Safe to call from server components (this file is not a client module). */
export function toArea(
  id: number,
  lat: number | string | null | undefined,
  lng: number | string | null | undefined,
  label: string,
  href?: string,
): MapArea | null {
  if (lat === null || lat === undefined || lng === null || lng === undefined) return null;
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  return { id, lat: la, lng: ln, label, href };
}
