import { lookOr404 } from "@/app/design/looks";
import { CarDetailView } from "@/components/car/CarDetailView";
import { PublicLayout } from "@/components/layout/PublicLayout";

export default async function DesignCar({
  params,
}: {
  params: Promise<{ look: string; id: string }>;
}): Promise<JSX.Element> {
  const { look: raw, id } = await params;
  const look = lookOr404(raw);
  return (
    <PublicLayout look={look}>
      <CarDetailView id={id} carHrefBase={`/design/${look}/car`} />
    </PublicLayout>
  );
}
