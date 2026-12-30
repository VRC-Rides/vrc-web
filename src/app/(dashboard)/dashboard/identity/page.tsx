"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type FormEvent } from "react";

import { FileInput, FormError, Select } from "@/components/common/Fields";
import { Loading, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { localDate, sentence } from "@/lib/format";
import { safeNextPath } from "@/lib/safe-next";
import { identity, type DriverLicence, type OwnerVerification } from "@/lib/vrc";

function useOptional<T>(loader: () => Promise<{ data: T }>) {
  return useLoad(async () => {
    try {
      return await loader();
    } catch (err) {
      if ((err as { status?: number }).status === 404) return { data: null as T | null };
      throw err;
    }
  });
}

function OwnerVerificationCard(): JSX.Element {
  const { data, loading, reload } = useOptional<OwnerVerification | null>(() =>
    identity.myVerification(),
  );
  const { busy, error, run } = useAction();
  if (loading) return <Loading />;
  const resubmit = data?.status === "rejected";

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (
      await run(() =>
        resubmit ? identity.resubmitVerification(fd) : identity.submitVerification(fd),
      )
    )
      await reload();
  }

  return (
    <Card className="space-y-fl-s">
      <div className="flex items-center justify-between">
        <h2 className="t-card">Owner verification</h2>
        {data ? <StatusBadge status={data.status} /> : null}
      </div>
      <p className="text-textMuted text-sm">
        Needed to list cars or sell. Upload a government photo ID and proof that you own the car
        (title or registration).
      </p>
      {data?.status === "pending" ? (
        <Notice>
          Submitted {localDate(data.submitted_at)}. An admin usually reviews within 2 business days.
        </Notice>
      ) : null}
      {data?.status === "approved" ? <Notice tone="success">You&apos;re verified.</Notice> : null}
      {resubmit ? (
        <Notice tone="warning">
          Not approved: {sentence(data?.rejection_reason)} Upload new documents below.
        </Notice>
      ) : null}
      {!data || resubmit ? (
        <form
          onSubmit={submit}
          className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]"
        >
          {!resubmit ? (
            <>
              <Input label="Legal name" name="legal_name" required />
              <Select label="ID type" name="document_type" defaultValue="drivers_license">
                <option value="drivers_license">Driver&apos;s license</option>
                <option value="passport">Passport</option>
                <option value="state_id">State / provincial ID</option>
              </Select>
              <Input
                label="ID number"
                name="document_number"
                required
                helperText="Stored privately; only the last 4 characters are shown."
              />
              <div />
            </>
          ) : null}
          <FileInput label="Photo ID" name="id_document" required personalDocument />
          <FileInput
            label="Proof of ownership (title or registration)"
            name="ownership_document"
            required={!resubmit}
            personalDocument
          />
          <FormError message={error} />
          <div className="col-span-full">
            <Button type="submit" loading={busy}>
              {resubmit ? "Resubmit" : "Submit for review"}
            </Button>
          </div>
        </form>
      ) : null}
    </Card>
  );
}

function LicenceCard(): JSX.Element {
  const { data, loading, reload } = useOptional<DriverLicence | null>(() => identity.myLicence());
  const { busy, error, run } = useAction();
  if (loading) return <Loading />;
  const resubmit = data?.status === "rejected";

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (await run(() => (resubmit ? identity.resubmitLicence(fd) : identity.submitLicence(fd))))
      await reload();
  }

  return (
    <Card className="space-y-fl-s">
      <div className="flex items-center justify-between">
        <h2 className="t-card">Driver&apos;s license</h2>
        {data ? <StatusBadge status={data.status} /> : null}
      </div>
      <p className="text-textMuted text-sm">
        Needed to drive a self-drive car yourself. You must meet the car&apos;s minimum age on the
        pickup day and your driver&apos;s license must be valid through the return date.
      </p>
      {data && !resubmit ? (
        <p className="text-sm">
          {data.legal_name}, {data.license_number_masked}, {data.issuing_region},{" "}
          {data.issuing_country}, expires {localDate(data.expiry_date)}
        </p>
      ) : null}
      {resubmit ? (
        <Notice tone="warning">
          Not approved: {sentence(data?.rejection_reason)} Correct the details and resubmit.
        </Notice>
      ) : null}
      {!data || resubmit ? (
        <form
          onSubmit={submit}
          className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]"
        >
          <Input label="Name on driver's license" name="legal_name" required />
          <Input label="Driver's license number" name="license_number" required />
          <Select label="Issuing country" name="issuing_country" defaultValue="US">
            <option value="US">United States</option>
            <option value="CA">Canada</option>
          </Select>
          <Input
            label="Issuing state / province"
            name="issuing_region"
            placeholder="ID, ON…"
            required
          />
          <Input label="Expiry date" name="expiry_date" type="date" required />
          <Input label="Date of birth" name="date_of_birth" type="date" required />
          <FileInput
            label="Front of driver's license"
            name="front_image"
            accept="image/jpeg,image/png,image/webp,image/heic"
            required
            personalDocument
          />
          <FileInput
            label="Back of driver's license"
            name="back_image"
            accept="image/jpeg,image/png,image/webp,image/heic"
            personalDocument
          />
          <FormError message={error} />
          <div className="col-span-full">
            <Button type="submit" loading={busy}>
              {resubmit ? "Resubmit" : "Submit license"}
            </Button>
          </div>
        </form>
      ) : null}
    </Card>
  );
}

function whatNext(
  license: DriverLicence | null | undefined,
  owner: OwnerVerification | null | undefined,
): string[] {
  const lines: string[] = [];
  if (!license) lines.push("To pay for a self-drive car, add your driver's license.");
  else if (license.status === "pending")
    lines.push("Your driver's license is being checked. We will email you.");
  else if (license.status === "rejected")
    lines.push("Your driver's license was not approved. Send it again below.");
  if (!owner) lines.push("To rent out or sell a car, send your ID and proof of ownership.");
  else if (owner.status === "pending")
    lines.push("Your ID and proof of ownership are being checked. We will email you.");
  else if (owner.status === "rejected")
    lines.push("Your ID and proof of ownership were not approved. Send them again below.");
  return lines;
}

function IdentityContent(): JSX.Element {
  const next = useSearchParams().get("next");
  const license = useOptional<DriverLicence | null>(() => identity.myLicence());
  const owner = useOptional<OwnerVerification | null>(() => identity.myVerification());
  const lines = license.loading || owner.loading ? [] : whatNext(license.data, owner.data);
  const safeNext = safeNextPath(next);
  return (
    <div className="space-y-fl-m max-w-3xl">
      <PageTitle
        title="Driver's license"
        subtitle="Documents are stored privately and seen only by you and VRC Rides admins."
      />
      {safeNext ? (
        <Link className="link text-sm" href={safeNext}>
          ← Back to checkout
        </Link>
      ) : null}
      {lines.length ? (
        <Notice tone="warning">
          <div data-testid="identity-next" className="space-y-1">
            {lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
        </Notice>
      ) : !license.loading && !owner.loading ? (
        <Notice tone="success">Nothing needed. Your documents are approved.</Notice>
      ) : null}
      <LicenceCard />
      <OwnerVerificationCard />
    </div>
  );
}

export default function IdentityPage(): JSX.Element {
  return (
    <Suspense fallback={<Loading />}>
      <IdentityContent />
    </Suspense>
  );
}
