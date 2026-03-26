import Image from "next/image";
import type { ReactNode } from "react";

import { Container } from "@/components/ui/Container";

interface HomeHeroProps {
  children: ReactNode;
}

/** Landing hero: warm gradient, classic-car imagery, and search slot. */
export function HomeHero({ children }: HomeHeroProps): JSX.Element {
  return (
    <section className="hero-backdrop relative overflow-hidden py-14 sm:py-20 lg:py-24">
      <div className="pointer-events-none absolute inset-0 lg:left-[42%]">
        <div className="relative h-full min-h-[280px] lg:absolute lg:inset-0 lg:min-h-0">
          <Image
            src="https://images.unsplash.com/photo-1568605117036-5fe5e7bab566?auto=format&fit=crop&w=1600&q=75"
            alt="Classic vintage car — atmospheric background for VRC Rides"
            fill
            className="object-cover object-center opacity-[0.38] mix-blend-multiply dark:opacity-[0.28] dark:mix-blend-soft-light"
            sizes="(max-width: 1024px) 100vw, 58vw"
            priority
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[hsl(var(--surface))] via-[hsl(var(--surface)/0.92)] to-transparent dark:from-[hsl(var(--surface))] dark:via-[hsl(var(--surface)/0.88)]"
            aria-hidden
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--surface))] via-transparent to-transparent lg:bg-gradient-to-br"
            aria-hidden
          />
        </div>
      </div>

      <Container className="relative z-[1] space-y-10">{children}</Container>
    </section>
  );
}
