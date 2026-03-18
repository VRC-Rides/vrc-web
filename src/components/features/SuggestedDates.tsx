"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { ROUTES } from "@/lib/constants";
import { getAvailableSlots, type AvailableSlot } from "@/lib/vehicles";
import { Muted, Text } from "@/components/ui/Typography";

interface SuggestedDatesProps {
  vehicleId: string | number;
  after?: string;
  slotDays?: number;
  limit?: number;
}

function formatRange(slot: AvailableSlot): string {
  const from = new Date(slot.start_date);
  const to = new Date(slot.end_date);
  return `${from.toLocaleDateString()} – ${to.toLocaleDateString()}`;
}

export function SuggestedDates({
  vehicleId,
  after,
  slotDays = 3,
  limit = 5,
}: SuggestedDatesProps): JSX.Element | null {
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAvailableSlots(vehicleId, {
        after: after ?? new Date().toISOString().slice(0, 10),
        slot_days: slotDays,
        limit,
      });
      setSlots(list);
    } catch {
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }, [vehicleId, after, slotDays, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-2">
      <Text className="text-sm font-medium">Suggested available periods</Text>
      {loading ? (
        <Muted className="text-xs">Loading…</Muted>
      ) : slots.length === 0 ? (
        <Muted className="text-xs">
          No suggested periods in the next 90 days, or vehicle may be fully booked.
        </Muted>
      ) : (
        <>
          <Muted className="text-xs">
            This vehicle is free for these date ranges. Pick one to pre-fill your request.
          </Muted>
          <ul className="flex flex-wrap gap-2">
            {slots.map((slot) => {
              const href = `${ROUTES.BOOKING_REQUEST}?vehicleId=${encodeURIComponent(String(vehicleId))}&from=${slot.start_date}&to=${slot.end_date}`;
              return (
                <li key={`${slot.start_date}-${slot.end_date}`}>
                  <Link
                    href={href}
                    className="bg-muted hover:bg-primary/10 text-primary inline-block rounded-md px-3 py-1.5 text-sm transition-colors"
                  >
                    {formatRange(slot)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
