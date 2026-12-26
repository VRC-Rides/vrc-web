/** A car photo in the sizes the API makes: cards use srcSet, the full-screen viewer uses the large one. */
export interface Photo {
  /** A medium copy (or the original when no copies exist). */
  src: string;
  srcSet?: string;
  thumb: string;
  large: string;
}

interface ApiImage {
  url?: string;
  image?: string;
  thumb?: string | null;
  medium?: string | null;
  large?: string | null;
  srcset?: string;
}

/** The photos of a car or sale listing, skipping any without an address. */
export function photosOf(images: ApiImage[] | undefined): Photo[] {
  const out: Photo[] = [];
  for (const img of images ?? []) {
    const url = img.url ?? img.image ?? "";
    if (!url) continue;
    out.push({
      src: img.medium || url,
      srcSet: img.srcset || undefined,
      thumb: img.thumb || url,
      large: img.large || url,
    });
  }
  return out;
}

/** What a card tells the browser about its width, so it picks the smallest copy that stays sharp. */
export const CARD_SIZES = "(min-width: 56rem) 33vw, (min-width: 40rem) 50vw, 100vw";
