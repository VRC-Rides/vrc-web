"use client";

import Link from "next/link";
import { useState } from "react";

import { useConsole } from "@/components/admin/AdminShell";
import { DataTable, ReasonAction, Section } from "@/components/admin/parts";
import { FormError, TextArea } from "@/components/common/Fields";
import { Async, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { localDate } from "@/lib/format";
import { useAuth } from "@/providers/AuthProvider";

function AddAdmin({ onAdded }: { onAdded: () => void }): JSX.Element {
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  return (
    <div className="max-w-xl space-y-3">
      <p className="text-textMuted text-sm">
        The person must already have an account. They log in with their own email and password, and
        set up the second step on first use.
      </p>
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <TextArea
        label="Reason (kept in the history)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <FormError message={error} />
      <Button
        size="sm"
        loading={busy}
        disabled={!email.trim() || !reason.trim()}
        onClick={async () => {
          if (
            await run(async () => {
              await adminApi.addAdmin(email.trim(), reason.trim());
            })
          ) {
            setEmail("");
            setReason("");
            onAdded();
          }
        }}
      >
        Add admin
      </Button>
    </div>
  );
}

export default function TeamPage(): JSX.Element {
  const { user } = useAuth();
  const { counts } = useConsole();
  // The signed-in user says it; the console counts are only the fallback for older replies.
  const isSuper = user?.is_super_admin ?? counts?.is_super_admin;
  const { data, loading, error, reload } = useLoad(() => adminApi.team(), [isSuper]);
  if (user && !isSuper)
    return (
      <div>
        <PageTitle title="Admin team" />
        <p>Only a super admin can manage the admin team.</p>
      </div>
    );
  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="Admin team"
        subtitle="Who can use this console. Only super admins see this page."
      />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(team) => (
          <DataTable
            label="Admin team"
            rows={team}
            rowKey={(a) => a.id}
            rowHref={(a) => `/admin/people/${a.id}`}
            columns={[
              { key: "name", label: "Name", render: (a) => a.name },
              { key: "email", label: "Email", render: (a) => a.email },
              {
                key: "role",
                label: "Role",
                render: (a) => (a.is_super_admin ? "Super admin" : "Admin"),
              },
              {
                key: "mfa",
                label: "Second step",
                render: (a) => (a.mfa_enrolled ? "Set up" : "Not set up"),
              },
              { key: "since", label: "Joined", render: (a) => localDate(a.created_at) },
              {
                key: "act",
                label: "Action",
                render: (a) =>
                  a.id === user?.id ? (
                    <span className="text-textMuted">You</span>
                  ) : (
                    <ReasonAction
                      label="Remove"
                      confirmLabel="Remove this admin"
                      variant="danger"
                      onSubmit={async (r) => {
                        await adminApi.revokeAdmin(a.id, r);
                        await reload();
                      }}
                    />
                  ),
              },
            ]}
          />
        )}
      </Async>
      <Section title="Add an admin">
        <AddAdmin onAdded={() => void reload()} />
      </Section>
      <p className="text-sm">
        <Link className="link" href="/admin/history?object_type=user">
          See the history of changes to people
        </Link>
      </p>
    </div>
  );
}
