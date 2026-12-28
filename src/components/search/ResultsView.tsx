import Link from "next/link";

import { CarResults } from "@/components/features/CarResults";
import { ListingCard } from "@/components/features/Cards";
import { ListingResults } from "@/components/features/ListingResults";
import { startingCount } from "@/lib/paging";
import { PlaceBar } from "@/components/features/PlaceBar";
import { SaveSearchButton } from "@/components/features/SaveSearchButton";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { FilterBar } from "@/components/search/FilterBar";
import { SearchPanel, SearchSummaryBox, type ModeOptions } from "@/components/search/SearchPanel";
import { buttonClass } from "@/components/ui/Button";
import {
  apiParams,
  filterLabel,
  hrefWith,
  hrefWithout,
  placeTitle,
  radiusIn,
  unitWord,
  type Mode,
  type Params,
  type SearchSummary,
  type Unit,
} from "@/lib/search";
import { serverGet, toQuery } from "@/lib/server-api";
import { rows as pageRows, type Paged, type SaleListing, type Vehicle } from "@/lib/vrc";

type Row = Vehicle | SaleListing;

const BASE: Record<Mode, string> = { rent: "/vehicles", buy: "/buy" };

/** Keys that mean the same thing for renting and buying, carried over to the other kind. */
const SHARED = ["q", "make", "where", "year_min", "year_max", "era", "transmission"];

function flatten(raw: Record<string, string | string[] | undefined>): Params {
  return Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  ) as Params;
}

function plural(n: number): string {
  return `${n} ${n === 1 ? "car" : "cars"}`;
}

/** The results page for renting (/vehicles) and buying (/buy). */
export async function ResultsView({
  mode,
  searchParams,
}: {
  mode: Mode;
  searchParams: Record<string, string | string[] | undefined>;
}): Promise<JSX.Element> {
  // `shown` only says how many cars a shared link opens with; it is not a search filter.
  const { shown, ...params } = flatten(searchParams);
  const first = startingCount(shown);
  const api = apiParams(params);
  const other: Mode = mode === "rent" ? "buy" : "rent";
  const [rows, summary, otherSummary] = await Promise.all([
    serverGet<Paged<Row>>(
      `${mode === "rent" ? "/api/vehicles/" : "/api/sale-listings/"}${toQuery({ ...api, limit: String(first) })}`,
      30,
    ),
    serverGet<SearchSummary<Row>>(`/api/search/${toQuery({ ...api, mode })}`, 30),
    serverGet<SearchSummary>(`/api/search/?mode=${other}`, 120),
  ]);
  const cars = pageRows(rows);
  const matches =
    rows && !Array.isArray(rows) && typeof rows.count === "number" ? rows.count : cars.length;
  const failed = summary === null && rows === null;
  const place = summary?.place && !summary.place.unknown ? summary.place : null;
  const unit: Unit = summary?.unit ?? "mi";
  const base = BASE[mode];
  const from = hrefWith(base, {}, params);
  const options: ModeOptions = {
    [mode]: { cities: summary?.cities ?? [], makes: summary?.makes ?? [] },
    [other]: { cities: otherSummary?.cities ?? [], makes: otherSummary?.makes ?? [] },
  } as ModeOptions;
  const radius = radiusIn(unit, api.radius_km);

  const what = mode === "rent" ? "to rent" : "for sale";
  const heading = failed
    ? "Search is unavailable right now"
    : `${cars.length ? plural(matches) : "No cars"} ${what}${
        place
          ? place.kind === "state"
            ? ` in ${placeTitle(place)}`
            : ` near ${placeTitle(place)}`
          : ""
      }`;
  const sub = place
    ? place.kind === "state"
      ? `Everywhere in ${placeTitle(place)}`
      : `Within ${radius} ${unitWord(unit, radius)} of ${placeTitle(place)}`
    : mode === "rent"
      ? "United States and Canada"
      : "Sold by their owners. You and the seller complete the sale yourselves.";

  return (
    <PublicLayout clearBadge={false}>
      <div className="px-gutter pt-[max(0.9rem,1.2vw)]">
        <div className="hidden min-[56rem]:block">
          <SearchPanel
            initialMode={mode}
            options={options}
            params={params}
            makeLabel={summary?.make_label}
          />
        </div>
        <div className="min-[56rem]:hidden">
          <SearchSummaryBox
            mode={mode}
            options={options}
            params={params}
            makeLabel={summary?.make_label}
            qLabel={summary?.q_label}
          />
        </div>
        <div className="mt-[0.7em]">
          <FilterBar
            mode={mode}
            params={params}
            base={base}
            summary={{
              makes: summary?.makes ?? [],
              facets: summary?.facets,
              make_label: summary?.make_label,
              unit: summary?.unit ?? null,
              total: summary?.total ?? matches,
              place: summary?.place ?? null,
            }}
          />
        </div>
        {mode === "rent" ? <PlaceBar base={base} params={params} /> : null}
        <div className="mt-[0.8em] mb-[max(0.8rem,1vw)] flex flex-wrap items-baseline justify-between gap-x-4">
          <h1 className="t-h2">{heading}</h1>
          {place?.ambiguous && place.choices?.length ? (
            <DidYouMean choices={place.choices} base={base} params={params} />
          ) : (
            <p className="text-textMuted">{sub}</p>
          )}
        </div>
      </div>

      <div className="px-gutter pb-[max(2.5rem,3.6vw)]">
        {cars.length ? (
          <>
            {mode === "rent" ? (
              <CarResults
                key={JSON.stringify(api)}
                cars={cars as Vehicle[]}
                total={matches}
                query={api}
                place={place}
                unit={unit}
                from={from}
              />
            ) : (
              <ListingResults
                key={JSON.stringify(api)}
                listings={cars as SaleListing[]}
                total={matches}
                query={api}
                place={place}
                unit={unit}
                from={from}
              />
            )}
            <div className="mt-fl-l">
              <SaveSearchButton kind={mode} params={params} />
            </div>
          </>
        ) : failed ? (
          <div className="bg-muted px-fl-m py-fl-l">
            <p className="t-card">We couldn&apos;t load cars just now.</p>
            <Link href={from} className={buttonClass("primary", "md", "mt-fl-s")}>
              Try again
            </Link>
          </div>
        ) : (
          <NoMatch
            mode={mode}
            params={params}
            summary={summary}
            unit={unit}
            radius={radius}
            from={from}
          />
        )}
      </div>
    </PublicLayout>
  );
}

