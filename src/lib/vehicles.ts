import { apiGet } from "@/lib/api";
import type { VehicleCardVM, VehiclePublic } from "@/types/vehicle";

interface VehiclesQuery {
  city?: string;
  startDate?: string;
  endDate?: string;
}

interface PaginatedResponse<T> {
  results?: T[];
}

function normalizeVehicle(vehicle: VehiclePublic): VehiclePublic {
  const normalizedActive = vehicle.active ?? vehicle.is_active ?? false;
  return {
    ...vehicle,
    active: normalizedActive,
    is_active: normalizedActive,
  };
}

function toVehicleArray(
  payload: VehiclePublic[] | PaginatedResponse<VehiclePublic>,
): VehiclePublic[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  return Array.isArray(payload.results) ? payload.results : [];
}

export async function getVehicleById(id: string): Promise<VehiclePublic | null> {
  try {
    const response = await apiGet<VehiclePublic>(`/api/vehicles/${id}/`);
    return normalizeVehicle(response.data);
  } catch {
    return null;
  }
}

export async function listVehicles(params?: VehiclesQuery): Promise<VehiclePublic[]> {
  const searchParams = new URLSearchParams();
  if (params?.city) {
    searchParams.set("city", params.city);
  }
  if (params?.startDate) {
    searchParams.set("start_date", params.startDate);
  }
  if (params?.endDate) {
    searchParams.set("end_date", params.endDate);
  }

  const path = searchParams.toString() ? `/api/vehicles/?${searchParams}` : "/api/vehicles/";
  try {
    const response = await apiGet<VehiclePublic[] | PaginatedResponse<VehiclePublic>>(path);
    return toVehicleArray(response.data).map(normalizeVehicle);
  } catch {
    return [];
  }
}

export function toVehicleCardVM(vehicle: VehiclePublic): VehicleCardVM {
  const location = `${vehicle.city ?? "—"}${vehicle.state ? `, ${vehicle.state}` : ""}`;
  const tags = [vehicle.category, vehicle.capacity ? `${vehicle.capacity} seats` : null].filter(
    Boolean,
  ) as string[];

  return {
    id: vehicle.id,
    title: vehicle.name ?? "Vintage Ride",
    location,
    priceText: "Pricing available soon",
    tags: tags.length > 0 ? tags : ["Vintage"],
  };
}
