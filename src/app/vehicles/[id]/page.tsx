import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CarDetailView } from "@/components/car/CarDetailView";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { photosOf } from "@/lib/photos";
import { serverGetResult } from "@/lib/server-api";
import type { Vehicle } from "@/lib/vrc";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { data: car, notFound: missing } = await serverGetResult<Vehicle>(
    `/api/vehicles/${id}/`,
    60,
  );
  if (missing) notFound(); // search engines get a real 404 (metadata is resolved before the page streams)
  if (!car) return { title: "Car not found" };
  const title = `Rent a ${car.year} ${car.make} ${car.model} in ${car.city}`;
  const description =
    car.description?.slice(0, 160) || `Rent this ${car.era} ${car.make} from its owner.`;
  const photo = photosOf(car.images)[0]?.large;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: photo ? [{ url: photo }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: photo ? [photo] : undefined,
    },
  };
}

export default async function VehiclePage({ params, searchParams }: Props): Promise<JSX.Element> {
  const { id } = await params;
  // A real 404 when the car doesn't exist (not when the API is only busy: the page then says so).
  if ((await serverGetResult<Vehicle>(`/api/vehicles/${id}/`, 60)).notFound) notFound();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined): string | undefined =>
    typeof v === "string" ? v : undefined;
  return (
    <PublicLayout>
      <CarDetailView
        id={id}
        from={one(sp.from)}
        dates={{
          start: one(sp.start_date),
          end: one(sp.end_date),
          startTime: one(sp.start_time),
          endTime: one(sp.end_time),
        }}
      />
    </PublicLayout>
  );
}
