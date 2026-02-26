import Link from "next/link";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/ui/Container";
import { APP_NAME, ROUTES } from "@/lib/constants";

export function Navbar(): JSX.Element {
  return (
    <header className="border-border bg-bg/90 sticky top-0 z-40 border-b backdrop-blur">
      <Container className="flex h-16 items-center justify-between">
        <Link href={ROUTES.HOME} className="text-text text-lg font-semibold">
          {APP_NAME}
        </Link>

        <nav className="flex items-center gap-2">
          <Link
            href={ROUTES.VEHICLES}
            className="text-text hover:bg-primary/10 hover:text-primary rounded-md px-3 py-2 text-sm transition-colors"
          >
            Browse
          </Link>
          <Link
            href={ROUTES.LOGIN}
            className="text-text hover:bg-primary/10 hover:text-primary rounded-md px-3 py-2 text-sm transition-colors"
          >
            Login
          </Link>
          <ThemeToggle />
        </nav>
      </Container>
    </header>
  );
}
