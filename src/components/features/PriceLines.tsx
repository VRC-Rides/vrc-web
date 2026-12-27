import { money } from "@/lib/format";

export interface PriceLine {
  label: string;
  amount: string | number;
  strong?: boolean;
  muted?: boolean;
}

export function PriceLines({
  lines,
  currency,
}: {
  lines: PriceLine[];
  currency: string;
}): JSX.Element {
  return (
    <dl className="price grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-[0.45em]">
      {lines.map((line) => (
        <div
          key={line.label}
          className={`col-span-2 grid grid-cols-subgrid ${line.strong ? "border-border border-t pt-[0.55em] font-bold" : ""} ${line.muted ? "text-textMuted" : ""}`}
        >
          <dt className="min-w-0">{line.label}</dt>
          <dd className="text-right">{money(line.amount, currency)}</dd>
        </div>
      ))}
    </dl>
  );
}
