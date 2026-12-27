import Image from "next/image";

import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * The original VRC Rides badge. In the header it hangs over the bottom edge of the white bar
 * (see SiteHeader); elsewhere it sits in the flow at the given width.
 */
export function BrandBadge({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}): JSX.Element {
  return (
    <Image
      src="/images/brand/badge@2x.png"
      alt={APP_NAME}
      width={725}
      height={640}
      priority={priority}
      sizes="(min-width: 160rem) 12vw, 11rem"
      className={cn("h-auto w-[var(--badge-w)]", className)}
    />
  );
}
