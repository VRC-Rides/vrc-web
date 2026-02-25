import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted } from "@/components/ui/Typography";

export default function CustomerDashboardPage(): JSX.Element {
  return (
    <Card>
      <CardHeader>
        <H2>Customer Dashboard</H2>
      </CardHeader>
      <CardBody>
        <Muted>Placeholder page. Customer features will be implemented in next phase.</Muted>
      </CardBody>
    </Card>
  );
}
