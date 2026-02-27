import Link from "next/link";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { H2, Lead, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";

export const metadata = {
  title: "Sign up",
  description: "Create an account to book rides or become a host on VRC Rides.",
};

export default function SignupPage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-14">
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <H2>Sign up</H2>
            <Muted>Create an account to book rides or list your vehicle as a host.</Muted>
          </CardHeader>
          <CardBody className="space-y-6">
            <Lead className="text-textMuted text-base">
              New to VRC Rides? Contact us to request an account. Once you have an account, you can
              sign in to book rides or apply to list your vintage vehicle as a host.
            </Lead>
            <Text className="text-textMuted text-sm">
              Already have an account? Sign in to access your dashboard.
            </Text>
            <div className="flex flex-wrap gap-3">
              <Link href={ROUTES.CONTACT}>
                <Button size="lg">Contact us to sign up</Button>
              </Link>
              <Link href={ROUTES.LOGIN}>
                <Button variant="secondary" size="lg">
                  I already have an account
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      </Container>
    </PublicLayout>
  );
}
