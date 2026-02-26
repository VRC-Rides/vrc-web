import Link from "next/link";
import Image from "next/image";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Typography";
import { getVehiclePlaceholderImage } from "@/lib/vehicle-media";
import type { VehicleCardVM } from "@/types/vehicle";

interface VehicleCardProps {
  vehicle: VehicleCardVM;
}

export function VehicleCard({ vehicle }: VehicleCardProps): JSX.Element {
  const imageSrc = getVehiclePlaceholderImage(vehicle.tags[0]);

  return (
    <Card className="flex h-full flex-col gap-4 p-4">
      <div className="bg-muted border-border relative aspect-[16/10] overflow-hidden rounded-lg border">
        <Image
          src={imageSrc}
          alt={vehicle.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
        />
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
        <Link href={`/vehicles/${vehicle.id}`} className="block">
          <Button className="w-full">View</Button>
        </Link>
      </div>
    </Card>
  );
}
