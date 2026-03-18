"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listMyOrganizations } from "@/lib/organizations";
import { addVehicleImage, getVehicleById, removeVehicleImage, updateVehicle } from "@/lib/vehicles";
import type { VehicleCreatePayload, VehicleImageVM } from "@/types/vehicle";

export default function HostVehicleEditPage(): JSX.Element {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [orgs, setOrgs] = useState<{ id: number; name: string }[]>([]);
  const [images, setImages] = useState<VehicleImageVM[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [imageAction, setImageAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<VehicleCreatePayload & { organization: number }>({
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
    Promise.all([listMyOrganizations(), getVehicleById(id)])
      .then(([orgList, vehicle]) => {
        if (!active) return;
        setOrgs(orgList);
        if (vehicle) {
          setForm({
            organization: (vehicle.organization as number) ?? orgList[0]?.id ?? 0,
            name: vehicle.name ?? "",
            category: vehicle.category ?? "classic",
            city: vehicle.city ?? "",
            state: vehicle.state ?? "",
            registration_number: vehicle.registration_number ?? "",
            capacity: vehicle.capacity ?? 4,
            is_active: vehicle.is_active ?? true,
          });
          setImages(vehicle.images ?? []);
        }
      })
      .catch(() => {
        if (active) setError("Vehicle not found or you cannot edit it.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (!form.name.trim() || !form.registration_number.trim()) {
        setError("Name and registration number are required.");
        return;
      }
      setSubmitting(true);
      try {
        await updateVehicle(id, {
          organization: form.organization,
          name: form.name,
          category: form.category,
          city: form.city,
          state: form.state,
          registration_number: form.registration_number,
          capacity: form.capacity,
          is_active: form.is_active,
        });
        router.push(ROUTES.HOST_VEHICLES);
      } catch (err: unknown) {
        setError((err as { message?: string })?.message ?? "Failed to update vehicle.");
      } finally {
        setSubmitting(false);
      }
    },
    [form, id, router],
  );

  const refreshVehicle = useCallback(async () => {
    const vehicle = await getVehicleById(id);
    if (vehicle) setImages(vehicle.images ?? []);
  }, [id]);

  const handleAddImage = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImageAction("add");
      setError(null);
      try {
        await addVehicleImage(id, file);
        await refreshVehicle();
      } catch (err: unknown) {
        setError((err as { message?: string })?.message ?? "Failed to add image.");
      } finally {
        setImageAction(null);
        e.target.value = "";
      }
    },
    [id, refreshVehicle],
  );

  const handleRemoveImage = useCallback(
    async (imageId: number) => {
      setImageAction(`del-${imageId}`);
      setError(null);
      try {
        await removeVehicleImage(id, imageId);
        await refreshVehicle();
      } catch (err: unknown) {
        setError((err as { message?: string })?.message ?? "Failed to remove image.");
      } finally {
        setImageAction(null);
      }
    },
    [id, refreshVehicle],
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

  if (error && !form.name) {
    return (
      <Card>
        <CardBody>
          <Text className="text-danger">{error}</Text>
          <Link href={ROUTES.HOST_VEHICLES}>
            <Button className="mt-3">Back to vehicles</Button>
          </Link>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <H2>Edit vehicle</H2>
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
                {submitting ? "Saving…" : "Save"}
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

      <Card>
        <CardHeader>
          <H2 className="text-lg">Images</H2>
        </CardHeader>
        <CardBody className="space-y-4">
          {images.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {images.map((img) => (
                <div key={img.id} className="relative">
                  <div className="border-border bg-muted h-24 w-32 overflow-hidden rounded border">
                    {img.url ? (
                      <img src={img.url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-textMuted flex h-full items-center justify-center text-xs">
                        No preview
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="absolute -top-1 -right-1"
                    onClick={() => handleRemoveImage(img.id)}
                    disabled={imageAction !== null}
                  >
                    ×
                  </Button>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAddImage}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={imageAction !== null}
            >
              {imageAction === "add" ? "Uploading…" : "Add image"}
            </Button>
            <Muted className="text-xs">JPEG, PNG, etc.</Muted>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
