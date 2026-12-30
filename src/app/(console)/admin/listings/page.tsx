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

function Listings(): JSX.Element {
  const { reload: reloadMenu } = useConsole();
  const { params, set } = useListParams({ q: "", state: "", sort: "-created", page: "1" });
  const { data, loading, error, reload } = useLoad(
    () => adminApi.listings(params),
    [params.q, params.state, params.sort, params.page],
  );
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="Sale listings"
        subtitle="Cars for sale. A hidden listing cannot be found or offered on, and its owner is told why."
      />
      <FilterBar>
        <Input
          label="Search"
          type="search"
          placeholder="Make, model or owner email"
          defaultValue={params.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <Select label="Show" value={params.state} onChange={(e) => set({ state: e.target.value })}>
          <option value="">All listings</option>
          <option value="hidden">Hidden</option>
          <option value="active">Active</option>
          <option value="draft">Drafts</option>
          <option value="under_offer">Under offer</option>
          <option value="sold">Sold</option>
        </Select>
      </FilterBar>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          d.results.length === 0 ? (
            <Empty message="No listings match." />
          ) : (
            <>
              <DataTable
                label="Sale listings"
                rows={d.results}
                rowKey={(l) => l.id}
                rowHref={(l) => `/buy/${l.id}`}
                sort={params.sort}
                onSort={(s) => set({ sort: s })}
                columns={[
                  { key: "title", label: "Listing", render: (l) => l.title },
                  {
                    key: "owner",
                    label: "Owner",
                    render: (l) =>
                      l.owner_id ? (
                        <Link className="link" href={`/admin/people/${l.owner_id}`}>
                          {l.owner}
                        </Link>
                      ) : (
                        l.owner
                      ),
                  },
                  {
                    key: "price",
                    label: "Asking price",
                    sort: "price",
                    render: (l) => (l.asking_price ? money(l.asking_price, l.currency) : "Not set"),
                  },
                  {
                    key: "state",
                    label: "State",
                    render: (l) => (
                      <span>
                        <Badge variant={l.hidden ? "warning" : "default"}>
                          {l.hidden ? "Hidden" : l.status.replaceAll("_", " ")}
                        </Badge>
                        {l.hidden && l.hidden_reason ? (
                          <span className="text-textMuted block text-sm">{l.hidden_reason}</span>
                        ) : null}
                      </span>
                    ),
                  },
                  {
                    key: "act",
                    label: "Action",
                    render: (l) =>
                      l.hidden ? (
                        <ReasonAction
                          label="Restore"
                          confirmLabel="Restore this listing"
                          onSubmit={async (r) => {
                            await adminApi.listingAction(l.id, "restore", r);
                            await reload();
                            reloadMenu();
                          }}
                        />
                      ) : (
                        <ReasonAction
                          label="Hide"
                          confirmLabel="Hide this listing"
                          triggerVariant="ghost"
                          variant="danger"
                          prompt="Reason for hiding (the owner is told; kept in the history)"
                          onSubmit={async (r) => {
                            await adminApi.listingAction(l.id, "hide", r);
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

export default function ListingsPage(): JSX.Element {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <Listings />
    </Suspense>
  );
}
