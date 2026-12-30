import { ROUTES } from "@/lib/constants";

export interface MenuLink {
  href: string;
  label: string;
  /** The same page can serve two items (Trips and Requests and bookings): this tells them apart. */
  asOwner?: boolean;
}
export interface MenuGroup {
  title: string;
  items: MenuLink[];
}
export interface MemberMenu {
  groups: MenuGroup[];
  /** A separate link below the menu, for someone who only rents. */
  cta: MenuLink | null;
}

const TRIPS: MenuLink = { href: ROUTES.RENTING, label: "Trips" };
const SAVED: MenuLink = { href: "/dashboard/saved", label: "Saved" };
const LICENSE: MenuLink = { href: ROUTES.IDENTITY, label: "Driver's license" };
const REQUESTS: MenuLink = {
  href: ROUTES.RENTING,
  label: "Requests and bookings",
  asOwner: true,
};
const CALENDAR: MenuLink = { href: "/dashboard/calendar", label: "Calendar" };
const MY_CARS: MenuLink = { href: ROUTES.MY_CARS, label: "My cars" };
const EARNINGS: MenuLink = { href: ROUTES.PAYOUTS, label: "Earnings" };
const MESSAGES: MenuLink = { href: ROUTES.MESSAGES, label: "Messages" };
const SETTINGS: MenuLink = { href: ROUTES.SETTINGS, label: "Settings" };

/**
 * What the member menu offers. A renter with no cars sees renting only, with a separate way to
 * rent out or sell. An owner sees hosting. Someone who does several things sees clear groups.
 * An admin has no renting, listing, buying or selling here: admins use the console.
 */
export function memberMenu(who: {
  isAdmin?: boolean;
  isOwner: boolean;
  hasTrips: boolean;
  hasListings: boolean;
  /** Offers the person made as a buyer. */
  hasOffersMade?: boolean;
}): MemberMenu {
  if (who.isAdmin) return { groups: [{ title: "My account", items: [SETTINGS] }], cta: null };
  const hosts = who.isOwner;
  const sells = who.hasListings;
  const rents = who.hasTrips || (!hosts && !sells);

  if (rents && !hosts && !sells) {
    return {
      groups: [{ title: "My account", items: [TRIPS, MESSAGES, SAVED, LICENSE, SETTINGS] }],
      cta: { href: ROUTES.RENT_OUT, label: "Rent out or sell your car" },
    };
  }
  if (!rents && hosts && !sells) {
    return {
      groups: [
        {
          title: "My account",
          items: [REQUESTS, CALENDAR, MY_CARS, EARNINGS, MESSAGES, SETTINGS],
        },
      ],
      cta: null,
    };
  }
  const groups: MenuGroup[] = [];
  if (rents) groups.push({ title: "Renting", items: [TRIPS, SAVED, LICENSE] });
  if (hosts) groups.push({ title: "Hosting", items: [REQUESTS, CALENDAR, MY_CARS, EARNINGS] });
  if (sells)
    groups.push({
      title: "Selling",
      items: [
        { href: ROUTES.SELLING, label: "My listings" },
        { href: ROUTES.OFFERS, label: "Offers" },
      ],
    });
  if (who.hasOffersMade) {
    groups.push({ title: "Buying", items: [{ href: ROUTES.BUYING, label: "Offers I made" }] });
  }
  groups.push({ title: "Account", items: [MESSAGES, SETTINGS] });
  return { groups, cta: null };
}
