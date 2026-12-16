import { tourDates, type Show } from "@/lib/tour"

// The Laugh It Off live page (andpacker.com/laughitoff): every planned 2027 date.
//
// Dates on sale come from tour-dates.json (punchup, nightly), so a status change
// there (low tickets, sold out) shows here too. PLANNED holds the booked dates
// whose tickets are not on sale yet. They list as "Tickets Soon" with the same
// Notify Me sign-up as a coming-soon tour date (components/WaitlistForm.tsx,
// app/api/waitlist). Once a PLANNED date reaches tour-dates.json (same date +
// venue slug) that row wins and the PLANNED entry is ignored, so it can
// be removed at leisure.
//
// Sources, checked 2026-12-16: Comedy Bar dates confirmed by Gary 2026-12-01 and
// on comedybar.ca; Society Clubhouse dates booked with Erica (Eventbrite drafts
// 2004876606901 Feb 25, 2004876607904 Mar 14, 2004876611916 Apr 18, all 404 =
// not published). .claude/status/laugh-it-off-society-2027.md in the workspace.
//
// COPY RULE: the therapist is only ever "an actual therapist of 35 years". No
// name, no family relationship, never "licensed" (see showDetails.ts).

const SOON = { ticketUrl: "https://andpacker.com/presale", status: "coming_soon" } as const

const SOCIETY = {
  slug: "society-clubhouse",
  venue: "Society Clubhouse",
  city: "Toronto, ON",
  showType: "laugh_it_off",
} as const

export const PLANNED: Show[] = [
  { ...SOCIETY, ...SOON, date: "2027-02-25", time: "7 PM" },
  { ...SOCIETY, ...SOON, date: "2027-03-14", time: "7 PM" },
  { ...SOCIETY, ...SOON, date: "2027-04-18", time: "7 PM" },
]

/** Street address per venue slug, shown under the date. */
export const LIO_ADDRESS: Record<string, string> = {
  "comedy-bar-toronto": "945 Bloor St W",
  "society-clubhouse": "967 College St",
}

function todayYMD(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" })
}

/**
 * Upcoming PLANNED dates not yet in tour-dates.json. One rule for the page and
 * the waitlist route: any tour-dates row on the same date at the same venue
 * replaces it, whatever its time spelling ("7 PM" vs "7:00 PM") or showType.
 */
function plannedOnly(today: string): Show[] {
  const have = new Set(tourDates.map((s) => `${s.date}|${s.slug}`))
  return PLANNED.filter((s) => s.date >= today && !have.has(`${s.date}|${s.slug}`))
}

/** Every show a waitlist or presale sign-up may name: the tour list plus upcoming unlisted PLANNED dates. */
export function waitlistableShows(): Show[] {
  return [...tourDates, ...plannedOnly(todayYMD())]
}

/** Upcoming Laugh It Off dates (on or after `today`, YYYY-MM-DD), in order. */
export function laughItOffShows(today: string): Show[] {
  const listed = tourDates.filter((s) => s.showType === "laugh_it_off")
  return [...listed, ...plannedOnly(today)]
    .filter((s) => s.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""))
}

/** "Comedy Bar - Toronto" -> "Comedy Bar". */
export function lioVenueName(s: Show) {
  const suffix = ` - ${s.city.split(",")[0].trim()}`
  return s.venue.endsWith(suffix) ? s.venue.slice(0, -suffix.length) : s.venue
}

/** "Sat Jan 9" */
export function lioDate(ymd: string) {
  return new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).replace(",", "")
}
