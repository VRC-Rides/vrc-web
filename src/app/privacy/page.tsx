import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, H3, Lead, Text } from "@/components/ui/Typography";

export const metadata = {
  title: "Privacy Policy",
  description: "VRC Rides privacy policy and data handling.",
};

const EFFECTIVE_DATE = "2026-05-27";

export default function PrivacyPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="mx-auto max-w-3xl space-y-6">
          <div className="text-center">
            <H1>Privacy Policy</H1>
            <Lead className="mt-2">How we collect, use, and protect your information.</Lead>
            <Text className="text-textMuted mt-2 text-sm">Effective {EFFECTIVE_DATE}</Text>
          </div>

          <div className="border-warning/40 bg-warning/10 text-text rounded-md border p-4 text-sm">
            <strong>Draft — pending counsel review.</strong> The content below describes the data
            VRC Rides actually collects and processes today. It must be reviewed by qualified legal
            counsel in each operating jurisdiction (US, India) before being relied upon by real
            users.
          </div>

          <section className="space-y-3">
            <H2 className="text-2xl">1. Who we are</H2>
            <Text className="text-textMuted">
              VRC Rides (&ldquo;VRC&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) operates an online
              marketplace connecting customers who wish to rent vintage, classic, and retro vehicles
              with verified hosts who list those vehicles. References to &ldquo;you&rdquo; mean any
              individual who creates an account, lists a vehicle, books a vehicle, or otherwise
              interacts with our service.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">2. Information we collect</H2>
            <H3 className="text-lg">2.1 Account data</H3>
            <Text className="text-textMuted">
              Email address, password (stored hashed), display name, country, role (customer / host
              / admin), and organization affiliation if you list vehicles.
            </Text>
            <H3 className="text-lg">2.2 KYC (verification) data — hosts only</H3>
            <Text className="text-textMuted">
              Document type and document number (passport, driver&rsquo;s license, Aadhaar, national
              ID) that you submit for identity verification. We retain a record of submission,
              status, and reviewer action.
            </Text>
            <H3 className="text-lg">2.3 Vehicle and listing data</H3>
            <Text className="text-textMuted">
              Vehicle name, category, city/state, registration number, capacity, photos, and package
              pricing that hosts publish.
            </Text>
            <H3 className="text-lg">2.4 Booking and payment data</H3>
            <Text className="text-textMuted">
              Bookings, rental dates, totals, payment status. We do <strong>not</strong> store card
              numbers, CVCs, or full bank credentials. Card details are collected and tokenized by
              our payment processors (Stripe and Razorpay) directly; we only see the resulting
              transaction reference, last-four digits, and status.
            </Text>
            <H3 className="text-lg">2.5 Technical data</H3>
            <Text className="text-textMuted">
              IP address, device type, browser, session/auth cookies (httpOnly), and request logs
              needed to operate the service and meet security obligations. We use error tracking
              (Sentry) for diagnostics, which may incidentally capture stack traces and request
              paths.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">3. How we use information</H2>
            <Text className="text-textMuted">
              To operate the marketplace (account management, search, booking, payment settlement,
              payouts to hosts), prevent fraud and abuse, comply with applicable law (including
              KYC/AML for payments and tax reporting), and improve the service. We do not sell your
              personal information.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">4. Third parties we share data with</H2>
            <ul className="text-textMuted list-disc space-y-1 pl-5">
              <li>
                <strong>Stripe, Inc.</strong> — payment processing for US flows and host payouts via
                Stripe Connect.
              </li>
              <li>
                <strong>Razorpay Software Pvt. Ltd.</strong> — payment processing for India flows
                and host payouts via Razorpay X.
              </li>
              <li>
                <strong>Cloud infrastructure providers</strong> — hosting, database, file storage,
                and DNS providers used to operate the service.
              </li>
              <li>
                <strong>Sentry</strong> — error and crash reporting (with PII transmission disabled
                by default).
              </li>
              <li>
                <strong>Law enforcement / regulators</strong> — only where required by valid legal
                process or where we have a good-faith belief disclosure is necessary.
              </li>
            </ul>
            <Text className="text-textMuted">
              Each of these third parties has its own privacy practices, which we encourage you to
              review.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">5. Your rights</H2>
            <Text className="text-textMuted">
              Depending on your jurisdiction (e.g. GDPR in the EU/UK, the CCPA in California, the
              DPDPA in India), you may have rights to access, correct, port, delete, or restrict
              processing of your personal data, and to withdraw consent. To exercise any of these
              rights, contact us at the address in section 9. We may need to verify your identity
              before acting on a request and may decline requests that would compromise the rights
              of others or that we are legally required to refuse.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">6. Data retention</H2>
            <Text className="text-textMuted">
              We retain account data while your account is active and for a reasonable period
              afterwards to comply with legal, accounting, tax, and dispute-resolution obligations.
              Booking, payment, and payout records are retained for at least seven (7) years to meet
              financial-record requirements. You may request deletion of your account; we will
              delete or anonymize data we are not required to retain.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">7. International transfers</H2>
            <Text className="text-textMuted">
              We operate in the United States and India and may transfer personal information
              between these jurisdictions and to our infrastructure providers. Where required, we
              rely on appropriate safeguards (e.g. Standard Contractual Clauses) for cross-border
              transfers.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">8. Security</H2>
            <Text className="text-textMuted">
              We use industry-standard measures including TLS for transport, hashed passwords,
              JWT-based session cookies marked HttpOnly and Secure, role-based access control, and
              rate limiting. No system is perfectly secure; if we become aware of a breach that
              materially affects your information, we will notify you and applicable regulators as
              required by law.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">9. Contact</H2>
            <Text className="text-textMuted">
              Privacy questions and rights requests:{" "}
              <a className="text-primary underline" href="mailto:privacy@vrcrides.com">
                privacy@vrcrides.com
              </a>
              . Postal and DPO contact details to be added before launch.
            </Text>
          </section>

          <section className="space-y-3">
            <H2 className="text-2xl">10. Changes to this policy</H2>
            <Text className="text-textMuted">
              We may update this policy as our service evolves. Material changes will be announced
              in-app and via email at least 14 days before they take effect.
            </Text>
          </section>
        </Container>
      </Section>
    </PublicLayout>
  );
}
