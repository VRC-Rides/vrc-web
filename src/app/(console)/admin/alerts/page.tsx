"use client";

import Link from "next/link";
import { Suspense } from "react";

import { useConsole } from "@/components/admin/AdminShell";
import { FilterBar, Pager, useListParams } from "@/components/admin/parts";
import { Select } from "@/components/common/Fields";
import { Async, Empty, ListSkeleton, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { whenText } from "@/lib/adminFormat";

function Alerts(): JSX.Element {
  const { reload: reloadMenu } = useConsole();
  const { params, set } = useListParams({ state: "open", page: "1" });
  const { data, loading, error, reload } = useLoad(
    () => adminApi.alerts(params),
    [params.state, params.page],
  );
  const act = (id: number, verb: "read" | "done" | "reopen") => async (): Promise<void> => {
    await adminApi.alertAction(id, verb);
    await reload();
    reloadMenu();
  };
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="Alerts"
        subtitle="Things the site wants an admin to look at. The number in the top bar is the alerts not marked done."
      />
      <FilterBar>
        <Select label="Show" value={params.state} onChange={(e) => set({ state: e.target.value })}>
          <option value="open">Not done</option>
          <option value="done">Done</option>
          <option value="all">All</option>
        </Select>
      </FilterBar>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          d.results.length === 0 ? (
            <Empty
              message={
                params.state === "done"
                  ? "Nothing is marked done yet."
                  : "No alerts. Nothing needs you."
              }
            />
          ) : (
            <>
              <p className="text-textMuted text-sm" data-testid="alerts-open-count">
                {d.open_count} not done
              </p>
              <ul className="border-border border-t" data-testid="alert-list">
                {d.results.map((a) => (
                  <li
                    key={a.id}
                    className="border-border flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-b py-3"
                  >
                    <div className="min-w-0 flex-1 basis-72">
                      <p className={a.read ? "break-words" : "font-semibold break-words"}>
                        {a.what}
                      </p>
                      {a.body ? (
                        <p className="text-textMuted measure text-sm break-words">{a.body}</p>
                      ) : null}
                      <p className="text-textMuted text-sm">
                        {whenText(a.when)}
                        {a.gone || !a.link ? (
                          a.gone ? (
                            <>
                              {", "}
                              <span data-testid="alert-gone">This item no longer exists</span>
                            </>
                          ) : null
                        ) : (
                          <>
                            {", "}
                            <Link className="link" href={a.link.href}>
                              {a.link.label}
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!a.read && !a.done ? (
                        <Button size="sm" variant="ghost" onClick={act(a.id, "read")}>
                          Mark read
                        </Button>
                      ) : null}
                      {a.done ? (
                        <Button size="sm" variant="ghost" onClick={act(a.id, "reopen")}>
                          Reopen
                        </Button>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={act(a.id, "done")}>
                          Done
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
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

export default function AlertsPage(): JSX.Element {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <Alerts />
    </Suspense>
  );
}
