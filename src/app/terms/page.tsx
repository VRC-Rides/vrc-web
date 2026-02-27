import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, Lead, Text } from "@/components/ui/Typography";

export const metadata = {
  title: "Terms of Service",
  description: "VRC Rides terms of service and use.",
};

export default function TermsPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="mx-auto max-w-2xl space-y-6">
          <div className="text-center">
            <H1>Terms of service</H1>
            <Lead className="mt-2">Terms and conditions for using VRC Rides.</Lead>
          </div>
          <Text className="text-textMuted">
            This page is a placeholder for your terms of service. Add your full terms here for
            production.
          </Text>
        </Container>
      </Section>
    </PublicLayout>
  );
}
