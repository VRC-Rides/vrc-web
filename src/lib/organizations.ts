import { apiGet } from "@/lib/api";

export interface Organization {
  id: number;
  name: string;
  is_verified: boolean;
  created_at: string;
}

export async function listMyOrganizations(): Promise<Organization[]> {
  const res = await apiGet<Organization[] | { results: Organization[] }>("/api/organizations/");
  return Array.isArray(res.data) ? res.data : (res.data.results ?? []);
}
