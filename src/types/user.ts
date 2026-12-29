/** One account rents, lists, sells and buys. Only "admin" is a role. */
export type UserRole = "admin" | "member";

export interface OrganizationMembership {
  organization_id: number;
  organization_name: string;
  is_verified: boolean;
  country: "US" | "CA";
  member_role: "owner" | "manager" | "staff";
}

export interface UserMe {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  role: UserRole;
  is_admin: boolean;
  is_owner: boolean;
  country: "US" | "CA";
  organizations: OrganizationMembership[];
  /** False until the email link is used. Missing on older API versions (treated as verified). */
  email_verified?: boolean;
  /** Set only for accounts that existed before verification; they keep access until then. */
  email_verification_deadline?: string | null;
  /** Sent with the signed-in user; the site also learns it from a refused call (403, "suspended"). */
  suspended?: boolean;
  suspended_text?: string;
  is_super_admin?: boolean;
}
