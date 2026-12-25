import Link from "next/link";

import { BrandLockup } from "@/components/layout/Brand";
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
      <Container className="py-fl-xl">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-x-6 gap-y-8 md:grid-cols-[1.6fr_repeat(3,1fr)] md:gap-10">
          <div className="col-span-full max-w-sm space-y-4 md:col-span-1">
            <BrandLockup tone="light" />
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
                    <Link href={href} className="footer-muted text-base transition-colors">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-white/10 pt-6 text-sm md:mt-12">
          <p className="footer-muted">
            © {year} {APP_NAME}
          </p>
          <p className="footer-muted">United States &amp; Canada</p>
        </div>
      </Container>
    </footer>
  );
}
