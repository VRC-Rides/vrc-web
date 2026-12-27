import Link from "next/link";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { ContactForm } from "@/components/marketing/ContactForm";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/lib/constants";

export const metadata = {
  title: "Contact",
  description:
    "Questions about renting, listing, buying or selling a classic car? Send us a message.",
};

export default function ContactPage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="section-y gap-fl-xl grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="measure">
          <h1 className="t-h1">Contact us</h1>
          <p className="t-lead text-textMuted mt-fl-s">
            Questions about renting, listing, buying or selling? Send us a message and we&apos;ll
            reply by email.
          </p>

          <h2 className="t-h3 mt-fl-xl">Quick answers</h2>
          <p className="text-textMuted mt-2">
            Booking and payment, cancellations and refunds, listing a car and selling one are all
            explained in{" "}
            <Link href={ROUTES.HELP} className="link font-normal">
              Help &amp; how it works
            </Link>
            .
          </p>

          <h2 className="t-h3 mt-fl-xl">About a booking?</h2>
          <p className="text-textMuted mt-2">
            The fastest way to reach the owner or renter is the message thread on your booking,
            under{" "}
            <Link href={ROUTES.DASHBOARD} className="link font-normal">
              your dashboard
            </Link>
            . To report a member, listing or message, use Report next to it.
          </p>
        </div>
        <div>
          <ContactForm />
        </div>
      </Container>
    </PublicLayout>
  );
}
