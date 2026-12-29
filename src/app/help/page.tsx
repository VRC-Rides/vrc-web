import Link from "next/link";

import { LegalPage } from "@/components/layout/LegalPage";
import { ROUTES } from "@/lib/constants";

export const metadata = {
  title: "Help & how it works",
  description: "How renting, listing, buying and selling collector cars works on VRC Rides.",
};

export default function HelpPage(): JSX.Element {
  return (
    <LegalPage
      title="Help & how it works"
      lead="Renting, listing, buying and selling, with one account."
    >
      <section>
        <h2>Renting a car</h2>
        <ul>
          <li>Pick a car and dates. You see the full price, including any tax, before you book.</li>
          <li>
            You do not need an account to book. Add your details, documents and card in one visit.
            Instant-book cars are pre-approved by the owner; for request-to-book cars the owner
            answers within 24 hours.
          </li>
          <li>
            Instant-book cars need no owner approval: your card is charged when you book, or once
            your driver&apos;s license is checked. For a request car, we hold the total on your card
            and charge it only when the owner approves; if it is refused or not answered in time,
            the hold is released.
          </li>
          <li>
            Booked as a guest? Your trip page link came by email.{" "}
            <Link className="link" href="/trip">
              Lost your trip link?
            </Link>
          </li>
          <li>
            Driving it yourself? Add your driver&apos;s license when you book. It must be approved,
            valid through the return date, and you must meet the car&apos;s minimum age.
          </li>
          <li>
            Every booking needs insurance on record: the owner&apos;s policy, once an admin has
            checked the document, or proof of your own insurance at checkout. A policy may not cover
            rentals, so check with the insurer before you drive. VRC Rides does not provide
            insurance.
          </li>
          <li>
            Some cars have a refundable deposit, held on your card about 24 hours before pickup and
            released after a clean return.
          </li>
          <li>
            At pickup and return, both of you record the mileage, fuel and photos in the booking.
          </li>
        </ul>
      </section>
      <section>
        <h2>Cancellation policies</h2>
        <ul>
          <li>
            If your booking is refused or not answered in time, the card hold is released and you
            are not charged.
          </li>
          <li>Flexible: full refund until 24 hours before pickup, then 50%.</li>
          <li>Strict: full refund until 7 days before, 50% until 48 hours before, then none.</li>
          <li>
            No refund after pickup. If the owner cancels, you get a full refund. You always see the
            exact refund before you confirm.
          </li>
        </ul>
      </section>
      <section>
        <h2>Listing your car</h2>
        <ul>
          <li>
            Use{" "}
            <Link className="link" href={ROUTES.MY_CARS_NEW}>
              List my car
            </Link>
            : details, location, your own daily and weekend price, minimum days, deposit and policy.
          </li>
          <li>
            Your car goes live when your identity and ownership are approved, Stripe payouts are set
            up, it has a price and at least one photo.
          </li>
          <li>
            Add your insurance policy on the car&apos;s page so renters don&apos;t need to upload
            their own. Check with your insurer that it covers renting the car out: many policies do
            not.
          </li>
          <li>
            VRC Rides keeps 15% of the rental price. Your payout is sent 24 hours after the trip is
            completed.
          </li>
          <li>
            Something damaged? Open a damage claim within 48 hours of the return. Your payout and
            the deposit are paused while an admin reviews it.
          </li>
        </ul>
      </section>
      <section>
        <h2>Buying and selling</h2>
        <ul>
          <li>
            List a car for sale for free. Buyers make offers; you can accept, decline or counter.
          </li>
          <li>
            When an offer is accepted, the listing is marked under offer, rentals of that car pause,
            and you both see each other&apos;s contact details.
          </li>
          <li>
            VRC Rides does not handle payment, escrow or title transfer: buyer and seller complete
            the sale themselves. Check the title and VIN, meet somewhere safe, and use a secure
            payment method.
          </li>
          <li>A car can&apos;t be marked sold while it still has upcoming rental bookings.</li>
        </ul>
      </section>
      <section>
        <h2>Staying safe</h2>
        <ul>
          <li>Keep rental payments and messages on VRC Rides.</li>
          <li>
            Use Report on any message, listing or member that seems wrong, and Block to stop
            messages.
          </li>
        </ul>
        <p>
          Still stuck?{" "}
          <Link className="link" href={ROUTES.CONTACT}>
            Contact us
          </Link>
          .
        </p>
      </section>
    </LegalPage>
  );
}
