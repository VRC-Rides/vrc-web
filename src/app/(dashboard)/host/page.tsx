import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted } from "@/components/ui/Typography";

export default function HostDashboardPage(): JSX.Element {
  return (
    <Card>
      <CardHeader>
        <H2>Host Dashboard</H2>
      </CardHeader>
      <CardBody>
        <Muted>Placeholder page. Host management features will be added next.</Muted>
      </CardBody>
    </Card>
  );
}
