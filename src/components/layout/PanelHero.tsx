import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface PanelPhoto {
  src: string;
  alt: string;
  /** Which part of the photo stays in view when the frame crops it. */
  position?: string;
}

/**
 * A deep oxblood panel beside a photo that runs to the edge of the screen. On a phone the
 * photo comes first, full width. Words never sit on the photo.
 */
export function PanelHero({
  photo,
  photoLeft = false,
  ratio,
  phoneRatio,
  priority = false,
  className,
  children,
}: {
  photo: PanelPhoto;
  photoLeft?: boolean;
  /** Photo frame shape on a computer, such as "2.5 / 1". */
  ratio?: string;
  phoneRatio?: string;
  priority?: boolean;
  className?: string;
  children: ReactNode;
}): JSX.Element {
  const style = {
    ...(ratio ? { "--photo-ratio": ratio } : {}),
    ...(phoneRatio ? { "--photo-ratio-phone": phoneRatio } : {}),
  } as CSSProperties;
  return (
    <section className={cn("panel-split", photoLeft && "photo-left", className)} style={style}>
      <div className="panel-copy">{children}</div>
      <div className="panel-photo">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          priority={priority}
          sizes={photoLeft ? "(min-width: 56rem) 50vw, 100vw" : "(min-width: 56rem) 60vw, 100vw"}
          className="object-cover"
          style={{ objectPosition: photo.position ?? "50% 60%" }}
        />
      </div>
    </section>
  );
}

/** A section heading with an optional "See all" link on the right. */
export function SectionHead({
  title,
  link,
  as: Tag = "h2",
  tight = false,
}: {
  title: string;
  link?: { href: string; label: string };
  as?: "h1" | "h2";
  /** On a computer, a little less space under the heading (the home page's first screen is tight). */
  tight?: boolean;
}): JSX.Element {
  return (
    <div
      className={cn(
        "mb-[max(1.1rem,1.6vw)] flex items-baseline justify-between gap-4",
        tight && "min-[56rem]:mb-[calc(max(1.1rem,1.6vw)_-_0.65*var(--u))]",
      )}
    >
      <Tag className="t-h2">{title}</Tag>
      {link ? (
        <Link href={link.href} className="link whitespace-nowrap">
          {link.label}
        </Link>
      ) : null}
    </div>
  );
}
