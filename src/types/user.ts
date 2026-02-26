export type UserRole = "admin" | "customer" | "host_staff";

export interface OrganizationMembership {
  organization_id: string;
  organization_name: string;
  member_role: "owner" | "manager" | "staff";
}

export interface UserMe {
  id: string;
  email: string;
  role: UserRole;
  country: "US" | "IN";
  organizations: OrganizationMembership[];
}
