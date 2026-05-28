"use client";

import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
import { getMyKYC, submitMyKYC, type KYCProfile } from "@/lib/kyc";

const DOC_TYPES = [
  { value: "passport", label: "Passport" },
  { value: "drivers_license", label: "Driver's License" },
  { value: "aadhaar", label: "Aadhaar (IN)" },
  { value: "national_id", label: "National ID" },
] as const;

function StatusBadge({ status }: { status: KYCProfile["status"] }): JSX.Element {
  const variant: Record<KYCProfile["status"], "success" | "danger" | "warning"> = {
    approved: "success",
    rejected: "danger",
    pending: "warning",
  };
  return <Badge variant={variant[status]}>{status.toUpperCase()}</Badge>;
}

export default function HostKYCPage(): JSX.Element {
  const [existing, setExisting] = useState<KYCProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [documentType, setDocumentType] = useState<string>(DOC_TYPES[0].value);
  const [documentNumber, setDocumentNumber] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const profile = await getMyKYC();
        setExisting(profile);
      } catch (err: unknown) {
        const msg = (err as { message?: string })?.message ?? "Failed to load KYC profile.";
        setError(msg);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleSubmit(): Promise<void> {
    if (!documentNumber.trim()) {
      setError("Please enter your document number.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const profile = await submitMyKYC({
        document_type: documentType,
        document_number: documentNumber.trim(),
      });
      setExisting(profile);
      setDocumentNumber("");
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Submission failed.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Section>
      <Container className="max-w-2xl space-y-4">
        <header className="space-y-1">
          <H1 className="text-3xl">Identity verification (KYC)</H1>
          <Muted>
            Before you can list vehicles, our team needs to verify your identity. Submit your
            document below; an admin will review within 1–2 business days.
          </Muted>
        </header>

        {loading ? (
          <Card>
            <Text className="text-textMuted">Loading…</Text>
          </Card>
        ) : existing ? (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <H2 className="text-xl">Your submission</H2>
              <StatusBadge status={existing.status} />
            </div>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-textMuted">Document type</dt>
              <dd className="text-text">{existing.document_type}</dd>
              <dt className="text-textMuted">Document number</dt>
              <dd className="text-text">{existing.document_number}</dd>
              <dt className="text-textMuted">Submitted</dt>
              <dd className="text-text">{new Date(existing.submitted_at).toLocaleString()}</dd>
              {existing.reviewed_at ? (
                <>
                  <dt className="text-textMuted">Reviewed</dt>
                  <dd className="text-text">{new Date(existing.reviewed_at).toLocaleString()}</dd>
                </>
              ) : null}
            </dl>
            {existing.status === "rejected" ? (
              <Text className="text-danger text-sm">
                Your previous submission was rejected. Please contact support to re-submit.
              </Text>
            ) : null}
            {existing.status === "pending" ? (
              <Muted className="text-xs">
                Submitted documents are immutable. If something is wrong, contact support.
              </Muted>
            ) : null}
          </Card>
        ) : (
          <Card className="space-y-3">
            <H2 className="text-xl">Submit your document</H2>
            <div className="space-y-1.5">
              <label htmlFor="doc-type" className="text-text text-sm font-medium">
                Document type
              </label>
              <select
                id="doc-type"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="border-border bg-surface text-text focus-visible:ring-primary/50 w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
              >
                {DOC_TYPES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Document number"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="e.g. AB1234567"
              autoCapitalize="characters"
            />
            {error ? <Text className="text-danger text-sm">{error}</Text> : null}
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit for review"}
            </Button>
          </Card>
        )}
      </Container>
    </Section>
  );
}
