"use client";

import { controlClass } from "@/components/ui/control";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const OPTIONS = [
  ["", "Newest first"],
  ["price", "Price: low to high"],
  ["-price", "Price: high to low"],
  ["year", "Oldest cars first"],
  ["-year", "Newest cars first"],
] as const;

/** Sort order, kept in the URL with the other filters. */
export function SortSelect({ value }: { value?: string }): JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-textMuted hidden sm:inline">Sort</span>
      <select
        value={value ?? ""}
        onChange={(e) => {
          const sp = new URLSearchParams(search.toString());
          if (e.target.value) sp.set("sort", e.target.value);
          else sp.delete("sort");
          router.push(`${pathname}${sp.toString() ? `?${sp}` : ""}`);
        }}
        className={`${controlClass} !min-h-10 !w-auto py-1.5 text-sm font-medium`}
        aria-label="Sort cars"
      >
        {OPTIONS.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
