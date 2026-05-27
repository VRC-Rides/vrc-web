import Link from "next/link";
import type { Metadata } from "next";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you requested could not be found.",
};

export default function NotFound(): JSX.Element {
  return (
    <PublicLayout>
      <Section className="py-20">
        <Container className="max-w-2xl">
          <Card className="space-y-4 text-center">
            <H1 className="text-3xl">404 — Page not found</H1>
            <Text className="text-textMuted">
              The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.
            </Text>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link href={ROUTES.HOME}>
                <Button>Go home</Button>
              </Link>
              <Link href={ROUTES.VEHICLES}>
                <Button variant="secondary">Browse vehicles</Button>
              </Link>
            </div>
          </Card>
        </Container>
      </Section>
    </PublicLayout>
  );
}
