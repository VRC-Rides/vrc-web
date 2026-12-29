import { LegalPage } from "@/components/layout/LegalPage";

export const metadata = {
  title: "Privacy Policy",
  description: "How VRC Rides collects, uses and protects personal information.",
};

export default function PrivacyPage(): JSX.Element {
  return (
    <LegalPage
      title="Privacy Policy"
      lead="What we collect, why, and the choices you have."
      updated="December 2026"
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Account details: name, email, phone (optional), country.</li>
          <li>
            Verification documents: government ID, proof of car ownership, driver&apos;s license
            details and images, insurance documents.
          </li>
          <li>Listings, bookings, offers, messages, reviews, and check-in/out photos.</li>
          <li>
            Messages you send through the contact form (your name, email and message), used only to
            reply to you and deleted with your account.
          </li>
          <li>
            Payment information is collected and stored by Stripe; we receive limited details such
            as the last four digits and payment status.
          </li>
          <li>
            Device and usage data (pages visited, errors) to keep the service working and secure. If
            you allow notifications in the app, a device token so we can send them.
          </li>
        </ul>
      </section>
      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To run bookings, payments, payouts, deposits, offers and messaging.</li>
          <li>To verify identity, ownership, licenses and insurance, and to prevent fraud.</li>
          <li>To resolve disputes and damage claims.</li>
          <li>
            To send service emails (booking updates, offers, saved-search alerts). You can turn off
            saved-search alerts at any time.
          </li>
        </ul>
      </section>
      <section>
        <h2>Who can see what</h2>
        <ul>
          <li>
            Public: your first name, rating, reviews, and your listings (without registration
            number, VIN beyond the last four characters, or exact address).
          </li>
          <li>
            The other party of a confirmed booking: the pickup address (renter) and contact email
            (owner). After an offer is accepted, buyer and seller see each other&apos;s name, email
            and phone.
          </li>
          <li>
            Verification documents and trip photos are stored privately and are visible only to you,
            the other party where relevant, and VRC Rides staff.
          </li>
          <li>
            Service providers: Stripe (payments and payouts), our hosting, email and
            error-monitoring providers, under contracts that limit their use of your data.
          </li>
        </ul>
      </section>
      <section>
        <h2>Retention and security</h2>
        <p>
          We keep information for as long as your account is open and as needed for legal, tax, and
          dispute purposes. Documents are kept in private storage with access controls.
        </p>
      </section>
      <section>
        <h2>Your rights</h2>
        <p>
          Depending on where you live (for example California under the CCPA/CPRA, or Canada under
          PIPEDA and provincial laws such as Quebec&apos;s Law 25), you may have the right to
          access, correct, delete or obtain a copy of your personal information, and to withdraw
          consent. We do not sell personal information. To make a request, use the Contact page.
        </p>
      </section>
      <section>
        <h2>Where data is processed</h2>
        <p>
          We operate in the United States and Canada. Your information may be processed in either
          country by us or our service providers.
        </p>
      </section>
    </LegalPage>
  );
}
