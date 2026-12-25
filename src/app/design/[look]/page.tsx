import { lookOr404 } from "@/app/design/looks";
import { HomeView } from "@/components/home/HomeView";
import { PublicLayout } from "@/components/layout/PublicLayout";

export default async function DesignHome({
  params,
}: {
  params: Promise<{ look: string }>;
}): Promise<JSX.Element> {
  const look = lookOr404((await params).look);
  return (
    <PublicLayout look={look}>
      <HomeView carHrefBase={`/design/${look}/car`} />
    </PublicLayout>
  );
}
