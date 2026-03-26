import Link from "next/link";
import Image from "next/image";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Typography";
import { getVehiclePlaceholderImage } from "@/lib/vehicle-media";
import type { VehicleCardVM } from "@/types/vehicle";

interface VehicleCardProps {
  vehicle: VehicleCardVM;
}

export function VehicleCard({ vehicle }: VehicleCardProps): JSX.Element {
  const placeholderSrc = getVehiclePlaceholderImage(vehicle.tags[0]);
  const imageSrc = vehicle.imageUrl ?? placeholderSrc;
  const href = `/vehicles/${vehicle.id}`;

  return (
    <Link href={href} className="block h-full">
      <Card className="border-border hover:border-primary/40 flex h-full flex-col gap-4 p-4">
        <div className="bg-muted border-border relative aspect-[16/10] overflow-hidden rounded-lg border">
          {vehicle.imageUrl ? (
            <img
              src={vehicle.imageUrl}
              alt={vehicle.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <Image
              src={placeholderSrc}
              alt={vehicle.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            />
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-text line-clamp-1 text-lg font-semibold">{vehicle.title}</h3>
          <Text className="text-textMuted text-sm">{vehicle.location}</Text>
        </div>

        <Text className="text-sm font-medium">{vehicle.priceText}</Text>

        <div className="flex flex-wrap gap-2">
          {vehicle.tags.map((tag) => (
            <Badge key={`${vehicle.id}-${tag}`}>{tag}</Badge>
          ))}
        </div>

        <div className="mt-auto">
          <span className="bg-primary hover:bg-primaryHover inline-flex w-full items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors">
            View
          </span>
        </div>
      </Card>
    </Link>
  );
}
