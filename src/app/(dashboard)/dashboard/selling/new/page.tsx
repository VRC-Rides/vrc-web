"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { ListingForm, listingPayload, type ListingDraft } from "@/components/features/ListingForm";
import { FormError, Select } from "@/components/common/Fields";
import { Loading, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { cars, market } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

function NewListing(): JSX.Element {
  const router = useRouter();
  const params = useSearchParams();
  const { data: myCars } = useLoad(() => cars.mine());
  const { user } = useAuth();
  const [draft, setDraft] = useState<ListingDraft>({ country: user?.country ?? "US" });
  const [missing, setMissing] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const set = (p: ListingDraft): void => {
    if (p.country) setCountryTouched(true);
    setDraft((d) => ({ ...d, ...p }));
  };

  function linkCar(id: string): void {
    const car = myCars?.find((c) => String(c.id) === id);
    if (!car) return set({ vehicle: null });
    set({
      vehicle: car.id,
      year: car.year,
      make: car.make,
      model: car.model,
      country: car.country,
      state: car.state,
      city: car.city,
      mileage: car.mileage,
      transmission: car.transmission,
      description: car.description,
    });
  }

  // The account may load after this page: start from the account's country until the owner picks one.
  const [countryTouched, setCountryTouched] = useState(false);
  useEffect(() => {
    if (user?.country && !countryTouched) setDraft((d) => ({ ...d, country: user.country }));
  }, [user?.country, countryTouched]);

  useEffect(() => {
    const v = params.get("vehicle");
    if (v && myCars) linkCar(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myCars]);

  return (
    <div className="space-y-fl-s max-w-3xl">
      <PageTitle
        title="Sell a car"
        subtitle="Fill in the car, save a draft, then add photos and publish."
      />
      <Card className="space-y-fl-m rounded-md">
        {myCars?.length ? (
          <Select
            label="Is this one of your listed rental cars? (optional)"
            value={draft.vehicle ? String(draft.vehicle) : ""}
            onChange={(e) => linkCar(e.target.value)}
            hint="Linking keeps rentals and the sale in step: rentals pause when you accept an offer."
          >
            <option value="">No, a different car</option>
            {myCars.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        ) : null}
        <ListingForm draft={draft} set={set} />
        <FormError message={missing ?? error} />
        <Button
          loading={busy}
          onClick={() => {
            const gaps = missingChoices(draft);
            setMissing(gaps);
            if (gaps) return;
            void run(async () => {
              const res = await market.create(listingPayload(draft));
              router.push(`${ROUTES.SELLING}/${res.data.id}`);
            });
          }}
        >
          Save draft
        </Button>
      </Card>
    </div>
  );
}

/** The owner picks every choice; nothing is filled in for them. */
function missingChoices(d: ListingDraft): string | null {
  if (!(d.year && d.make && d.model && d.asking_price))
    return "Fill in the year, make, model and asking price.";
  if (d.negotiable === undefined || !d.title_status)
    return "Choose whether the price is open to offers, and the title status.";
  return null;
}

export default function NewListingPage(): JSX.Element {
  return (
    <Suspense fallback={<Loading />}>
      <NewListing />
    </Suspense>
  );
}
