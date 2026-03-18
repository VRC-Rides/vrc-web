import { apiDelete, apiGet, apiPatch, apiPost, apiPostFormData } from "@/lib/api";
import type {
  VehicleCardVM,
  VehicleCreatePayload,
  VehicleImageVM,
  VehiclePublic,
} from "@/types/vehicle";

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

  const firstImage = vehicle.images?.[0];
  return {
    id: String(vehicle.id),
    title: vehicle.name ?? "Vintage Ride",
    location,
    priceText: "Pricing available soon",
    tags: tags.length > 0 ? tags : ["Vintage"],
    imageUrl: firstImage?.url ?? null,
  };
}

export async function createVehicle(payload: VehicleCreatePayload): Promise<VehiclePublic> {
  const res = await apiPost<VehiclePublic, VehicleCreatePayload>("/api/vehicles/", payload);
  return res.data;
}

export async function updateVehicle(
  id: number | string,
  payload: Partial<VehicleCreatePayload>,
): Promise<VehiclePublic> {
  const res = await apiPatch<VehiclePublic, Partial<VehicleCreatePayload>>(
    `/api/vehicles/${id}/`,
    payload,
  );
  return res.data;
}

export async function deleteVehicle(id: number | string): Promise<void> {
  await apiDelete(`/api/vehicles/${id}/`);
}

export async function addVehicleImage(
  vehicleId: number | string,
  file: File,
): Promise<VehicleImageVM> {
  const formData = new FormData();
  formData.set("image", file);
  const res = await apiPostFormData<VehicleImageVM>(
    `/api/vehicles/${vehicleId}/add_image/`,
    formData,
  );
  return res.data;
}

export async function removeVehicleImage(
  vehicleId: number | string,
  imageId: number,
): Promise<void> {
  await apiPost<Record<string, never>>(`/api/vehicles/${vehicleId}/images/${imageId}/remove/`, {});
}

export interface AvailableSlot {
  start_date: string;
  end_date: string;
}

export async function getAvailableSlots(
  vehicleId: number | string,
  params?: { after?: string; slot_days?: number; limit?: number },
): Promise<AvailableSlot[]> {
  const search = new URLSearchParams();
  if (params?.after) search.set("after", params.after);
  if (params?.slot_days != null) search.set("slot_days", String(params.slot_days));
  if (params?.limit != null) search.set("limit", String(params.limit));
  const qs = search.toString();
  const path = qs
    ? `/api/vehicles/${vehicleId}/available_slots/?${qs}`
    : `/api/vehicles/${vehicleId}/available_slots/`;
  const res = await apiGet<AvailableSlot[]>(path);
  return Array.isArray(res.data) ? res.data : [];
}
