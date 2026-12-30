"use client";

import Link from "next/link";
import { Suspense } from "react";

import { useConsole } from "@/components/admin/AdminShell";
import { DataTable, FilterBar, Pager, ReasonAction, useListParams } from "@/components/admin/parts";
import { Select } from "@/components/common/Fields";
import { Async, Empty, ListSkeleton, PageTitle } from "@/components/common/States";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { money } from "@/lib/format";

function Cars(): JSX.Element {
  const { reload: reloadMenu } = useConsole();
  const { params, set } = useListParams({ q: "", state: "", sort: "-created", page: "1" });
  const { data, loading, error, reload } = useLoad(
    () => adminApi.cars(params),
    [params.q, params.state, params.sort, params.page],
  );
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="Cars"
        subtitle="Every car on the site. A hidden car cannot be found or booked, and its owner is told why."
      />
      <FilterBar>
        <Input
          label="Search"
          type="search"
          placeholder="Make, model, city or owner email"
          defaultValue={params.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <Select label="Show" value={params.state} onChange={(e) => set({ state: e.target.value })}>
          <option value="">All cars</option>
          <option value="hidden">Hidden</option>
          <option value="listed">Listed</option>
          <option value="draft">Drafts</option>
        </Select>
      </FilterBar>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          d.results.length === 0 ? (
            <Empty message="No cars match." />
          ) : (
            <>
              <DataTable
                label="Cars"
                rows={d.results}
                rowKey={(c) => c.id}
                rowHref={(c) => `/vehicles/${c.id}`}
                sort={params.sort}
                onSort={(s) => set({ sort: s })}
                columns={[
                  { key: "name", label: "Car", sort: "name", render: (c) => c.name },
                  {
                    key: "owner",
                    label: "Owner",
                    render: (c) =>
                      c.owner_id ? (
                        <Link className="link" href={`/admin/people/${c.owner_id}`}>
                          {c.owner}
                        </Link>
                      ) : (
                        c.owner
                      ),
                  },
                  { key: "city", label: "City", render: (c) => c.city },
                  {
                    key: "rate",
                    label: "Daily rate",
                    sort: "rate",
                    render: (c) => money(c.daily_rate, c.currency),
                  },
                  {
                    key: "state",
                    label: "State",
                    render: (c) => (
                      <span>
                        <Badge variant={c.state === "hidden" ? "warning" : "default"}>
                          {c.state === "hidden"
                            ? "Hidden"
                            : c.state === "listed"
                              ? "Listed"
                              : c.state === "draft"
                                ? "Draft"
                                : "Off"}
                        </Badge>
                        {c.state === "hidden" && c.hidden_reason ? (
                          <span className="text-textMuted block text-sm">{c.hidden_reason}</span>
                        ) : null}
                        {c.owner_suspended ? (
                          <span className="text-textMuted block text-sm">Owner suspended</span>
                        ) : null}
                      </span>
                    ),
                  },
                  {
                    key: "act",
                    label: "Action",
                    render: (c) =>
                      c.state === "hidden" ? (
                        <ReasonAction
                          label="Restore"
                          confirmLabel="Restore this car"
                          variant="secondary"
                          onSubmit={async (r) => {
                            await adminApi.carAction(c.id, "restore", r);
                            await reload();
                            reloadMenu();
                          }}
                        />
                      ) : (
                        <ReasonAction
                          label="Hide"
                          confirmLabel="Hide this car"
                          triggerVariant="ghost"
                          variant="danger"
                          prompt="Reason for hiding (the owner is told; kept in the history)"
                          onSubmit={async (r) => {
                            await adminApi.carAction(c.id, "hide", r);
                            await reload();
                            reloadMenu();
                          }}
                        />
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

export default function CarsPage(): JSX.Element {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <Cars />
    </Suspense>
  );
}
