"use client";

import { useRouter } from "next/navigation";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import { useAuth } from "@/providers/AuthProvider";

export function DashboardHeaderActions(): JSX.Element {
  const router = useRouter();
  const { logout, loading } = useAuth();

  const onLogout = async (): Promise<void> => {
    await logout();
    router.replace(ROUTES.LOGIN);
  };

  return (
    <div className="flex items-center gap-2">
      <ThemeToggle />
      <Button variant="secondary" size="sm" loading={loading} onClick={onLogout}>
        Log out
      </Button>
    </div>
  );
}
