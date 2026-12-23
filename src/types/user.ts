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
}
