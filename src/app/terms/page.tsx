import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Lead, Text } from "@/components/ui/Typography";

export const metadata = {
  title: "Terms of Service",
  description: "VRC Rides terms of service and use.",
};

const EFFECTIVE_DATE = "2026-05-27";

export default function TermsPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="mx-auto max-w-3xl space-y-6">
          <div className="text-center">
            <H1>Terms of Service</H1>
            <Lead className="mt-2">Rules of the road for using VRC Rides.</Lead>
            <Text className="text-textMuted mt-2 text-sm">Effective {EFFECTIVE_DATE}</Text>
          </div>

          <div className="border-warning/40 bg-warning/10 text-text rounded-md border p-4 text-sm">
            <strong>Draft — pending counsel review.</strong> These terms describe how the platform
            actually works today, but they have not been reviewed by qualified counsel in either of
            our operating jurisdictions (US, India). Do not rely on them with real users until
            counsel has reviewed and revised them.
          </div>

          <section className="space-y-3">
            <H2 className="text-2xl">1. Acceptance</H2>
            <Text className="text-textMuted">
              By creating an account, listing a vehicle, or booking a vehicle on VRC Rides
              (&ldquo;the service&rdquo;) you agree to these terms and to our{" "}
              <a className="text-primary underline" href="/privacy">
                Privacy Policy
              </a>
              . If you do not agree, do not use the service.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">2. The service</H2>
            <Text className="text-textMuted">
              VRC Rides is an online marketplace that introduces customers to independent hosts
              renting vintage, classic, and retro vehicles. VRC Rides is <strong>not</strong> a
              party to any rental contract between a customer and a host. We are not a rental
              agency, are not the owner of any listed vehicle, and do not employ hosts.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">3. Eligibility</H2>
            <Text className="text-textMuted">
              You must be at least 18 years old (or the age of majority in your jurisdiction) to
              create an account. Customers must have a valid driver&rsquo;s license to operate a
              rented vehicle. Hosts must complete identity verification (KYC) and payment-account
              setup before listing.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">4. Accounts</H2>
            <Text className="text-textMuted">
              You are responsible for your account credentials and for all activity under your
              account. Tell us immediately if you suspect unauthorized access. We may suspend or
              terminate accounts that violate these terms, abuse the service, or pose risk to other
              users.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">5. Bookings, payments, and refunds</H2>
            <Text className="text-textMuted">
              When a customer books a vehicle, the system reserves the requested time window and
              computes the total based on the host&rsquo;s published package price and the rental
              duration. Payments are processed by Stripe (US) or Razorpay (India); VRC Rides
              receives a commission from each successful booking (default 15%, published per-region
              in your dashboard). The remainder is paid out to the host.
            </Text>
            <Text className="text-textMuted">
              Refunds and cancellations are governed by the cancellation policy published on the
              booking. Disputes that cannot be resolved between customer and host may be escalated
              to VRC support, which acts as facilitator, not arbitrator.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">6. Host responsibilities</H2>
            <Text className="text-textMuted">
              Hosts represent that they own or have lawful right to rent each listed vehicle, that
              each vehicle is roadworthy and properly registered/insured in the jurisdiction where
              it operates, and that listings accurately describe the vehicle. Hosts are responsible
              for delivering the vehicle in the advertised condition, complying with local rental
              and tax laws, and handling damage, insurance claims, and disputes with their
              customers.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">7. Customer responsibilities</H2>
            <Text className="text-textMuted">
              Customers must hold a valid driver&rsquo;s license, operate the vehicle lawfully,
              return it in the condition received (normal wear excepted), and pay any tolls, fines,
              taxes, or damages arising from their use. Late returns and damages may incur fees,
              retained from the security deposit where applicable.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">8. Prohibited use</H2>
            <Text className="text-textMuted">
              You may not use the service to engage in unlawful activity, transport illegal goods,
              commit fraud, attempt to circumvent security or rate limits, scrape data without
              permission, post misleading listings, or harass other users.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">9. Disclaimers</H2>
            <Text className="text-textMuted">
              The service is provided &ldquo;as is&rdquo; without warranty of any kind, except where
              prohibited by law. VRC Rides does not warrant the safety, suitability, or legal
              compliance of any listed vehicle, host, or customer. To the maximum extent permitted
              by law, VRC Rides is not liable for indirect, incidental, or consequential damages
              arising from use of the service. Nothing in these terms limits any liability that
              cannot be limited by law.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">10. Governing law and disputes</H2>
            <Text className="text-textMuted">
              The governing law, venue, and dispute-resolution mechanism (court vs. arbitration)
              will be specified here before launch and will differ between the United States and
              India. Until then, no exclusive forum applies.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">11. Changes</H2>
            <Text className="text-textMuted">
              We may revise these terms. Material changes will be announced in-app and via email at
              least 14 days before they take effect. Continued use after that date constitutes
              acceptance.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">12. Contact</H2>
            <Text className="text-textMuted">
              Questions about these terms:{" "}
              <a className="text-primary underline" href="mailto:legal@vrcrides.com">
                legal@vrcrides.com
              </a>
              .
            </Text>
          </section>
        </Container>
      </Section>
    </PublicLayout>
  );
}
