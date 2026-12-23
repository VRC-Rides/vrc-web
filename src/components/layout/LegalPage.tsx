import type { ReactNode } from "react";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, Lead, Text } from "@/components/ui/Typography";

export function LegalPage({
  title,
  lead,
  updated,
  children,
}: {
  title: string;
  lead: string;
  updated?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="mx-auto max-w-3xl space-y-6">
          <div>
            <H1>{title}</H1>
            <Lead className="mt-2">{lead}</Lead>
            {updated ? (
              <Text className="text-textMuted mt-2 text-sm">Last updated {updated}</Text>
            ) : null}
          </div>
          <div className="legal space-y-6 leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-2">
            {children}
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
