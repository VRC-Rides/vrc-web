export function getVehiclePlaceholderImage(category?: string): string {
  const normalized = (category ?? "").trim().toLowerCase();
  if (normalized.includes("classic")) {
    return "/images/placeholders/classic.svg";
  }
  if (normalized.includes("retro")) {
    return "/images/placeholders/retro.svg";
  }
  if (normalized.includes("vintage")) {
    return "/images/placeholders/vintage.svg";
  }
  return "/images/placeholders/generic.svg";
}
