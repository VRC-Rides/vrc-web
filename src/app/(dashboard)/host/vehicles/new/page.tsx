"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listMyOrganizations } from "@/lib/organizations";
import { createVehicle } from "@/lib/vehicles";
import type { Organization } from "@/lib/organizations";
import type { VehicleCreatePayload } from "@/types/vehicle";

export default function HostVehicleNewPage(): JSX.Element {
  const router = useRouter();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<VehicleCreatePayload>({
    organization: 0,
    name: "",
    category: "classic",
    city: "",
    state: "",
    registration_number: "",
    capacity: 4,
    is_active: true,
  });

  useEffect(() => {
    let active = true;
    listMyOrganizations()
      .then((list) => {
        if (active) {
          setOrgs(list);
          if (list.length > 0 && form.organization === 0) {
            setForm((f) => ({ ...f, organization: list[0].id }));
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (form.organization === 0 || !form.name.trim() || !form.registration_number.trim()) {
        setError("Organization, name and registration number are required.");
        return;
      }
      setSubmitting(true);
      try {
        await createVehicle(form);
        router.push(ROUTES.HOST_VEHICLES);
      } catch (err: unknown) {
        setError((err as { message?: string })?.message ?? "Failed to create vehicle.");
      } finally {
        setSubmitting(false);
      }
    },
    [form, router],
  );

  if (loading) {
    return (
      <Card>
        <CardBody>
          <Muted>Loading...</Muted>
        </CardBody>
      </Card>
    );
  }

  if (orgs.length === 0) {
    return (
      <Card>
        <CardBody>
          <Text className="text-danger">
            You have no organization. Create one when signing up as host.
          </Text>
          <Link href={ROUTES.HOST_DASHBOARD}>
            <Button className="mt-3">Back to dashboard</Button>
          </Link>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <H2>Add vehicle</H2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} className="max-w-md space-y-4">
            {error && <p className="text-danger text-sm">{error}</p>}
            <div>
              <label className="mb-1 block text-sm font-medium">Organization</label>
              <select
                className="border-border bg-bg w-full rounded border px-3 py-2"
                value={form.organization}
                onChange={(e) => setForm((f) => ({ ...f, organization: Number(e.target.value) }))}
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Name</label>
              <input
                type="text"
                className="border-border bg-bg w-full rounded border px-3 py-2"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Category</label>
              <select
                className="border-border bg-bg w-full rounded border px-3 py-2"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                <option value="classic">Classic</option>
                <option value="vintage">Vintage</option>
                <option value="retro">Retro</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">City</label>
                <input
                  type="text"
                  className="border-border bg-bg w-full rounded border px-3 py-2"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">State</label>
                <input
                  type="text"
                  className="border-border bg-bg w-full rounded border px-3 py-2"
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Registration number</label>
              <input
                type="text"
                className="border-border bg-bg w-full rounded border px-3 py-2"
                value={form.registration_number}
                onChange={(e) => setForm((f) => ({ ...f, registration_number: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Capacity (seats)</label>
              <input
                type="number"
                min={1}
                className="border-border bg-bg w-full rounded border px-3 py-2"
                value={form.capacity}
                onChange={(e) => setForm((f) => ({ ...f, capacity: Number(e.target.value) || 1 }))}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={form.is_active ?? true}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              />
              <label htmlFor="is_active" className="text-sm">
                Active (visible in listings)
              </label>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating…" : "Create vehicle"}
              </Button>
              <Link href={ROUTES.HOST_VEHICLES}>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
