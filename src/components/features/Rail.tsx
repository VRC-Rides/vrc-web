/** Cards in a swipeable row on phones and a grid from tablets up. */
export function Rail({
  children,
  cols,
}: {
  children: React.ReactNode[];
  cols: 3 | 4;
}): JSX.Element {
  return (
    <div
      className={`no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:scroll-px-0 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 ${
        cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
      }`}
    >
      {children.map((child, i) => (
        <div key={i} className="w-[78%] shrink-0 snap-start sm:w-auto">
          {child}
        </div>
      ))}
    </div>
  );
}
