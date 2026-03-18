"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted, Text } from "@/components/ui/Typography";
import { approveKYC, denyKYC, listKYCProfiles, type KYCProfile } from "@/lib/kyc";

function formatDate(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

export default function AdminKYCPage(): JSX.Element {
  const [profiles, setProfiles] = useState<KYCProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listKYCProfiles();
      setProfiles(list);
    } catch {
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleApprove = async (id: number) => {
    setActionId(id);
    try {
      await approveKYC(id);
      await load();
    } catch {
      // Error already surfaced by api
    } finally {
      setActionId(null);
    }
  };

  const handleDeny = async (id: number) => {
    setActionId(id);
    try {
      await denyKYC(id);
      await load();
    } catch {
      // Error already surfaced by api
    } finally {
      setActionId(null);
    }
  };

  const pending = profiles.filter((p) => p.status === "pending");
  const rest = profiles.filter((p) => p.status !== "pending");

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardBody>
            <Muted>Loading host profiles...</Muted>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <H2>Host approval (KYC)</H2>
        </CardHeader>
        <CardBody>
          <Muted>
            Review and approve or deny host KYC submissions. Approved hosts get verified
            organizations.
          </Muted>
        </CardBody>
      </Card>

      {pending.length > 0 && (
        <Card>
          <CardHeader>
            <Text className="font-semibold">Pending ({pending.length})</Text>
          </CardHeader>
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-border bg-muted/50 border-b">
                    <th className="p-3 text-left font-medium">Email</th>
                    <th className="p-3 text-left font-medium">Document</th>
                    <th className="p-3 text-left font-medium">Submitted</th>
                    <th className="p-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pending.map((p) => (
                    <tr key={p.id} className="border-border border-b last:border-0">
                      <td className="p-3">{p.user_email}</td>
                      <td className="p-3">
                        {p.document_type} — {p.document_number}
                      </td>
                      <td className="p-3">{formatDate(p.submitted_at)}</td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleDeny(p.id)}
                          disabled={actionId !== null}
                        >
                          Deny
                        </Button>
                        <Button
                          size="sm"
                          className="ml-2"
                          onClick={() => handleApprove(p.id)}
                          disabled={actionId !== null}
                        >
                          Approve
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}

      {rest.length > 0 && (
        <Card>
          <CardHeader>
            <Text className="font-semibold">Reviewed</Text>
          </CardHeader>
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-border bg-muted/50 border-b">
                    <th className="p-3 text-left font-medium">Email</th>
                    <th className="p-3 text-left font-medium">Document</th>
                    <th className="p-3 text-left font-medium">Status</th>
                    <th className="p-3 text-left font-medium">Reviewed</th>
                  </tr>
                </thead>
                <tbody>
                  {rest.map((p) => (
                    <tr key={p.id} className="border-border border-b last:border-0">
                      <td className="p-3">{p.user_email}</td>
                      <td className="p-3">
                        {p.document_type} — {p.document_number}
                      </td>
                      <td className="p-3">{p.status}</td>
                      <td className="p-3">{formatDate(p.reviewed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}

      {profiles.length === 0 && (
        <Card>
          <CardBody>
            <Muted>No KYC profiles yet.</Muted>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
