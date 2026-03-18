import { apiGet, apiPatch, apiPost } from "@/lib/api";

export interface KYCProfile {
  id: number;
  user: number;
  user_email: string;
  document_type: string;
  document_number: string;
  status: "pending" | "approved" | "rejected";
  submitted_at: string;
  reviewed_at: string | null;
}

export async function listKYCProfiles(): Promise<KYCProfile[]> {
  const res = await apiGet<KYCProfile[] | { results: KYCProfile[] }>("/api/kyc/");
  return Array.isArray(res.data) ? res.data : (res.data.results ?? []);
}

export async function approveKYC(id: number): Promise<KYCProfile> {
  const res = await apiPost<KYCProfile>(`/api/kyc/${id}/approve/`);
  return res.data;
}

export async function denyKYC(id: number): Promise<KYCProfile> {
  const res = await apiPost<KYCProfile>(`/api/kyc/${id}/deny/`);
  return res.data;
}
