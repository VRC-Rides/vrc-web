"use client";

import { useRouter } from "next/navigation";

import { useAuth } from "@/providers/AuthProvider";

import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { H3, Muted, Text } from "@/components/ui/Typography";

export function ProfilePanel(): JSX.Element {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const onLogout = async (): Promise<void> => {
    await logout();
    router.replace(ROUTES.LOGIN);
  };

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <H3>Signed in</H3>
      </CardHeader>
      <CardBody className="space-y-3">
        {loading ? <Muted>Loading account...</Muted> : null}
        {!loading && !user ? <Muted>Not authenticated.</Muted> : null}
        {!loading && user ? (
          <div className="space-y-2">
            <Text>Email: {user.email}</Text>
            <Text>Role: {user.role}</Text>
            <Text>Country: {user.country}</Text>
            {user.organizations.length > 0 ? (
              <Text>Organizations: {user.organizations.length}</Text>
            ) : (
              <Muted>No organizations assigned.</Muted>
            )}
            <Button className="w-full sm:w-auto" variant="secondary" onClick={onLogout}>
              Logout
            </Button>
          </div>
        ) : null}
        {!loading && !user ? (
          <div className="pt-2">
            <Button
              className="w-full sm:w-auto"
              variant="secondary"
              onClick={() => router.replace(ROUTES.LOGIN)}
            >
              Go to login
            </Button>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
