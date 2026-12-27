"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import { savedRentParams } from "@/lib/search";
import { errorMessage, saved } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

const KEYS = [
  "country",
  "state",
  "city",
  "era",
  "make",
  "q",
  "year_min",
  "year_max",
  "price_min",
  "price_max",
  "transmission",
  "drive_mode",
  "instant_book",
];

export function SaveSearchButton({
  kind,
  params,
}: {
  kind: "rent" | "buy";
  params: Record<string, string | undefined>;
}): JSX.Element {
  const { user } = useAuth();
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) {
    return (
      <Link
        className="link text-sm"
        href={`${ROUTES.LOGIN}?next=${kind === "rent" ? "/vehicles" : "/buy"}`}
      >
        Log in to save this search
      </Link>
    );
  }
  async function save(): Promise<void> {
    if (busy) return;
    setBusy(true);
    const clean: Record<string, string> = {};
    KEYS.forEach((k) => {
      if (params[k]) clean[k] = params[k] as string;
    });
    if (kind === "rent") {
      // Rent keeps the place + distance and the trip dates; the place filter replaces a bare city.
      const extra = savedRentParams(params);
      if (extra.near) delete clean.city;
      Object.entries(extra).forEach(([k, v]) => {
        if (v) clean[k] = v;
      });
    }
    const name =
      [clean.era, clean.make, clean.near ?? clean.city ?? clean.q, clean.state]
        .filter(Boolean)
        .join(" ") || "All cars";
    try {
      await saved.addSearch({ kind, name, params: clean, alerts_enabled: true });
      setState("saved");
    } catch (err) {
      setState("error");
      setMessage(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  if (state === "saved")
    return <p className="text-success text-sm">Saved. We&apos;ll email you when new cars match.</p>;
  return (
    <div className="flex items-center gap-3">
      <Button variant="secondary" size="sm" loading={busy} onClick={save}>
        Save search &amp; get alerts
      </Button>
      {state === "error" ? <span className="text-danger text-sm">{message}</span> : null}
    </div>
  );
}
