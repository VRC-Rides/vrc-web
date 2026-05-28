import { apiGet, apiPost } from "@/lib/api";

export interface OrgPayoutSettings {
  id: number;
  organization: number;
  stripe_account_id: string;
  stripe_charges_enabled: boolean;
  stripe_payouts_enabled: boolean;
  stripe_details_submitted: boolean;
  razorpay_account_id: string;
  preferred_currency: string;
  updated_at: string;
}

export interface ConnectOnboardingLink {
  url: string;
  expires_at: number | null;
  stripe_account_id: string;
}

/** Read current payout state for an org. */
export async function getOrgPayoutSettings(
  organizationId: number | string,
): Promise<OrgPayoutSettings> {
  const res = await apiGet<OrgPayoutSettings>(`/api/org-payouts/${organizationId}/`);
  return res.data;
}

/** Start (or refresh) Stripe Connect onboarding. Returns a hosted URL the
 *  host should be redirected to. */
export async function startStripeConnect(
  organizationId: number | string,
  opts: { returnUrl: string; refreshUrl: string },
): Promise<ConnectOnboardingLink> {
  const res = await apiPost<ConnectOnboardingLink>(
    `/api/org-payouts/${organizationId}/connect_onboarding/`,
    { return_url: opts.returnUrl, refresh_url: opts.refreshUrl },
  );
  return res.data;
}

/** Register the Razorpay fund_account_id the host got from Razorpay's dashboard. */
export async function setRazorpayAccount(
  organizationId: number | string,
  razorpayAccountId: string,
): Promise<OrgPayoutSettings> {
  const res = await apiPost<OrgPayoutSettings>(
    `/api/org-payouts/${organizationId}/razorpay_account/`,
    { razorpay_account_id: razorpayAccountId },
  );
  return res.data;
}
