"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { ListingForm, listingPayload, type ListingDraft } from "@/components/features/ListingForm";
import { OfferItem } from "@/components/features/OfferItem";
import { PhotoManager } from "@/components/features/PhotoManager";
import { FileInput, FormError, Select } from "@/components/common/Fields";
import { Async, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { localDate } from "@/lib/format";
import { market, privateFileUrl, type OwnerSaleListing } from "@/lib/vrc";

function Documents({ id }: { id: number }): JSX.Element {
  const { data, reload } = useLoad(() => market.documents(id), [id]);
  const { busy, error, run } = useAction();
  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    if (await run(() => market.addDocument(id, fd))) {
      form.reset();
      await reload();
    }
  }
  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Private documents</h2>
      <p className="text-textMuted text-sm">
        Title, inspection report, receipts. Shared only with the buyer whose offer you accept.
      </p>
      <ul className="space-y-1 text-sm">
        {data?.map((d) => (
          <li key={d.id}>
            <a
              className="text-primary underline"
              target="_blank"
              rel="noreferrer"
              href={privateFileUrl(`/api/sale-listings/${id}/documents/${d.id}/file/`)}
            >
              {d.label || d.kind}
            </a>{" "}
            · {localDate(d.created_at)}
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <Select label="Type" name="kind" defaultValue="title">
          <option value="title">Title</option>
          <option value="inspection">Inspection report</option>
          <option value="service">Service records</option>
          <option value="other">Other</option>
        </Select>
        <Input label="Label (optional)" name="label" />
        <FileInput label="File" name="file" required />
        <FormError message={error} />
        <Button type="submit" loading={busy}>
          Upload
        </Button>
      </form>
    </Card>
  );
}

export default function ManageListingPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload, setData } = useLoad(
    () => market.get(id) as Promise<{ data: OwnerSaleListing }>,
    [id],
  );
  const offers = useLoad(() => market.listingOffers(Number(id)), [id]);
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const action = useAction();
  const save = useAction();

  const run = (name: "publish" | "withdraw" | "reopen" | "mark_sold") =>
    action.run(async () => {
      const res = await market.action(Number(id), name);
      setData(res.data);
      await offers.reload();
    });

  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(l) => (
        <div className="space-y-5">
          <PageTitle
            title={l.title}
            subtitle={l.status === "draft" ? "Draft: not visible to buyers yet." : undefined}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={l.status} />
                {l.status !== "draft" ? (
                  <Link href={`/buy/${l.id}`}>
                    <Button size="sm" variant="secondary">
                      View public page
                    </Button>
                  </Link>
                ) : null}
              </div>
            }
          />
          <Card className="space-y-3">
            {["draft", "withdrawn"].includes(l.status) ? (
              <>
                {l.publish_issues.length ? (
                  <Notice tone="warning">Before publishing: {l.publish_issues.join("; ")}.</Notice>
                ) : null}
                <Button
                  loading={action.busy}
                  disabled={l.publish_issues.length > 0}
                  onClick={() => run("publish")}
                >
                  Publish
                </Button>
              </>
            ) : null}
            {l.status === "under_offer" ? (
              <Notice>
                You accepted an offer. Rentals of the linked car are paused. Mark it sold when the
                deal is done, or reopen it if it falls through.
              </Notice>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {["active", "under_offer"].includes(l.status) ? (
                <Button loading={action.busy} onClick={() => run("mark_sold")}>
                  Mark as sold
                </Button>
              ) : null}
              {l.status === "under_offer" ? (
                <Button variant="secondary" loading={action.busy} onClick={() => run("reopen")}>
                  Deal fell through: reopen
                </Button>
              ) : null}
              {["draft", "active", "under_offer"].includes(l.status) ? (
                <Button variant="ghost" loading={action.busy} onClick={() => run("withdraw")}>
                  Withdraw listing
                </Button>
              ) : null}
            </div>
            <FormError message={action.error} />
          </Card>
          <section className="space-y-3">
            <h2 className="font-semibold">Offers</h2>
            {offers.data?.length ? (
              offers.data.map((o) => (
                <OfferItem
                  key={o.id}
                  offer={o}
                  onChange={() => {
                    void offers.reload();
                    void reload();
                  }}
                />
              ))
            ) : (
              <p className="text-textMuted text-sm">No offers yet.</p>
            )}
          </section>
          <Card className="space-y-3">
            <h2 className="font-semibold">Photos</h2>
            <PhotoManager
              photos={l.images}
              upload={(f) => market.addImage(l.id, f)}
              remove={(pid) => market.removeImage(l.id, pid)}
              onChange={reload}
            />
          </Card>
          <Documents id={l.id} />
          {l.status !== "sold" ? (
            <Card className="space-y-4">
              <h2 className="font-semibold">Details</h2>
              <ListingForm
                draft={draft ?? l}
                set={(p) => setDraft((d) => ({ ...(d ?? l), ...p }))}
              />
              <FormError message={save.error} />
              <Button
                loading={save.busy}
                disabled={!draft}
                onClick={() =>
                  save.run(async () => {
                    const res = await market.update(l.id, listingPayload(draft ?? {}));
                    setData(res.data);
                    setDraft(null);
                  })
                }
              >
                Save details
              </Button>
            </Card>
          ) : null}
        </div>
      )}
    </Async>
  );
}
