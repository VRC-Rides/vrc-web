"use client";

import { Suspense } from "react";

import { HistoryTable } from "@/components/admin/HistoryTable";
import { FilterBar, Pager, useListParams } from "@/components/admin/parts";
import { Select } from "@/components/common/Fields";
import { Async, ListSkeleton, PageTitle } from "@/components/common/States";
import { Input } from "@/components/ui/Input";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";

const OBJECTS = [
  ["user", "People"],
  ["vehicle", "Cars"],
  ["salelisting", "Sale listings"],
  ["booking", "Bookings"],
  ["payment", "Payments"],
];

function History(): JSX.Element {
  const { params, set } = useListParams({
    action: "",
    actor: "",
    object_type: "",
    object_id: "",
    sort: "-when",
    page: "1",
  });
  const { data, loading, error, reload } = useLoad(
    () => adminApi.history(params),
    [params.action, params.actor, params.object_type, params.object_id, params.sort, params.page],
  );
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="History"
        subtitle="Every change an admin made, with the reason. This list is read only."
      />
      <FilterBar>
        <Input
          label="What"
          placeholder="For example suspend"
          defaultValue={params.action}
          onChange={(e) => set({ action: e.target.value })}
        />
        <Input
          label="Who"
          placeholder="Name or email"
          defaultValue={params.actor}
          onChange={(e) => set({ actor: e.target.value })}
        />
        <Select
          label="On"
          value={params.object_type}
          onChange={(e) => set({ object_type: e.target.value })}
        >
          <option value="">Anything</option>
          {OBJECTS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
        <Input
          label="Number"
          defaultValue={params.object_id}
          onChange={(e) => set({ object_id: e.target.value })}
        />
        <Select label="Order" value={params.sort} onChange={(e) => set({ sort: e.target.value })}>
          <option value="-when">Newest first</option>
          <option value="when">Oldest first</option>
        </Select>
      </FilterBar>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) => (
          <>
            <HistoryTable rows={d.results} />
            <Pager page={d.page} pages={d.pages} count={d.count} onPage={(p) => set({ page: p })} />
          </>
        )}
      </Async>
    </div>
  );
}

export default function HistoryPage(): JSX.Element {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <History />
    </Suspense>
  );
}
