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
            <H2>Sign in</H2>
            <Muted>Sign in to manage your bookings, list your ride, or access the dashboard.</Muted>
          </CardHeader>
          <CardBody>
            <LoginForm />
          </CardBody>
        </Card>
      </Container>
    </PublicLayout>
  );
}
