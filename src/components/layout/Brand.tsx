import Image from "next/image";

import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * The header logo: the car-and-shield from the VRC Rides badge as a mark, with the name set
 * beside it so it stays readable at header size. The full badge is still used where it can be
 * shown large.
 */
export function BrandLockup({
  className,
  tone = "dark",
  compact = false,
}: {
  className?: string;
  tone?: "dark" | "light";
  /** Name only, no tagline: for narrow places such as the dashboard sidebar. */
  compact?: boolean;
}): JSX.Element {
  return (
    <span
      className={cn("inline-flex items-center gap-[0.6em] text-[length:var(--step-2)]", className)}
    >
      <Image
        src="/images/brand/mark.webp"
        alt=""
        width={281}
        height={144}
        priority
        className="h-[2.1em] w-auto"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-bold tracking-[-0.02em]",
            tone === "dark" ? "text-text" : "text-white",
          )}
        >
          {APP_NAME}
        </span>
        <span
          hidden={compact}
          className={cn(
            "mt-[0.35em] text-[length:var(--step--2)] font-medium tracking-[0.04em] whitespace-nowrap",
            tone === "dark" ? "text-textMuted" : "text-white/75",
          )}
        >
          Vintage · Retro · Classic
        </span>
      </span>
    </span>
  );
}

/** The full badge, for places where it can be shown large (sign-in, footer). */
export function BrandBadge({ className }: { className?: string }): JSX.Element {
  return (
    <Image
      src="/images/brand/badge.png"
      alt={`${APP_NAME}: Vintage, Retro, Classic`}
      width={363}
      height={320}
      className={cn("h-24 w-auto", className)}
    />
  );
}
