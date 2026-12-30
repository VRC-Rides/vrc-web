"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { ListingForm, listingPayload, type ListingDraft } from "@/components/features/ListingForm";
import { OfferItem } from "@/components/features/OfferItem";
import { ListingPreview } from "@/components/features/ListingPreview";
import { PhotoManager } from "@/components/features/PhotoManager";
import { FileInput, FormError, Select, TextArea } from "@/components/common/Fields";
import { Async, Empty, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useAction, useLoad } from "@/hooks/useLoad";
import { carName, localDate, money, offersWaitingFirst, placeName } from "@/lib/format";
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
    <Card className="space-y-fl-s">
      <h2 className="t-card">Private documents</h2>
      <p className="text-textMuted text-sm">
        Title, inspection report, receipts. Shared only with the buyer whose offer you accept.
      </p>
      <ul className="space-y-1">
        {data?.map((d) => (
          <li key={d.id}>
            <a
              className="link"
              target="_blank"
              rel="noreferrer"
              href={privateFileUrl(`/api/sale-listings/${id}/documents/${d.id}/file/`)}
            >
              {d.label || d.kind}
            </a>
            , {localDate(d.created_at)}
          </li>
        ))}
      </ul>
      <form
        onSubmit={submit}
        className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))] items-end"
      >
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
  const sortedOffers = offersWaitingFirst(offers.data ?? []);
  const waiting = sortedOffers.some((o) => o.status === "pending" || o.status === "countered");
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const action = useAction();
  const save = useAction();

  const [reopening, setReopening] = useState(false);
  const [why, setWhy] = useState("");
  const run = (name: "publish" | "withdraw" | "reopen" | "mark_sold", reason?: string) =>
    action.run(async () => {
      const res = await market.action(Number(id), name, reason);
      setData(res.data);
      await offers.reload();
    });

  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(l) => (
        <div className="space-y-fl-m">
          <PageTitle
            title={carName(l)}
            subtitle={l.status === "draft" ? "Draft: not visible to buyers yet." : undefined}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={l.status} />
                {l.status !== "draft" ? (
                  <Link href={`/buy/${l.id}`} className={buttonClass("secondary", "sm")}>
                    View public page
                  </Link>
                ) : null}
              </div>
            }
          />
          <Card className="space-y-fl-s">
            {["draft", "withdrawn"].includes(l.status) ? (
              <>
                {l.publish_issues.length ? (
                  <Notice tone="warning">
                    <p className="font-semibold">Before you can publish:</p>
                    <ul className="mt-1 list-disc pl-5" data-testid="publish-issues">
                      {l.publish_issues.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                  </Notice>
                ) : (
                  <p>Everything is done. Check the preview, then publish.</p>
                )}
                <ListingPreview
                  title={l.title}
                  cover={l.images[0]?.url}
                  price={money(l.asking_price, l.currency)}
                  where={placeName(l.city, l.state)}
                  facts={[
                    l.transmission ? l.transmission[0].toUpperCase() + l.transmission.slice(1) : "",
                    l.mileage ? `${l.mileage.toLocaleString("en-US")} ${l.distance_unit}` : "",
                  ]}
                  description={l.description}
                  photoCount={l.images.length}
                />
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
                <Button
                  variant={waiting ? "secondary" : "primary"}
                  loading={action.busy}
                  onClick={() => run("mark_sold")}
                >
                  Mark as sold
                </Button>
              ) : null}
              {l.status === "under_offer" ? (
                <Button
                  variant="secondary"
                  loading={action.busy}
                  onClick={() => setReopening(true)}
                >
                  Deal fell through: reopen
                </Button>
              ) : null}
              {["draft", "active", "under_offer"].includes(l.status) ? (
                <Button variant="secondary" loading={action.busy} onClick={() => run("withdraw")}>
                  Withdraw listing
                </Button>
              ) : null}
            </div>
            <FormError message={action.error} />
          </Card>
          <Modal open={reopening} title="Reopen this listing?" onClose={() => setReopening(false)}>
            <div className="space-y-fl-s" data-testid="reopen-form">
              <p>
                The accepted offer is closed and the buyer is told why. The listing goes back on
                sale.
              </p>
              <TextArea
                label="Why is the deal not going ahead? (the buyer sees this)"
                value={why}
                maxLength={2000}
                onChange={(e) => setWhy(e.target.value)}
              />
              <FormError message={action.error} />
              <div className="flex flex-wrap gap-2">
                <Button
                  loading={action.busy}
                  disabled={!why.trim()}
                  onClick={async () => {
                    if (await run("reopen", why.trim())) {
                      setReopening(false);
                      setWhy("");
                    }
                  }}
                >
                  Reopen the listing
                </Button>
                <Button variant="secondary" onClick={() => setReopening(false)}>
                  Go back
                </Button>
              </div>
            </div>
          </Modal>
          <section className="space-y-fl-s">
            <h2 className="t-card">Offers</h2>
            {sortedOffers.length ? (
              sortedOffers.map((o) => (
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
              <Empty message="No offers yet. Buyers can offer once the listing is published." />
            )}
          </section>
          <Card className="space-y-fl-s">
            <h2 className="t-card">Photos</h2>
            <PhotoManager
              photos={l.images}
              upload={(f) => market.addImage(l.id, f)}
              remove={(pid) => market.removeImage(l.id, pid)}
              reorder={(order) => market.reorderImages(l.id, order)}
              onChange={reload}
            />
          </Card>
          <Documents id={l.id} />
          {l.status !== "sold" ? (
            <Card className="space-y-fl-s">
              <h2 className="t-card">Details</h2>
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
