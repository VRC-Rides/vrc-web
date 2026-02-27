import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { APP_NAME, ROUTES } from "@/lib/constants";

const FOOTER_LINKS = {
  Product: [
    { label: "Browse rides", href: ROUTES.VEHICLES },
    { label: "Sign up", href: ROUTES.SIGNUP },
    { label: "Become a host", href: ROUTES.SIGNUP },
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
    <footer className="border-border bg-footerBg border-t" role="contentinfo">
      <Container className="py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2">
            <Link
              href={ROUTES.HOME}
              className="text-text hover:text-primary text-xl font-semibold transition-colors"
            >
              {APP_NAME}
            </Link>
            <p className="text-textMuted mt-2 max-w-xs text-sm leading-relaxed">
              Vintage, retro and classic rides on demand. Book from verified hosts.
            </p>
            <p className="text-textMuted mt-4 text-xs">
              Secure booking · Verified hosts · Flexible cancellation
            </p>
          </div>

          <div>
            <h3 className="text-text text-sm font-semibold">Product</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.Product.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-textMuted hover:text-primary text-sm transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-text text-sm font-semibold">Company</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.Company.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-textMuted hover:text-primary text-sm transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-text text-sm font-semibold">Legal</h3>
            <ul className="mt-3 space-y-2">
              {FOOTER_LINKS.Legal.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-textMuted hover:text-primary text-sm transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-border mt-10 flex flex-col items-center justify-between gap-4 border-t pt-8 sm:flex-row">
          <p className="text-textMuted text-sm">
            © {year} {APP_NAME}. All rights reserved.
          </p>
          <p className="text-textMuted text-xs sm:text-sm">Vintage rides, modern booking.</p>
        </div>
      </Container>
    </footer>
  );
}
