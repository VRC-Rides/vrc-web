import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/constants";

export const metadata = {
  title: "Sign up",
  description: "Create one account to rent, list, buy and sell collector cars.",
};

export default function SignupPage(): never {
  redirect(`${ROUTES.LOGIN}?mode=signup`);
}
