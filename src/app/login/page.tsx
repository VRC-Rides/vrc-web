import { PublicLayout } from "@/components/layout/PublicLayout";
import { LoginForm } from "@/components/common/LoginForm";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { H2, Muted } from "@/components/ui/Typography";

export default function LoginPage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-14">
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <H2>Login</H2>
            <Muted>Secure cookie-based sign in for VRCRides dashboard access.</Muted>
          </CardHeader>
          <CardBody>
            <LoginForm />
          </CardBody>
        </Card>
      </Container>
    </PublicLayout>
  );
}
