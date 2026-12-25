import Image from "next/image";
import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { APP_NAME, ROUTES } from "@/lib/constants";

const COLUMNS = [
  {
    title: "Drive",
    links: [
      { label: "Rent a classic", href: ROUTES.VEHICLES },
      { label: "Cars for sale", href: ROUTES.BUY },
      { label: "Help", href: ROUTES.HELP },
    ],
  },
  {
    title: "Own",
    links: [
      { label: "List your car", href: "/list-your-car" },
      { label: "Sell your car", href: ROUTES.SELLING },
      { label: "Sign up", href: ROUTES.SIGNUP },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: ROUTES.ABOUT },
      { label: "Contact", href: ROUTES.CONTACT },
      { label: "Privacy", href: ROUTES.PRIVACY },
      { label: "Terms", href: ROUTES.TERMS },
    ],
  },
] as const;

export function Footer(): JSX.Element {
  const year = new Date().getFullYear();
  return (
    <footer className="footer-bg" role="contentinfo">
      <Container className="py-10 sm:py-16">
        <div className="grid grid-cols-3 gap-x-4 gap-y-8 md:grid-cols-[1.4fr_repeat(3,1fr)] md:gap-10">
          <div className="col-span-3 flex max-w-sm items-center gap-4 md:col-span-1 md:block md:space-y-4">
            <Image
              src="/images/brand/badge.png"
              alt={`${APP_NAME}: Vintage, Retro, Classic`}
              width={363}
              height={320}
              className="h-16 w-auto shrink-0 md:h-24"
            />
            <p className="footer-muted text-sm leading-relaxed">
              Vintage, classic and retro cars to rent and to buy, straight from the people who keep
              them on the road. United States and Canada.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-sm font-bold text-white">{col.title}</h2>
              <ul className="mt-3 space-y-2.5 md:mt-4">
                {col.links.map(({ label, href }) => (
                  <li key={label}>
                    <Link href={href} className="footer-muted text-[0.9375rem] transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex justify-between gap-3 border-t border-white/10 pt-6 text-sm md:mt-12">
          <p className="footer-muted">
            © {year} {APP_NAME}
          </p>
          <p className="footer-muted">United States &amp; Canada</p>
        </div>
      </Container>
    </footer>
  );
}
