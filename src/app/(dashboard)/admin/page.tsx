import { ProfilePanel } from "@/components/common/ProfilePanel";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, Muted } from "@/components/ui/Typography";

export default function AdminDashboardPage(): JSX.Element {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <H2>Admin Dashboard</H2>
        </CardHeader>
        <CardBody>
          <Muted>Placeholder page. Admin controls and moderation tools come later.</Muted>
        </CardBody>
      </Card>
      <ProfilePanel />
    </div>
  );
}
