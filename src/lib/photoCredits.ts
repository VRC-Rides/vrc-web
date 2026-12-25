/** Credits for the site's own photographs (keep in step with PHOTO_CREDITS.md). */
export interface PhotoCredit {
  file: string;
  usedOn: string;
  subject: string;
  author: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
  /** Where the photo comes from; Wikimedia Commons unless stated. */
  source?: string;
  changes: string;
}

export const SITE_PHOTOS: PhotoCredit[] = [
  {
    file: "/images/photos/hero-car.webp",
    usedOn: "Home page, top",
    subject: "Mid-1960s Chevrolet Chevy II Nova SS",
    author: "Wesley Tingey",
    licence: "Unsplash License",
    licenceUrl: "https://unsplash.com/license",
    sourceUrl: "https://unsplash.com/photos/2fBqe0w7bx8",
    source: "Unsplash",
    changes:
      "Cropped to a wide 2.2:1 frame (top and bottom only), resized to 2400 px, converted to WebP.",
  },
  {
    file: "/images/photos/home-renting.webp",
    usedOn: "Home page, How it works",
    subject: "1967 Chevrolet Camaro SS",
    author: "Xnatedawgx",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:1967_Chevrolet_Camaro_SS,_orange,_front_right_side,_Golden_Super_Cruise_2026-07-04.jpg",
    changes:
      "Resized to 1400 px wide, converted to WebP; readable plate covered with a plain plate.",
  },
  {
    file: "/images/photos/home-owners.webp",
    usedOn: "Home page, List your car; List your car page",
    subject: "1966 Ford Thunderbird",
    author: "Alf van Beem",
    licence: "CC0 1.0 (public domain dedication)",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Black_1966_Ford_thunderbird_pic2.JPG",
    changes:
      "Resized to 1400 px wide, converted to WebP; readable plate covered with a plain plate.",
  },
];

export interface DemoPhotoCredits {
  demo: {
    car: string;
    photos: {
      number: number;
      author: string;
      source_url: string;
      licence: string;
      licence_url: string;
      changes: string;
    }[];
  }[];
}
