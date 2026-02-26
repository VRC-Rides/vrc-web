"use client";

import { useAuth } from "@/providers/AuthProvider";

import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H3, Muted, Text } from "@/components/ui/Typography";

export function ProfilePanel(): JSX.Element {
  const { user, loading } = useAuth();

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <H3>Profile</H3>
        {user?.role ? <Badge variant="default">{user.role}</Badge> : null}
      </CardHeader>
      <CardBody>
        {loading ? <Muted>Loading profile...</Muted> : null}
        {!loading && !user ? <Muted>Not authenticated.</Muted> : null}
        {!loading && user ? (
          <div className="space-y-1">
            <Text>{user.email}</Text>
            <Muted>Role: {user.role}</Muted>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
