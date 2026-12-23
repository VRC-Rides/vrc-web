"use client";

import Link from "next/link";
import { useState } from "react";

import {
  CarBasics,
  CarLocation,
  CarPricing,
  carPayload,
  EMPTY_CAR,
  type CarDraft,
} from "@/components/features/CarForm";
import { ListingChecklist } from "@/components/features/ListingChecklist";
import { PhotoManager } from "@/components/features/PhotoManager";
import { FormError } from "@/components/common/Fields";
import { PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { cars, errorMessage, type OwnerVehicle } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

const STEPS = ["Your car", "Location", "Price & rules", "Photos", "Get listed"];

export default function NewCarPage(): JSX.Element {
  const { refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [car, setCar] = useState<CarDraft>(EMPTY_CAR);
  const [saved, setSaved] = useState<OwnerVehicle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: CarDraft): void => setCar((c) => ({ ...c, ...patch }));

  async function reloadSaved(): Promise<void> {
    if (saved) setSaved((await cars.get(saved.id)).data as OwnerVehicle);
  }

  async function next(): Promise<void> {
    setError(null);
    if (step === 0 && !(car.make && car.model && car.year && car.registration_number))
      return setError("Fill in year, make, model and plate.");
    if (step === 1 && !(car.state && car.city))
      return setError("Choose the state or province and city.");
    if (step === 2) {
      if (!car.daily_rate) return setError("Set a daily rate.");
      setBusy(true);
      try {
        const res = saved
          ? await cars.update(saved.id, carPayload(car))
          : await cars.create(carPayload(car));
        setSaved(res.data);
        void refreshUser(); // you now own a garage
      } catch (err) {
        setBusy(false);
        return setError(errorMessage(err, "Could not save the car."));
      }
      setBusy(false);
    }
    if (step === 3) await reloadSaved();
    setStep((s) => s + 1);
  }

  return (
    <div className="max-w-3xl">
      <PageTitle title="List my car" subtitle="About 5 minutes. You can change everything later." />
      <ol className="mb-6 flex flex-wrap gap-2 text-sm" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`rounded-full px-3 py-1 ${i === step ? "bg-primary text-white" : i < step ? "bg-success/20" : "bg-muted"}`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>
      <Card className="space-y-6">
        {step === 0 ? <CarBasics car={car} set={set} /> : null}
        {step === 1 ? <CarLocation car={car} set={set} /> : null}
        {step === 2 ? <CarPricing car={car} set={set} /> : null}
        {step === 3 && saved ? (
          <PhotoManager
            photos={saved.images}
            upload={(f) => cars.addImage(saved.id, f)}
            remove={(id) => cars.removeImage(saved.id, id)}
            onChange={reloadSaved}
          />
        ) : null}
        {step === 4 && saved ? (
          <div className="space-y-4">
            <p>
              <strong>{saved.name}</strong> is saved. It goes live as soon as every item below is
              done:
            </p>
            <ListingChecklist items={saved.checklist} />
            <p className="text-textMuted text-sm">
              Bookings also need insurance: add your policy on the car&apos;s page, or renters
              upload their own proof.
            </p>
            <div className="flex gap-2">
              <Link href={`${ROUTES.MY_CARS}/${saved.id}`}>
                <Button>Go to car page</Button>
              </Link>
              <Link href={ROUTES.MY_CARS}>
                <Button variant="secondary">My cars</Button>
              </Link>
            </div>
          </div>
        ) : null}
        <FormError message={error} />
        {step < 4 ? (
          <div className="flex justify-between">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
            <Button loading={busy} onClick={next}>
              {step === 2 ? "Save car" : step === 3 ? "Continue" : "Next"}
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