/** Several towns share the typed name: one short line with a link to each. */
function DidYouMean({
  choices,
  base,
  params,
}: {
  choices: NonNullable<SearchSummary["place"]>["choices"];
  base: string;
  params: Params;
}): JSX.Element {
  return (
    <p className="text-textMuted" data-testid="did-you-mean">
      Did you mean{" "}
      {(choices ?? []).map((c, i, all) => (
        <span key={c.near}>
          <Link href={hrefWith(base, params, { where: c.near })} className="link">
            {c.label}
          </Link>
          {i < all.length - 1 ? " or " : "?"}
        </span>
      ))}
    </p>
  );
}

/** Never a dead end: the nearest cars, the same car in the other kind of listing, or the filter to drop. */
function NoMatch({
  mode,
  params,
  summary,
  unit,
  radius,
  from,
}: {
  mode: Mode;
  params: Params;
  summary: SearchSummary<Row> | null;
  unit: Unit;
  radius: number;
  from: string;
}): JSX.Element {
  const base = BASE[mode];
  const help = summary?.help;
  const place = summary?.place ?? null;
  const currency = place?.country === "CA" ? "CAD" : "USD";
  const thing =
    summary?.q_label || (params.make ? summary?.make_label || params.make : params.q) || "";
  const what = mode === "rent" ? "to rent" : "for sale";
  const lines: JSX.Element[] = [];

  if (place?.unknown) {
    lines.push(
      <p key="unknown" className="t-card">
        We couldn&apos;t find &ldquo;{place.city}&rdquo;. Try a nearby city, or search everywhere.
      </p>,
    );
  } else if (help?.nearest.length && place) {
    // With a "Did you mean" line above, the heading already says it: just show the nearest cars.
    if (!place.ambiguous)
      lines.push(
        <p key="near" className="t-card">
          {place.kind === "state"
            ? `No cars ${what} in ${placeTitle(place)}.`
            : `No cars ${what} within ${radius} ${unitWord(unit, radius)} of ${placeTitle(place)}.`}{" "}
          The nearest are below.
        </p>,
      );
  } else if (!help?.other_mode) {
    lines.push(
      <p key="none" className="t-card">
        No {thing ? `${thing} ` : "cars "}
        {what}
        {place ? ` ${place.kind === "state" ? "in" : "near"} ${placeTitle(place)}` : ""} with these
        filters.
      </p>,
    );
  }

  const otherMode = help?.other_mode;
  const shared: Params = {};
  for (const k of SHARED) shared[k] = params[k];
  const drops = (help?.drop ?? [])
    .filter((d) => d.filter !== "where" || !help?.nearest.length)
    .slice(0, 2);

  return (
    <div className="space-y-fl-s">
      <div
        className={
          help?.nearest.length && place && !place.unknown
            ? "space-y-[0.7em]" // the nearest cars are right below: one plain line, no box
            : "bg-muted px-fl-s space-y-[0.7em] py-[0.6em]"
        }
      >
        {lines}
        {otherMode ? (
          <p className="t-card">
            {mode === "buy"
              ? `No ${thing || "match"} for sale, but `
              : `No ${thing || "match"} to rent, but `}
            {otherMode.count} {otherMode.mode === "rent" ? "for rent" : "for sale"}.{" "}
            <Link href={hrefWith(BASE[otherMode.mode], {}, shared)} className="link font-semibold">
              See {otherMode.count === 1 ? "it" : "them"}{" "}
              {otherMode.mode === "rent" ? "for rent" : "for sale"}
            </Link>
          </p>
        ) : null}
        <div className="flex flex-wrap gap-[0.5em]">
          {drops.map((d) => {
            const label =
              d.filter === "where"
                ? "Search everywhere"
                : d.filter === "dates"
                  ? "Remove the dates"
                  : `Remove ${filterLabel(d.filter, params, unit, currency, summary?.make_label) ?? "this filter"}`;
            return (
              <Link
                key={d.filter}
                href={hrefWithout(
                  base,
                  params,
                  d.keys.concat(d.filter === "where" ? ["where"] : []),
                )}
                className={buttonClass("secondary", "md")}
              >
                {label}, see {plural(d.count)}
              </Link>
            );
          })}
          {!drops.length && !otherMode && !help?.nearest.length ? (
            <Link href={base} className={buttonClass("primary", "md")}>
              See all cars {what}
            </Link>
          ) : null}
        </div>
      </div>
      {help?.nearest.length && place ? (
        mode === "rent" ? (
          <CarResults cars={help.nearest as Vehicle[]} place={place} unit={unit} from={from} />
        ) : (
          <div className="grid-cards">
            {(help.nearest as SaleListing[]).map((l) => (
              <ListingCard key={l.id} listing={l} place={place} unit={unit} from={from} />
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}
