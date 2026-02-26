"use client";

import type { BookingFiltersState } from "@/types/booking";
import { Input } from "@/components/ui/Input";
import { Card, CardBody } from "@/components/ui/Card";
import { Muted } from "@/components/ui/Typography";

const STATUS_OPTIONS: { value: BookingFiltersState["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "cancelled", label: "Cancelled" },
];

const SORT_OPTIONS: { value: BookingFiltersState["sort"]; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const inputClass =
  "border-border bg-surface text-text focus-visible:ring-primary/50 h-10 w-full rounded-md border px-3 text-sm transition outline-none focus-visible:ring-2";

export interface BookingFiltersProps {
  filters: BookingFiltersState;
  onFiltersChange: (filters: BookingFiltersState) => void;
  showDateRange?: boolean;
}

export function BookingFilters({
  filters,
  onFiltersChange,
  showDateRange = true,
}: BookingFiltersProps): JSX.Element {
  function update(partial: Partial<BookingFiltersState>): void {
    onFiltersChange({ ...filters, ...partial });
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label htmlFor="filter-status" className="text-text text-sm font-medium">
              Status
            </label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => update({ status: e.target.value as BookingFiltersState["status"] })}
              className={inputClass}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
            <label htmlFor="filter-sort" className="text-text text-sm font-medium">
              Sort
            </label>
            <select
              id="filter-sort"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value as BookingFiltersState["sort"] })}
              className={inputClass}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="filter-search"
            type="search"
            placeholder="Search by booking ID, vehicle, package..."
            value={filters.query}
            onChange={(e) => update({ query: e.target.value })}
            aria-label="Search bookings"
            className={inputClass}
          />
          {showDateRange ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label htmlFor="filter-from" className="text-text text-sm font-medium">
                  From date
                </label>
                <input
                  id="filter-from"
                  type="date"
                  value={filters.from ?? ""}
                  onChange={(e) => update({ from: e.target.value || undefined })}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="filter-to" className="text-text text-sm font-medium">
                  To date
                </label>
                <input
                  id="filter-to"
                  type="date"
                  value={filters.to ?? ""}
                  onChange={(e) => update({ to: e.target.value || undefined })}
                  className={inputClass}
                />
              </div>
            </div>
          ) : null}
        </div>
        {(filters.query || filters.from || filters.to) && (
          <Muted className="text-xs">
            Filters applied client-side. Query params ready for backend.
          </Muted>
        )}
      </CardBody>
    </Card>
  );
}
