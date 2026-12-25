/**
 * Cards in a swipeable row on narrow screens, and a grid that fits as many columns as the
 * space allows everywhere else. `min` is the narrowest a card may get in the grid.
 */
export function Rail({
  children,
  min = "clamp(16rem, 11rem + 9vw, 24rem)",
}: {
  children: React.ReactNode[];
  min?: string;
}): JSX.Element {
  return (
    <div
      style={{ ["--card-min" as string]: min }}
      className="no-scrollbar -mx-gutter scroll-px-gutter px-gutter flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-[repeat(auto-fill,minmax(min(100%,var(--card-min)),1fr))] sm:gap-x-[var(--space-m)] sm:gap-y-[var(--space-l)] sm:overflow-visible sm:px-0"
    >
      {children.map((child, i) => (
        <div key={i} className="w-[min(80%,20rem)] shrink-0 snap-start sm:w-auto">
          {child}
        </div>
      ))}
    </div>
  );
}
