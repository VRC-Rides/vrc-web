import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { H2, Muted } from "@/components/ui/Typography";

export default function LoginPage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-14">
        <Card className="mx-auto max-w-md">
          <CardHeader>
            <H2>Login</H2>
            <Muted>Placeholder login page. Auth wiring is scaffolded for cookie JWT.</Muted>
          </CardHeader>
          <CardBody className="space-y-4">
            <Input label="Email" type="email" placeholder="you@example.com" />
            <Input label="Password" type="password" placeholder="********" />
            <Button className="w-full">Sign in</Button>
          </CardBody>
        </Card>
      </Container>
    </PublicLayout>
  );
}
