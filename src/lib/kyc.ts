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

/** Submit my own KYC profile (host-side). Backend enforces user=request.user. */
export async function submitMyKYC(payload: {
  document_type: string;
  document_number: string;
}): Promise<KYCProfile> {
  const res = await apiPost<KYCProfile>("/api/kyc/", payload);
  return res.data;
}

/** Fetch the requester's own KYC profile, or null if none submitted yet. */
export async function getMyKYC(): Promise<KYCProfile | null> {
  try {
    const res = await apiGet<KYCProfile>("/api/kyc/me/");
    return res.data;
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (status === 404) return null;
    throw err;
  }
}
