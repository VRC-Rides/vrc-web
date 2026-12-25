import type { Metadata } from "next";

import { AccountSettings } from "@/components/features/AccountSettings";

export const metadata: Metadata = { title: "Account settings" };

export default function SettingsPage(): JSX.Element {
  return <AccountSettings />;
}
