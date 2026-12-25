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
      { label: "Photo credits", href: "/photo-credits" },
    ],
  },
] as const;

export function Footer(): JSX.Element {
  const year = new Date().getFullYear();
  return (
    <footer className="footer-bg" role="contentinfo">
      <Container className="py-fl-xl">
        <div className="gap-x-fl-l gap-y-fl-m grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
          <div className="space-y-fl-s [grid-column:span_2] max-w-sm">
            <BrandLockup tone="light" />
            <p className="footer-muted text-base">
              Vintage, classic and retro cars to rent and to buy, straight from the people who keep
              them on the road. United States and Canada.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-sm font-bold text-white">{col.title}</h2>
              <ul className="mt-3 space-y-2.5">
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
        <div className="mt-fl-l flex flex-wrap justify-between gap-3 border-t border-white/10 pt-6 text-sm">
          <p className="footer-muted">
            © {year} {APP_NAME}
          </p>
          <p className="footer-muted">United States &amp; Canada</p>
        </div>
      </Container>
    </footer>
  );
}
