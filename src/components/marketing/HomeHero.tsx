import Image from "next/image";
import type { ReactNode } from "react";

import { VintageCarArt } from "@/components/marketing/VintageCarArt";
import { Container } from "@/components/ui/Container";

export interface HeroPhoto {
  /** Local path under /public, for example "/images/hero/coupe.jpg". */
  src: string;
  alt: string;
}

interface HomeHeroProps {
  intro: ReactNode;
  search: ReactNode;
  /**
   * PHOTO SLOT: pass a licensed local photo here (see src/app/page.tsx, `HERO_PHOTO`) and it
   * replaces the vector art in the frame. Use roughly 3:2, at least 1400 px wide, with real alt text.
   */
  photo?: HeroPhoto;
}

/** Landing hero: copy and art side by side on desktop, stacked on phones, search below. */
export function HomeHero({ intro, search, photo }: HomeHeroProps): JSX.Element {
  return (
    <section className="hero-backdrop relative overflow-hidden py-12 sm:py-16 lg:py-20">
      <Container className="relative z-[1] space-y-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div>{intro}</div>
          <div className="border-border bg-surface/60 relative overflow-hidden rounded-3xl border shadow-lg">
            {photo ? (
              <Image
                src={photo.src}
                alt={photo.alt}
                width={1400}
                height={933}
                priority
                className="h-auto w-full object-cover"
                sizes="(max-width: 1024px) 100vw, 45vw"
              />
            ) : (
              <VintageCarArt className="h-auto w-full" />
            )}
          </div>
        </div>
        {search}
      </Container>
    </section>
  );
}
