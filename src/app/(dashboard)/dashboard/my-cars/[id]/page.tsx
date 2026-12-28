"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  CarBasics,
  CarLocation,
  CarPricing,
  carPayload,
  type CarDraft,
} from "@/components/features/CarForm";
import { ListingChecklist } from "@/components/features/ListingChecklist";
import { PhotoManager } from "@/components/features/PhotoManager";
import { FileInput, FormError } from "@/components/common/Fields";
import { Async, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { labelClass } from "@/components/ui/control";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { useAction, useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import { cars, insurance, rows, type OwnerVehicle } from "@/lib/vrc";

const TABS = ["Listing", "Details", "Photos", "Calendar", "Add-ons", "Insurance"] as const;

function DetailsTab({ car, onSaved }: { car: OwnerVehicle; onSaved: () => void }): JSX.Element {
  const [draft, setDraft] = useState<CarDraft>({ ...car, capacity: car.seats });
  const { busy, error, run } = useAction();
  const [ok, setOk] = useState(false);
  const set = (patch: CarDraft): void => {
    setOk(false);
    setDraft((d) => ({ ...d, ...patch }));
  };
  return (
    <div className="space-y-fl-m">
      <CarBasics car={draft} set={set} />
      <CarLocation car={draft} set={set} />
      <CarPricing car={draft} set={set} />
      <FormError message={error} />
      {ok ? <Notice tone="success">Saved.</Notice> : null}
      <Button
        loading={busy}
        onClick={() =>
          run(async () => {
            await cars.update(car.id, carPayload(draft));
            setOk(true);
            onSaved();
          })
        }
      >
        Save changes
      </Button>
    </div>
  );
}

function CalendarTab({ car }: { car: OwnerVehicle }): JSX.Element {
  const { data, reload } = useLoad(() => cars.blockedDates(car.id), [car.id]);
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ start_date: "", end_date: "", reason: "" });
  return (
    <div className="space-y-fl-s">
      <p className="text-textMuted">
        Block dates when the car isn&apos;t available (personal use, shows, repairs). Renters only
        see that the dates are unavailable.
      </p>
      <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))] items-end">
        <div className="space-y-1.5">
          <span className={labelClass}>Dates (inclusive)</span>
          <DateRangePicker
            start={form.start_date}
            end={form.end_date}
            onChange={(s, e) => setForm({ ...form, start_date: s, end_date: e })}
          />
        </div>
        <Input
          label="Note (private)"
          value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
        />
        <Button
          loading={busy}
          disabled={!form.start_date || !form.end_date}
          onClick={() =>
            run(async () => {
              await cars.addBlockedDate(car.id, form);
              setForm({ start_date: "", end_date: "", reason: "" });
              await reload();
            })
          }
        >
          Block dates
        </Button>
      </div>
      <FormError message={error} />
      <ul className="space-y-2">
        {data?.map((b) => (
          <li key={b.id} className="flex min-h-10 items-center justify-between gap-3">
            <span>
              {localDate(b.start_date)} – {localDate(b.end_date)} {b.reason ? `(${b.reason})` : ""}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                run(async () => {
                  await cars.removeBlockedDate(car.id, b.id);
                  await reload();
                })
              }
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AddonsTab({ car }: { car: OwnerVehicle }): JSX.Element {
  const { data, reload } = useLoad(() => cars.addons(car.id), [car.id]);
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ name: "", base_price: "", description: "" });
  return (
    <div className="space-y-fl-s">
      <p className="text-textMuted">
        Optional extras renters can add, like wedding decoration or a photo shoot hour.
      </p>
      <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))] items-end">
        <Input
          label="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <Input
          label={`Price (${car.currency})`}
          type="number"
          min={0}
          value={form.base_price}
          onChange={(e) => setForm({ ...form, base_price: e.target.value })}
        />
        <Input
          label="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <Button
          loading={busy}
          disabled={!form.name || !form.base_price}
          onClick={() =>
            run(async () => {
              await cars.addAddon(car.id, form);
              setForm({ name: "", base_price: "", description: "" });
              await reload();
            })
          }
        >
          Add
        </Button>
      </div>
      <FormError message={error} />
      <ul className="space-y-2">
        {data?.map((a) => (
          <li key={a.id} className="flex min-h-10 items-center justify-between gap-3">
            <span className={a.is_active ? "" : "text-textMuted line-through"}>
              {a.name}, {money(a.base_price, car.currency)}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                run(async () => {
                  await cars.updateAddon(a.id, { is_active: !a.is_active });
                  await reload();
                })
              }
            >
              {a.is_active ? "Turn off" : "Turn on"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InsuranceTab({ car }: { car: OwnerVehicle }): JSX.Element {
  const { data, reload } = useLoad(() => insurance.policies(), [car.id]);
  const { busy, error, run } = useAction();
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const policies = rows(data).filter((p) => p.vehicle === car.id || p.vehicle === null);
  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("vehicle", String(car.id));
    if (await run(() => insurance.addPolicy(fd))) {
      form.reset();
      setValidFrom("");
      setValidTo("");
      await reload();
    }
  }
  return (
    <div className="space-y-fl-s">
      <p className="text-textMuted">
        Every booking needs insurance on record. Upload your policy; once an admin has checked the
        document, renters don&apos;t need to upload their own for the dates it lists. Check with
        your insurer that it covers renting out this car: many policies may not. VRC Rides does not
        provide insurance.
      </p>
      <ul className="space-y-2">
        {policies.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {p.provider_name}, {p.policy_number}, {localDate(p.active_from)} –{" "}
              {localDate(p.active_to)} {p.vehicle === null ? "(all my cars)" : ""}
            </span>
            <span>
              <StatusBadge status={p.status} />{" "}
              {p.rejection_reason ? (
                <span className="text-danger">{p.rejection_reason}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      <form
        onSubmit={submit}
        className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]"
      >
        <Input label="Insurer" name="provider_name" required />
        <Input label="Policy number" name="policy_number" required />
        <Input
          label={`Coverage amount (${car.currency})`}
          name="coverage_amount"
          type="number"
          min={0}
          required
        />
        <div />
        <div className="space-y-1.5">
          <span className={labelClass}>Valid from and to</span>
          <DateRangePicker
            start={validFrom}
            end={validTo}
            onChange={(s, e) => {
              setValidFrom(s);
              setValidTo(e);
            }}
          />
          <input type="hidden" name="active_from" value={validFrom} />
          <input type="hidden" name="active_to" value={validTo} />
        </div>
        <div className="col-span-full">
          <FileInput label="Policy document" name="document" required personalDocument />
        </div>
        <div className="col-span-full">
          <FormError message={error} />
        </div>
        <div className="col-span-full">
          <Button type="submit" loading={busy} disabled={!validFrom || !validTo}>
            Upload policy
          </Button>
        </div>
      </form>
    </div>
  );
}

/** What the owner must still do before the listing can be turned on (the API refuses without these). */
function blockersOf(car: OwnerVehicle): string[] {
  if (car.is_active) return [];
  return car.checklist
    .filter((i) => !i.done && (i.code === "daily_rate" || i.code === "photo"))
    .map((i) => i.todo ?? "");
}

export default function CarPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Listing");
  const { data, loading, error, reload } = useLoad(
    () => cars.get(id) as Promise<{ data: OwnerVehicle }>,
    [id],
  );
  const toggle = useAction();

  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(car) => (
        <div className="space-y-fl-m">
          <PageTitle
            title={car.name}
            subtitle={
              car.is_listed
                ? "Live: renters can find and book this car."
                : car.is_draft
                  ? "Draft. Not listed yet."
                  : "Not listed yet."
            }
            actions={
              <div className="flex gap-2">
                <Link href={`/vehicles/${car.id}`} className={buttonClass("secondary", "sm")}>
                  View public page
                </Link>
                <Link
                  href={`${ROUTES.SELLING_NEW}?vehicle=${car.id}`}
                  className={buttonClass("secondary", "sm")}
                >
                  Sell this car
                </Link>
              </div>
            }
          />
          <Tabs
            label="Car settings"
            value={tab}
            onChange={setTab}
            options={TABS.map((t) => ({ value: t, label: t }))}
          />
          <Card>
            {tab === "Listing" ? (
              <div className="space-y-fl-s">
                <ListingChecklist items={car.checklist} />
                <FormError message={toggle.error} />
                {!car.is_draft && blockersOf(car).length ? (
                  <p className="text-textMuted text-sm" data-testid="turn-on-blockers">
                    Before you can turn the listing on: {blockersOf(car).join(", ").toLowerCase()}.
                  </p>
                ) : null}
                {car.is_draft ? (
                  car.can_publish ? (
                    <Button
                      loading={toggle.busy}
                      onClick={() =>
                        toggle.run(async () => {
                          await cars.publish(car.id);
                          await reload();
                        })
                      }
                    >
                      Publish
                    </Button>
                  ) : null
                ) : (
                  <Button
                    variant={car.is_active ? "secondary" : "primary"}
                    loading={toggle.busy}
                    disabled={blockersOf(car).length > 0}
                    onClick={() =>
                      toggle.run(async () => {
                        await cars.update(car.id, { is_active: !car.is_active });
                        await reload();
                      })
                    }
                  >
                    {car.is_active ? "Pause listing" : "Turn listing on"}
                  </Button>
                )}
              </div>
            ) : null}
            {tab === "Details" ? <DetailsTab car={car} onSaved={reload} /> : null}
            {tab === "Photos" ? (
              <PhotoManager
                photos={car.images}
                upload={(f) => cars.addImage(car.id, f)}
                remove={(pid) => cars.removeImage(car.id, pid)}
                reorder={(order) => cars.reorderImages(car.id, order)}
                onChange={reload}
              />
            ) : null}
            {tab === "Calendar" ? <CalendarTab car={car} /> : null}
            {tab === "Add-ons" ? <AddonsTab car={car} /> : null}
            {tab === "Insurance" ? <InsuranceTab car={car} /> : null}
          </Card>
        </div>
      )}
    </Async>
  );
}
