import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, Lead, Text } from "@/components/ui/Typography";

export const metadata = {
  title: "Privacy Policy",
  description: "VRC Rides privacy policy and data handling.",
};

export default function PrivacyPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="mx-auto max-w-2xl space-y-6">
          <div className="text-center">
            <H1>Privacy policy</H1>
            <Lead className="mt-2">How we collect, use, and protect your information.</Lead>
          </div>
          <Text className="text-textMuted">
            This page is a placeholder for your privacy policy. Add your full policy content here
            for production.
          </Text>
        </Container>
      </Section>
    </PublicLayout>
  );
}
