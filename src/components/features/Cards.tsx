/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import { cn } from "@/lib/utils";
import type { VehicleImage } from "@/lib/vrc";

type AnyImage = VehicleImage | { url: string };

/** URL of a listing's first photo, or null when the owner has not added one yet. */
export function photoUrl(images: AnyImage[] | undefined): string | null {
  const first = images?.[0] as (VehicleImage & { url?: string }) | undefined;
  return first?.url ?? first?.image ?? null;
}

export function imageSrc(img: AnyImage): string {
  const i = img as VehicleImage & { url?: string };
  return i.url ?? i.image ?? "";
}

/** A listing photo, or a quiet text panel when there is none (never a placeholder picture). */
export function CarPhoto({
  src,
  alt,
  className,
  sizes = "aspect-[3/2]",
  eager = false,
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
}): JSX.Element {
  return (
    <div className={cn("bg-muted relative overflow-hidden rounded-md", sizes, className)}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="text-textMuted flex h-full w-full items-center justify-center p-6 text-center">
          Photos coming soon
        </div>
      )}
    </div>
  );
}

export { CarCard, ListingCard } from "@/components/features/CarCards";
