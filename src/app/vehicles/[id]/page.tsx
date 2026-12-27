import type { Metadata } from "next";

import { CarDetailView } from "@/components/car/CarDetailView";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { serverGet } from "@/lib/server-api";
import type { Vehicle } from "@/lib/vrc";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const car = await serverGet<Vehicle>(`/api/vehicles/${id}/`, 60);
  if (!car) return { title: "Car not found" };
  return {
    title: `Rent a ${car.year} ${car.make} ${car.model} in ${car.city}`,
    description:
      car.description?.slice(0, 160) || `Rent this ${car.era} ${car.make} from its owner.`,
  };
}

export default async function VehiclePage({ params, searchParams }: Props): Promise<JSX.Element> {
  const { id } = await params;
  const sp = await searchParams;
  const one = (v: string | string[] | undefined): string | undefined =>
    typeof v === "string" ? v : undefined;
  return (
    <PublicLayout>
      <CarDetailView
        id={id}
        from={one(sp.from)}
        dates={{ start: one(sp.start_date), end: one(sp.end_date) }}
      />
    </PublicLayout>
  );
}
