import { Container } from "@/components/ui/Container";
import { APP_NAME } from "@/lib/constants";

export function Footer(): JSX.Element {
  return (
    <footer className="border-border bg-surface border-t">
      <Container className="flex h-16 items-center justify-between">
        <p className="text-textMuted text-sm">
          {new Date().getFullYear()} {APP_NAME}. Vintage rides, modern booking.
        </p>
      </Container>
    </footer>
  );
}
