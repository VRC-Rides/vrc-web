import Link from "next/link";

import { BrandBadge } from "@/components/layout/Brand";
import { MAIN_LINKS, ROUTES } from "@/lib/constants";

const [RENT, BUY, SELL, RENT_OUT, HELP] = MAIN_LINKS;

const COLUMNS = [
  { title: "Drive", links: [RENT, BUY, HELP] },
  { title: "Own", links: [SELL, RENT_OUT] },
  {
    title: "Company",
    links: [
      { label: "About", href: ROUTES.ABOUT },
      { label: "Contact", href: ROUTES.CONTACT },
      { label: "Privacy", href: ROUTES.PRIVACY },
      { label: "Terms", href: ROUTES.TERMS },
      { label: "Photo credits", href: ROUTES.PHOTO_CREDITS },
    ],
  },
] as const;

export function Footer(): JSX.Element {
  return (
    <footer
      className="footer-bg px-gutter py-fl-xl grid gap-8 md:grid-cols-[2fr_1fr_1fr_1fr]"
      role="contentinfo"
    >
      <div>
        <BrandBadge />
        <p className="mt-4 max-w-[32ch]">
          Vintage, classic and retro cars to rent, buy and sell. United States and Canada.
        </p>
      </div>
      {COLUMNS.map((col) => (
        <div key={col.title}>
          <h2 className="mb-[0.6em] font-sans text-[length:var(--step-0)] font-semibold tracking-normal text-white">
            {col.title}
          </h2>
          <ul>
            {col.links.map(({ label, href }) => (
              <li key={label}>
                <Link href={href} className="block py-[0.28em]">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </footer>
  );
}
