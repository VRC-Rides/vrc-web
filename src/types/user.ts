export type UserRole = "customer" | "host" | "host_staff" | "admin";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId?: string | null;
}
