import { apiGet } from "@/lib/api";
import type { Package } from "@/types/package";

interface PaginatedResponse<T> {
  results?: T[];
}

function toArray(payload: Package[] | PaginatedResponse<Package>): Package[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  return Array.isArray(payload.results) ? payload.results : [];
}

export async function listPackages(): Promise<Package[]> {
  try {
    const response = await apiGet<Package[] | PaginatedResponse<Package>>("/api/packages/");
    return toArray(response.data).filter((pkg) => pkg.is_active);
  } catch {
    return [];
  }
}
