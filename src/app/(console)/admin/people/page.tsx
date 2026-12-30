"use client";

import { Suspense } from "react";

import { DataTable, FilterBar, Pager, useListParams } from "@/components/admin/parts";
import { Select } from "@/components/common/Fields";
import { Async, Empty, ListSkeleton, PageTitle } from "@/components/common/States";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { localDate } from "@/lib/format";

function People(): JSX.Element {
  const { params, set } = useListParams({ q: "", state: "", sort: "-created", page: "1" });
  const { data, loading, error, reload } = useLoad(
    () => adminApi.people(params),
    [params.q, params.state, params.sort, params.page],
  );
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="People"
        subtitle="Everyone with an account. Open a person for their trips, cars and history."
      />
      <FilterBar>
        <Input
          label="Search"
          type="search"
          placeholder="Name or email"
          defaultValue={params.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <Select label="Show" value={params.state} onChange={(e) => set({ state: e.target.value })}>
          <option value="">Everyone</option>
          <option value="suspended">Suspended</option>
          <option value="admins">Admins</option>
          <option value="owners">Owners</option>
          <option value="renters">Renters</option>
          <option value="email_stopped">Email stopped</option>
        </Select>
      </FilterBar>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          d.results.length === 0 ? (
            <Empty message="Nobody matches." />
          ) : (
            <>
              <DataTable
                label="People"
                rows={d.results}
                rowKey={(p) => p.id}
                rowHref={(p) => `/admin/people/${p.id}`}
                sort={params.sort}
                onSort={(s) => set({ sort: s })}
                columns={[
                  { key: "name", label: "Name", sort: "name", render: (p) => p.name },
                  { key: "email", label: "Email", sort: "email", render: (p) => p.email },
                  { key: "country", label: "Country", render: (p) => p.country },
                  { key: "trips", label: "Trips", sort: "trips", render: (p) => p.trips ?? 0 },
                  { key: "cars", label: "Cars", render: (p) => p.cars ?? 0 },
                  {
                    key: "created",
                    label: "Joined",
                    sort: "created",
                    render: (p) => localDate(p.created_at),
                  },
                  {
                    key: "state",
                    label: "State",
                    render: (p) =>
                      p.suspended ? (
                        <Badge variant="danger">Suspended</Badge>
                      ) : p.email_stopped ? (
                        <Badge variant="warning">Email stopped</Badge>
                      ) : p.is_admin ? (
                        <Badge>Admin</Badge>
                      ) : (
                        "Active"
                      ),
                  },
                ]}
              />
              <Pager
                page={d.page}
                pages={d.pages}
                count={d.count}
                onPage={(p) => set({ page: p })}
              />
            </>
          )
        }
      </Async>
    </div>
  );
}

export default function PeoplePage(): JSX.Element {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <People />
    </Suspense>
  );
}
