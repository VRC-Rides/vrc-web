import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { H1, Muted, Text } from "@/components/ui/Typography";

export default function HomePage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-14">
        <Card>
          <CardHeader>
            <H1>VRCRides Marketplace</H1>
            <Muted>Foundation build complete. Feature modules come next.</Muted>
          </CardHeader>
          <CardBody>
            <Text>Public homepage placeholder for SEO content and conversion funnels.</Text>
          </CardBody>
        </Card>
      </Container>
    </PublicLayout>
  );
}
