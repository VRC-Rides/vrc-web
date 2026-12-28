/**
 * Shared search rules for the website: what the summary endpoint returns, distance units
 * (miles for US searches, kilometers for Canadian ones), the distance line on a card, and the
 * labels of every filter.
 */

export type Mode = "rent" | "buy";
export type Unit = "mi" | "km";
export type Params = Record<string, string | undefined>;

export interface CityCount {
  city: string;
  state: string;
  country: "US" | "CA";
  count: number;
}
export interface MakeCount {
  make: string;
  count: number;
}
export interface SearchHelp<T> {
  nearest: T[];
  other_mode: { mode: Mode; count: number } | null;
  drop: { filter: string; keys: string[]; count: number }[];
}
export interface PlaceChoice {
  label: string;
  near: string;
  country: "US" | "CA";
}
/** What a typed Where was understood as: a town, a ZIP or postal area, or a whole state or province. */
export interface SearchPlace {
  city: string | null;
  state?: string | null;
  label?: string;
  kind?: "town" | "postal" | "state" | null;
  country: "US" | "CA" | null;
  unit: Unit | null;
  unknown?: boolean;
  ambiguous?: boolean;
  choices?: PlaceChoice[];
}
export interface EraFacet {
  code: string;
  label: string;
  years: string;
  year_min: number | null;
  year_max: number | null;
  count?: number;
}
export interface RangeFacet {
  label: string;
  year_min?: number;
  year_max?: number;
  price_min?: string;
  price_max?: string;
  count: number;
}
export interface ValueFacet {
  value: string;
  label: string;
  count: number;
}
export interface Facets {
  era: EraFacet[];
  year: RangeFacet[];
  price: RangeFacet[];
  transmission: ValueFacet[];
}
export interface SearchSummary<T = unknown> {
  mode: Mode;
  total: number;
  place: SearchPlace | null;
  unit: Unit | null;
  terms: string[];
  makes: MakeCount[];
  cities: CityCount[];
  make_label?: string | null;
  /** What was typed in the q field, with makes and models spelled properly. */
  q_label?: string | null;
  facets?: Facets;
  help?: SearchHelp<T>;
}

export const KM_PER_MILE = 1.609344;

/** Distance choices, shown in the search's own unit and sent to the API in km. */
export const RADIUS_CHOICES: Record<Unit, number[]> = {
  mi: [25, 50, 100, 250],
  km: [40, 80, 160, 400],
};
export const DEFAULT_RADIUS: Record<Unit, number> = { mi: 100, km: 160 };

export function toKm(value: number, unit: Unit): number {
  return unit === "mi" ? Math.round(value * KM_PER_MILE) : value;
}

export function fromKm(km: number, unit: Unit): number {
  return unit === "mi" ? km / KM_PER_MILE : km;
}

/** The radius in the search's unit, from the radius_km in the URL (or the default). */
export function radiusIn(unit: Unit, radiusKm?: string): number {
  const km = Number(radiusKm);
  if (!km) return DEFAULT_RADIUS[unit];
  const choices = RADIUS_CHOICES[unit];
  const value = fromKm(km, unit);
  return choices.reduce((best, c) => (Math.abs(c - value) < Math.abs(best - value) ? c : best));
}

export function unitWord(unit: Unit, n = 2): string {
  if (unit === "km") return "km";
  return n === 1 ? "mile" : "miles";
}

/** "In Boise" for a car in the searched city (or within 8 km), else "Vancouver, 121 mi away"; null without a place. */
export function distanceText(
  car: { city: string; distance_km?: number | null },
  place: { city: string | null } | null | undefined,
  unit: Unit | null | undefined,
): string | null {
  if (!place || typeof car.distance_km !== "number") return null;
  if (car.city.toLowerCase() === place.city?.toLowerCase() || car.distance_km < 8) {
    return `In ${car.city}`;
  }
  const u: Unit = unit ?? "mi";
  const n = Math.max(1, Math.round(fromKm(car.distance_km, u)));
  return `${car.city}, ${n.toLocaleString("en-US")} ${u} away`;
}

export const VALUE_LABEL: Record<string, string> = {
  vintage: "Vintage",
  classic: "Classic",
  retro: "Retro",
  modern: "Modern",
  manual: "Manual",
  automatic: "Automatic",
};

/**
 * The eras, as the backend defines them (vrcrides/geo.py ERAS). Search results come with the same
 * list and counts; this copy is only for pages that have none, such as the About page.
 */
export const ERAS: EraFacet[] = [
  { code: "vintage", label: "Vintage", years: "Before 1946", year_min: null, year_max: 1945 },
  { code: "classic", label: "Classic", years: "1946 to 1979", year_min: 1946, year_max: 1979 },
  { code: "retro", label: "Retro", years: "1980 to 2000", year_min: 1980, year_max: 2000 },
  { code: "modern", label: "Modern", years: "2001 and newer", year_min: 2001, year_max: null },
];

export const ERA_HINT: Record<string, string> = Object.fromEntries(
  ERAS.map((e) => [e.code, e.years]),
);

/** Common names people type, so the Make list finds them too (the API understands them as well). */
const NICKNAMES: Record<string, string> = {
  chevy: "Chevrolet",
  chev: "Chevrolet",
  vw: "Volkswagen",
  caddy: "Cadillac",
  olds: "Oldsmobile",
  merc: "Mercury",
  benz: "Mercedes-Benz",
  mercedes: "Mercedes-Benz",
  bimmer: "BMW",
};

