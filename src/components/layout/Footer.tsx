import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { APP_NAME, ROUTES } from "@/lib/constants";

const FOOTER_LINKS = {
  Product: [
    { label: "Rent a car", href: ROUTES.VEHICLES },
    { label: "Sign up", href: `${ROUTES.LOGIN}?mode=signup` },
    { label: "List my car", href: ROUTES.MY_CARS_NEW },
    { label: "Cars for sale", href: ROUTES.BUY },
    { label: "Help", href: ROUTES.HELP },
  ],
  Company: [
    { label: "About", href: ROUTES.ABOUT },
    { label: "Contact", href: ROUTES.CONTACT },
  ],
  Legal: [
    { label: "Privacy", href: ROUTES.PRIVACY },
    { label: "Terms", href: ROUTES.TERMS },
  ],
} as const;

export function Footer(): JSX.Element {
  const year = new Date().getFullYear();

  return (
    <footer className="footer-bg border-border border-t" role="contentinfo">
      <Container className="py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <Link
              href={ROUTES.HOME}
              className="text-xl font-semibold transition-colors hover:text-white"
            >
              {APP_NAME}
            </Link>
            <p className="footer-muted mt-2 max-w-xs text-sm leading-relaxed">
              Rent, buy and sell vintage, classic and retro cars in the US and Canada.
            </p>
            <p className="footer-muted mt-4 text-xs">
              Verified owners · Secure payments with Stripe
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Product</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.Product.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="footer-muted text-sm transition-colors hover:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Company</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.Company.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="footer-muted text-sm transition-colors hover:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Legal</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.Legal.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="footer-muted text-sm transition-colors hover:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-border mt-10 flex flex-col items-center justify-between gap-4 border-t pt-8 sm:flex-row">
          <p className="footer-muted text-sm">
            © {year} {APP_NAME}. All rights reserved.
          </p>
          <p className="footer-muted text-xs sm:text-sm">Vintage rides, modern booking.</p>
        </div>
      </Container>
    </footer>
  );
}
