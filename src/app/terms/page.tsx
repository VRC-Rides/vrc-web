import { LegalPage } from "@/components/layout/LegalPage";

export const metadata = {
  title: "Terms of Service",
  description: "The terms for renting, listing, buying and selling on VRC Rides.",
};

export default function TermsPage(): JSX.Element {
  return (
    <LegalPage
      title="Terms of Service"
      lead="The rules for renting, listing, buying and selling collector cars on VRC Rides."
      updated="December 2026"
    >
      <section>
        <h2>1. Who we are and where we operate</h2>
        <p>
          VRC Rides is an online marketplace that connects owners of vintage, classic and retro cars
          with people who want to rent or buy them. We operate in the United States and Canada. We
          are not a rental company, dealer, broker or insurer, and we do not own the cars listed.
        </p>
      </section>
      <section>
        <h2>2. Your account</h2>
        <ul>
          <li>You must be at least 18 and able to form a binding contract where you live.</li>
          <li>
            One account lets you rent, list cars, sell and buy. Keep your login secure; you are
            responsible for activity on your account.
          </li>
          <li>
            Information you give us must be accurate, including identity, driver&apos;s license and
            ownership documents.
          </li>
        </ul>
      </section>
      <section>
        <h2>3. Renting a car</h2>
        <ul>
          <li>
            Prices are set by each owner and charged in the car&apos;s local currency (USD for US
            cars, CAD for Canadian cars).
          </li>
          <li>
            Instant-book cars need no owner approval: your card is charged when you book, or once
            your driver&apos;s license is checked. For a request car, we hold the total on your card
            and charge it only when the owner approves; if it is refused or not answered in time,
            the hold is released.
          </li>
          <li>
            Instant-book cars are pre-approved by the owner. For request-to-book cars the owner has
            24 hours to accept, and never after pickup.
          </li>
          <li>
            If you drive the car yourself, you need an approved driver&apos;s license valid through
            the return date and must meet the car&apos;s minimum age on the pickup day.
          </li>
          <li>
            Each booking must have insurance on record: either the owner&apos;s policy, once an
            admin has checked the document, or proof of your own. We check that a document is on
            file, not what it covers. A policy may not cover rentals: owners and renters must each
            check with their insurer before the trip. VRC Rides does not provide insurance.
          </li>
          <li>
            An owner may require a refundable security deposit. It is authorized on your card about
            24 hours before pickup and released after a clean return. If a damage claim is approved,
            some or all of it may be captured.
          </li>
          <li>
            Return the car on time and in the condition you received it. Record check-in and
            check-out photos in the app.
          </li>
        </ul>
      </section>
      <section>
        <h2>4. Cancellations and refunds</h2>
        <ul>
          <li>
            If your booking is refused or not answered in time, the card hold is released and you
            are not charged.
          </li>
          <li>Flexible policy: full refund until 24 hours before pickup, then 50%.</li>
          <li>
            Strict policy: full refund until 7 days before pickup, 50% until 48 hours before, then
            no refund.
          </li>
          <li>No refund after pickup under either policy.</li>
          <li>If the owner or VRC Rides cancels, you receive a full refund.</li>
          <li>
            The exact refund is shown before you confirm a cancellation. Refunds go back to the
            original payment method.
          </li>
        </ul>
      </section>
      <section>
        <h2>5. Listing a car for rent</h2>
        <ul>
          <li>
            You must own the car (or be authorized to rent it out) and pass identity and ownership
            verification.
          </li>
          <li>
            You set the daily rate, optional weekend rate, minimum days, deposit and cancellation
            policy.
          </li>
          <li>
            VRC Rides keeps a commission (currently 15%) from each rental. Payouts are sent through
            Stripe 24 hours after the trip is completed, and may be paused while a dispute or damage
            claim is open.
          </li>
          <li>
            You are responsible for the car&apos;s roadworthiness, registration, any required
            permits, and taxes on your income.
          </li>
        </ul>
      </section>
      <section>
        <h2>6. Buying and selling</h2>
        <p>
          Sale listings connect buyers and sellers. VRC Rides does not take payment, hold escrow,
          inspect cars or transfer title, and charges no listing fee. When a seller accepts an
          offer, both parties see each other&apos;s contact details and complete the sale
          themselves. Verify the title, VIN and condition before paying, and use a secure payment
          method.
        </p>
      </section>
      <section>
        <h2>7. Conduct</h2>
        <ul>
          <li>Do not ask for or make rental payments outside VRC Rides.</li>
          <li>
            No misleading listings, harassment, discrimination or fraud. Use the Report button if
            something is wrong.
          </li>
          <li>We may remove listings or suspend accounts that break these terms.</li>
        </ul>
      </section>
      <section>
        <h2>8. Payments</h2>
        <p>
          Payments and payouts are processed by Stripe. Card details are handled by Stripe and are
          not stored by VRC Rides.
        </p>
      </section>
      <section>
        <h2>9. Disputes and liability</h2>
        <p>
          Damage and other trip disputes are first reviewed by VRC Rides using the check-in/out
          records, photos and messages. To the extent allowed by law, VRC Rides is not liable for
          the condition of cars, the conduct of members, or losses arising from a rental or sale
          between members. Nothing in these terms limits rights you have under consumer protection
          laws where you live.
        </p>
      </section>
      <section>
        <h2>10. Changes and contact</h2>
        <p>
          We may update these terms and will tell you about material changes. Questions: use the
          Contact page.
        </p>
      </section>
    </LegalPage>
  );
}
