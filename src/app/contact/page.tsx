import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, Lead } from "@/components/ui/Typography";

export const metadata = { title: "Contact", description: "Contact VRC Rides." };

export default function ContactPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="mx-auto max-w-2xl space-y-6 text-center">
          <H1>Contact us</H1>
          <Lead>Get in touch with our team.</Lead>
        </Container>
      </Section>
    </PublicLayout>
  );
}
