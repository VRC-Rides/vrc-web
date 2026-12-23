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
    <dl className="space-y-1.5 text-sm">
      {lines.map((line) => (
        <div
          key={line.label}
          className={`flex justify-between gap-4 ${line.strong ? "border-border border-t pt-2 text-base font-semibold" : ""} ${line.muted ? "text-textMuted" : ""}`}
        >
          <dt>{line.label}</dt>
          <dd>{money(line.amount, currency)}</dd>
        </div>
      ))}
    </dl>
  );
}
