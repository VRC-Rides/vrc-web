"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listMyOrganizations } from "@/lib/organizations";
import { deleteVehicle, listVehicles } from "@/lib/vehicles";
import type { VehiclePublic } from "@/types/vehicle";

export default function HostVehiclesPage(): JSX.Element {
  const [vehicles, setVehicles] = useState<VehiclePublic[]>([]);
  const [orgIds, setOrgIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [orgList, vehicleList] = await Promise.all([listMyOrganizations(), listVehicles()]);
      setOrgIds(new Set(orgList.map((o) => o.id)));
      const mine = vehicleList.filter(
        (v) => v.organization != null && orgList.some((o) => o.id === v.organization),
      );
      setVehicles(mine);
    } catch {
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async (id: string | number) => {
    if (!confirm("Delete this vehicle? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await deleteVehicle(id);
      await load();
    } catch {
      // Error surfaced by api
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardBody>
            <Muted>Loading your vehicles...</Muted>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <H2>My vehicles</H2>
          <Link href={ROUTES.HOST_VEHICLES_NEW}>
            <Button size="sm">Add vehicle</Button>
          </Link>
        </CardHeader>
        <CardBody>
          <Muted>Manage your listed vehicles. Edit or deactivate as needed.</Muted>
        </CardBody>
      </Card>

      {vehicles.length === 0 ? (
        <Card>
          <CardBody>
            <Muted>You have no vehicles yet.</Muted>
            <Link href={ROUTES.HOST_VEHICLES_NEW}>
              <Button className="mt-3">Add your first vehicle</Button>
            </Link>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {vehicles.map((v) => (
            <Card key={String(v.id)}>
              <CardBody className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Text className="font-medium">{v.name ?? "Unnamed"}</Text>
                  <Muted className="text-sm">
                    {v.city ?? "—"}
                    {v.state ? `, ${v.state}` : ""} · {v.category ?? "—"} ·{" "}
                    {v.registration_number ?? "—"}
                  </Muted>
                </div>
                <div className="flex gap-2">
                  <Link href={`/host/vehicles/${v.id}/edit`}>
                    <Button size="sm" variant="secondary">
                      Edit
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDelete(v.id)}
                    disabled={deletingId !== null}
                  >
                    {deletingId === v.id ? "Deleting…" : "Delete"}
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
