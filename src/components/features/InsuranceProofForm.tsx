"use client";

import { useState, type FormEvent } from "react";

import { FileInput, FormError } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { bookings, errorMessage } from "@/lib/vrc";

/** Renter uploads proof of their own insurance for one booking. */
export function InsuranceProofForm({
  bookingId,
  onDone,
}: {
  bookingId: number;
  onDone: () => void;
}): JSX.Element {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await bookings.uploadInsurance(bookingId, new FormData(e.currentTarget));
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-fl-s">
      <p className="text-sm">
        This car&apos;s owner has no checked policy on file for your dates, so add proof of your own
        insurance. Check with your insurer that it covers driving a rented car; many policies may
        not. An admin may review it. VRC Rides does not provide insurance.
      </p>
      <Input label="Insurer" name="provider_name" required />
      <Input label="Policy number" name="policy_number" />
      <FileInput
        label="Insurance card or policy document"
        name="proof_document"
        required
        personalDocument
      />
      <FormError message={error} />
      <Button type="submit" loading={busy}>
        Upload proof
      </Button>
    </form>
  );
}
