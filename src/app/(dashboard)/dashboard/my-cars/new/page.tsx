"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import {
  CarBasics,
  CarLocation,
  CarPricing,
  carPayload,
  EMPTY_CAR,
  type CarDraft,
} from "@/components/features/CarForm";
import { ListingChecklist } from "@/components/features/ListingChecklist";
import { ListingPreview } from "@/components/features/ListingPreview";
import { PhotoManager } from "@/components/features/PhotoManager";
import { FormError } from "@/components/common/Fields";
import { Loading, Notice } from "@/components/common/States";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { money, placeName, seatsLabel } from "@/lib/format";
import { cars, errorMessage, type OwnerVehicle } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

const STEPS = ["Your car", "Location", "Price & rules", "Photos", "Preview"];
const STEP_TITLES = [
  "Tell us about your car",
  "Where is it kept?",
  "Set your price and rules",
  "Show it off",
  "Check it and publish",
];

/** Photo and price are what the owner does here; the rest (approval, payouts) happens elsewhere. */
const OWN_STEPS = ["daily_rate", "photo"];

function firstOpenStep(c: OwnerVehicle): number {
  if (!(c.state && c.city)) return 1;
  if (!c.daily_rate) return 2;
  if (!c.images.length) return 3;
  return 4;
}

function NewCar(): JSX.Element {
  const router = useRouter();
  const params = useSearchParams();
  const resumeId = params.get("id");
  const { refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [car, setCar] = useState<CarDraft>(EMPTY_CAR);
  const [saved, setSaved] = useState<OwnerVehicle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(resumeId));
  const [published, setPublished] = useState(false);
  const set = (patch: CarDraft): void => setCar((c) => ({ ...c, ...patch }));

  useEffect(() => {
    if (!resumeId) return;
    cars
      .get(resumeId)
      .then((res) => {
        const c = res.data as OwnerVehicle;
        setSaved(c);
        setCar({ ...c, capacity: c.seats });
        setStep(firstOpenStep(c));
      })
      .catch((err) => setError(errorMessage(err, "Could not open this draft.")))
      .finally(() => setLoading(false));
  }, [resumeId]);

  async function reloadSaved(): Promise<OwnerVehicle | null> {
    if (!saved) return null;
    const fresh = (await cars.get(saved.id)).data as OwnerVehicle;
    setSaved(fresh);
    return fresh;
  }

  /** The least we need to keep a draft: what makes it a car. */
  function basicsError(): string | null {
    if (!(car.make && car.model && car.year && car.registration_number))
      return "Fill in year, make, model and plate.";
    return null;
  }

  /** Save the form so far as a draft (not listed). Returns the saved car, or null on an error. */
  async function saveDraft(): Promise<OwnerVehicle | null> {
    try {
      const res = saved
        ? await cars.update(saved.id, carPayload(car))
        : await cars.create({ ...carPayload(car), is_active: false });
      const fresh = res.data;
      setSaved(fresh);
      if (!saved) void refreshUser(true); // you now own a garage; keep the wizard on screen
      return fresh;
    } catch (err) {
      setError(errorMessage(err, "Could not save the car."));
      return null;
    }
  }

  async function next(): Promise<void> {
    setError(null);
    if (step === 0) {
      const gap = basicsError();
      if (gap) return setError(gap);
      if (!(car.transmission && car.fuel && car.condition && car.capacity))
        return setError("Choose the transmission, fuel, condition and number of seats.");
    }
    if (step === 1 && !(car.state && car.city))
      return setError("Choose the state or province and city.");
    if (step === 2 && !car.daily_rate) return setError("Set a daily rate.");
    if (step <= 2) {
      setBusy(true);
      const fresh = await saveDraft();
      setBusy(false);
      if (!fresh) return;
    }
    if (step === 3) await reloadSaved();
    setStep((s) => s + 1);
  }

  async function finishLater(): Promise<void> {
    setError(null);
    const gap = basicsError();
    if (gap) return setError(`To save a draft: ${gap.charAt(0).toLowerCase()}${gap.slice(1)}`);
    setBusy(true);
    const fresh = step <= 2 ? await saveDraft() : saved;
    setBusy(false);
    if (fresh) router.push(ROUTES.MY_CARS);
  }

  async function publish(): Promise<void> {
    if (!saved) return;
    setError(null);
    setBusy(true);
    try {
      const res = await cars.update(saved.id, { is_active: true });
      setSaved(res.data);
      setPublished(true);
    } catch (err) {
      setError(errorMessage(err, "Could not publish the car."));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading />;

  const missing = (saved?.checklist ?? []).filter((i) => !i.done && i.code !== "active");
  const missingHere = missing.filter((i) => OWN_STEPS.includes(i.code));
  const missingElsewhere = missing.filter((i) => !OWN_STEPS.includes(i.code));

  return (
    <div className="max-w-3xl">
      <h1 className="t-h2">{STEP_TITLES[step]}</h1>
      <p className="text-textMuted mt-2">
        Step {step + 1} of {STEPS.length}. About five minutes in all. Each step is saved as a draft,
        so you can stop and continue later from My cars.
      </p>
      <ol className="mt-fl-m mb-fl-l grid grid-cols-5 gap-2" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined} className="min-w-0">
            <span className={`block h-1.5 ${i <= step ? "bg-primary" : "bg-text/10"}`} />
            <span
              className={`mt-2 hidden truncate text-sm font-semibold sm:block ${i === step ? "text-text" : "text-textMuted"}`}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
      <Card className="space-y-fl-m p-fl-m rounded-md">
        {step === 0 ? <CarBasics car={car} set={set} /> : null}
        {step === 1 ? <CarLocation car={car} set={set} /> : null}
        {step === 2 ? <CarPricing car={car} set={set} /> : null}
        {step === 3 && saved ? (
          <PhotoManager
            photos={saved.images}
            upload={(f) => cars.addImage(saved.id, f)}
            remove={(id) => cars.removeImage(saved.id, id)}
            reorder={(order) => cars.reorderImages(saved.id, order)}
            onChange={reloadSaved}
          />
        ) : null}
        {step === 4 && saved ? (
          published ? (
            <div className="space-y-fl-s" data-testid="published">
              <Notice tone="success">
                {saved.is_listed
                  ? `${saved.name} is live. Renters can find and book it.`
                  : `${saved.name} is published. It goes live as soon as the items below are done.`}
              </Notice>
              {missingElsewhere.length ? <ListingChecklist items={missingElsewhere} /> : null}
              <p className="text-textMuted">
                Bookings also need insurance: add your policy on the car&apos;s page, or renters
                upload their own proof.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`${ROUTES.MY_CARS}/${saved.id}`}
                  className={buttonClass("primary", "md")}
                >
                  Go to car page
                </Link>
                <Link href={ROUTES.MY_CARS} className={buttonClass("secondary", "md")}>
                  My cars
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-fl-m">
              <div className="space-y-2">
                <h2 className="t-card">How it looks in search</h2>
                <ListingPreview
                  title={saved.name}
                  cover={saved.images[0]?.url ?? saved.images[0]?.image}
                  price={saved.daily_rate ? money(saved.daily_rate, saved.currency) : "No price"}
                  per="a day"
                  where={placeName(saved.city, saved.state)}
                  facts={[
                    saved.transmission
                      ? saved.transmission[0].toUpperCase() + saved.transmission.slice(1)
                      : "",
                    seatsLabel(saved.seats),
                  ]}
                  description={saved.description}
                  photoCount={saved.images.length}
                />
                <p className="text-textMuted text-sm">
                  The exact address is shown only to a renter after the booking is confirmed.
                </p>
              </div>
              <div className="space-y-2">
                <h2 className="t-card">Before it can go live</h2>
                {missing.length ? (
                  <>
                    <ListingChecklist items={missing} />
                    {missingHere.length ? (
                      <p className="text-textMuted text-sm">
                        Add the missing {missingHere.length === 1 ? "item" : "items"} above to
                        publish. Go back to the step to fix it.
                      </p>
                    ) : (
                      <p className="text-textMuted text-sm">
                        You can publish now. The car goes live as soon as these are done.
                      </p>
                    )}
                  </>
                ) : (
                  <p>Everything is done. Publish to put it in search.</p>
                )}
              </div>
            </div>
          )
        ) : null}
        <FormError message={error} />
        {step < 4 || (step === 4 && !published) ? (
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" loading={busy} onClick={finishLater}>
                Save and finish later
              </Button>
              {step < 4 ? (
                <Button loading={busy} onClick={next}>
                  {step === 2 ? "Save car" : step === 3 ? "Continue" : "Next"}
                </Button>
              ) : (
                <Button loading={busy} disabled={missingHere.length > 0} onClick={publish}>
                  Publish
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}

export default function NewCarPage(): JSX.Element {
  return (
    <Suspense fallback={<Loading />}>
      <NewCar />
    </Suspense>
  );
}
