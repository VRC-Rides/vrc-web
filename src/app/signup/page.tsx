import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/constants";

export const metadata = {
  title: "Sign up",
  description: "Create an account to book rides or become a host on VRC Rides.",
};

export default function SignupPage(): never {
  redirect(`${ROUTES.LOGIN}?mode=signup`);
}