/** Does a list choice match what was typed (start of any word, or a nickname)? */
export function matches(choice: string, typed: string): boolean {
  const t = typed.trim().toLowerCase();
  if (!t) return true;
  const c = choice.toLowerCase();
  if (NICKNAMES[t]?.toLowerCase() === c) return true;
  return c.startsWith(t) || c.split(/[\s-]+/).some((w) => w.startsWith(t));
}

/** The searched place as a person says it: "Meridian, ID", "Idaho". */
export function placeTitle(place: { city: string | null; label?: string }): string {
  return place.label || place.city || "";
}

export function cityLabel(c: { city: string; state: string }): string {
  return c.state ? `${c.city}, ${c.state}` : c.city;
}

/** One-line description of a filter, used on its button, its tag and in "remove the ... filter". */
export function filterLabel(
  key: string,
  p: Params,
  unit: Unit | null,
  currency: string,
  makeLabel?: string | null,
  qLabel?: string | null,
): string | null {
  const money = (v: string): string =>
    `${currency === "CAD" ? "CA$" : "$"}${Number(v).toLocaleString("en-US")}`;
  switch (key) {
    case "make":
      return p.make ? (makeLabel ?? p.make) : null;
    case "year":
      if (p.year_min && p.year_max) return `${p.year_min} to ${p.year_max}`;
      if (p.year_min) return `${p.year_min} or newer`;
      if (p.year_max) return `${p.year_max} or older`;
      return null;
    case "price":
      if (p.price_min && p.price_max) return `${money(p.price_min)} to ${money(p.price_max)}`;
      if (p.price_min) return `From ${money(p.price_min)}`;
      if (p.price_max) return `Up to ${money(p.price_max)}`;
      return null;
    case "transmission":
      return p.transmission ? (VALUE_LABEL[p.transmission] ?? p.transmission) : null;
    case "era":
      return p.era ? (VALUE_LABEL[p.era] ?? p.era) : null;
    case "instant_book":
      return p.instant_book ? "Instant book" : null;
    case "radius":
      return p.radius_km && unit ? `Within ${radiusIn(unit, p.radius_km)} ${unit}` : null;
    case "dates":
      return p.start_date && p.end_date ? "Dates" : null;
    case "q":
      return p.q ? `“${qLabel || p.q}”` : null;
    case "where":
      return p.where || p.near ? `${p.where || p.near}` : null;
    default:
      return null;
  }
}

/** Which URL keys each filter owns. */
export const FILTER_KEYS: Record<string, string[]> = {
  make: ["make"],
  year: ["year_min", "year_max"],
  price: ["price_min", "price_max"],
  transmission: ["transmission"],
  era: ["era"],
  instant_book: ["instant_book"],
  radius: ["radius_km"],
  dates: ["start_date", "end_date"],
  q: ["q"],
  where: ["where", "near", "lat", "lng", "radius_km"],
};

export function hrefWith(base: string, p: Params, changes: Params): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...p, ...changes })) if (v) sp.set(k, v);
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

export function hrefWithout(base: string, p: Params, keys: string[]): string {
  const changes: Params = {};
  for (const k of keys) changes[k] = undefined;
  return hrefWith(base, p, changes);
}

/** About 100 miles or 160 km: the distance a typed place is searched within. */
export const DEFAULT_RADIUS_KM = "160";

/** The website's search keys as the API wants them: `where` becomes `near`, within the default distance. */
export function apiParams(p: Params): Params {
  const { where, ...rest } = p;
  const out: Params = { ...rest };
  // "Nearest" first is the API's ordering=nearest (it needs lat and lng, or near).
  if (out.sort === "nearest") {
    delete out.sort;
    out.ordering = "nearest";
  }
  if (where?.trim()) {
    out.near = where.trim();
    out.radius_km = p.radius_km || DEFAULT_RADIUS_KM;
  }
  return out;
}

/** What a rent search saves: the usual filters plus place + distance and trip dates, under the API's names. */
export function savedRentParams(p: Params): Params {
  const { near, radius_km, start_date, end_date } = apiParams(p);
  const out: Params = {};
  if (near) {
    out.near = near;
    out.radius_km = radius_km;
  }
  if (start_date && end_date) {
    out.start_date = start_date;
    out.end_date = end_date;
  }
  return out;
}

/** The results page link for a saved search (the page calls the place `where`). */
export function savedSearchHref(kind: Mode, params: Record<string, string>): string {
  const { near, ...rest } = params;
  const q = new URLSearchParams(rest);
  if (near) q.set("where", near);
  return `${BASE_PATH[kind]}?${q}`;
}

/** Distance and dates of a saved search in plain words, e.g. "Within 62 miles of Boise, Mar 4 to Mar 7". */
export function savedExtras(params: Record<string, string>, datesPassed = false): string[] {
  const out: string[] = [];
  if (params.near) {
    const km = Number(params.radius_km);
    out.push(
      km
        ? `Within ${Math.round(fromKm(km, "mi")).toLocaleString("en-US")} miles of ${params.near}`
        : `Near ${params.near}`,
    );
  }
  if (params.start_date && params.end_date) {
    const day = (d: string): string =>
      new Date(`${d}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    out.push(`${day(params.start_date)} to ${day(params.end_date)}`);
  }
  if (datesPassed) out.push("Dates passed: no alerts");
  return out;
}

const BASE_PATH: Record<Mode, string> = { rent: "/vehicles", buy: "/buy" };

/** A results URL a listing page may link back to (same site, search pages only). */
export function safeBack(from: string | undefined): string | null {
  if (!from || !/^\/(vehicles|buy)(\?|$)/.test(from) || from.includes("//")) return null;
  return from;
}
