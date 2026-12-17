// The Homegrown Comedy Tour 2027 page (andpacker.com/homegrown).
//
// Source of every city, date, venue and link: the city table in
// .tmp/homegrown-announce/build-plan.md (workspace repo), checked 2026-12-02.
// Only RELEASED shows go here. The staged shows (Ottawa Fri + Sat 5:00,
// Vancouver Thu, Montreal Wed) open later on their own and their links are never
// put on this page: scripts/test-homegrown.mts fails if one of their ids appears.

/** Tracking codes a visitor can arrive with: /homegrown?from=che. Anything else is "site". */
export const AFF_CODES = ["andrew", "che", "jacob"] as const
export const DEFAULT_AFF = "site"

/** The aff code for a `from` value. Only the three names are accepted; the rest fall back to site. */
export function affFor(from: unknown): string {
  const v = Array.isArray(from) ? from[0] : from
  if (typeof v !== "string") return DEFAULT_AFF
  const code = v.trim().toLowerCase()
  return (AFF_CODES as readonly string[]).includes(code) ? code : DEFAULT_AFF
}

export type Show = {
  /** "Thu Mar 4, 7:00 PM" or a short range for a venue run. */
  label: string
  /** Eventbrite event id (our own events): the button gets ?aff=. */
  eventbriteId?: string
  /** A venue's own page: used as is, no aff (their sites do not read it). */
  venueUrl?: string
}

export type City = {
  city: string
  venue: string
  dates: string
  shows: Show[]
}

export const RELEASED: City[] = [
  {
    city: "Montreal, QC",
    venue: "Théâtre Sainte-Catherine",
    dates: "Thu Mar 4",
    shows: [
      { label: "7:00 PM", eventbriteId: "2005618120789" },
      { label: "9:30 PM", eventbriteId: "2005618321389" },
    ],
  },
  {
    city: "Ottawa, ON",
    venue: "Club SAW",
    dates: "Sat Mar 6",
    shows: [
      { label: "7:30 PM", eventbriteId: "2005497166010" },
      { label: "10:00 PM", eventbriteId: "2005515784699" },
    ],
  },
  {
    city: "Toronto, ON",
    venue: "Comedy Bar Danforth",
    dates: "Fri Mar 12 + Sat Mar 13",
    shows: [{ label: "Tickets", venueUrl: "https://comedybar.ca/shows/homegrown-comedy-tour" }],
  },
  {
    city: "Vancouver, BC",
    venue: "The Wise Hall",
    dates: "Fri Mar 19",
    shows: [
      { label: "7:00 PM", eventbriteId: "2005517490802" },
      { label: "9:30 PM", eventbriteId: "2005517503841" },
    ],
  },
  {
    city: "Victoria, BC",
    venue: "OK Dope",
    dates: "Sat Mar 20",
    shows: [
      {
        label: "Tickets",
        venueUrl:
          "https://tickets.ok-dope.com/e/andrew-packer-che-durena-jacob-balshin-live-homegrown-comedy-tour",
      },
    ],
  },
  {
    city: "Calgary, AB",
    venue: "The Laugh Shop",
    dates: "Wed Apr 7 + Sun Apr 11",
    shows: [{ label: "Tickets", venueUrl: "https://laughshopcalgary.com/details/?slug=homegrown" }],
  },
  {
    city: "Edmonton, AB",
    venue: "The Comic Strip",
    // Andrew confirmed Dec 2: Thu 7:30; Fri 7:30 + 9:45; Sat 7:00 + 9:30. Sold on Tixr via the club's page.
    dates: "Thu Apr 8 to Sat Apr 10",
    shows: [{ label: "Tickets", venueUrl: "https://events.thecomicstrip.ca/?search=homegrown%3A" }],
  },
  {
    // Our own Eventbrite event (presale Dec 9, public Dec 10 at noon ET).
    city: "Regina, SK",
    venue: "The Artesian",
    dates: "Sat May 1",
    shows: [{ label: "7:00 PM", eventbriteId: "2005922389866" }],
  },
  {
    // Our own Eventbrite events (public Dec 17 at noon ET). Andrew, Dec 17: "Pin + homegrown".
    city: "St. John's, NL",
    venue: "Station Lounge",
    dates: "Fri May 7 + Sat May 8",
    shows: [
      { label: "Fri 7:00 PM", eventbriteId: "2006912887471" },
      { label: "Fri 9:30 PM", eventbriteId: "2006913258581" },
      { label: "Sat 7:00 PM", eventbriteId: "2006913259584" },
      { label: "Sat 9:30 PM", eventbriteId: "2006913266605" },
    ],
  },
]

/** The ticket link for a show, with the visitor's aff code on our own Eventbrite events. "" = no link yet. */
export function ticketUrl(show: Show, aff: string): string {
  if (show.eventbriteId) {
    return `https://www.eventbrite.ca/e/${show.eventbriteId}?aff=${encodeURIComponent(aff)}`
  }
  return show.venueUrl ?? ""
}

/** Spring cities not on sale yet. Notify Me tags each with its own Kit tag + the city tag. */
export const NOTIFY_CITIES = [
  "Halifax, NS",
  "Hamilton, ON",
  "Moncton, NB",
  "Saskatoon, SK",
  "St. Catharines, ON",
  "Whitehorse, YT",
  "Yellowknife, NT",
] as const
