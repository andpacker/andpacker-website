// Pure helpers behind the home page Tour Dates list (components/TourDates.tsx):
// grouping a venue's back-to-back shows into one row, the row's date labels,
// city search and NEAR ME distances. No React here so it can be tested alone.

import type { Show } from "@/lib/tour"

export interface ShowGroup {
  key: string
  city: string
  venue: string
  showType?: Show["showType"]
  shows: Show[]
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
const LONG_MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"]
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

// The feed's date is the venue's local calendar date ("2026-12-31") and its time
// is the venue's local time ("10 PM"). Both are used as plain text, never turned
// into a moment in the visitor's time zone, so a late show can't slide a day.
function parts(date: string) {
  const [y, m, d] = date.split("-").map(Number)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return { y, m, d, weekday }
}

function dayNumber(date: string) {
  const { y, m, d } = parts(date)
  return Date.UTC(y, m - 1, d) / 86400000
}

// "7:30 PM" -> minutes, for ordering a double header. Unknown times sort last.
function minutes(time?: string) {
  const t = time?.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i)
  if (!t) return 24 * 60
  let h = Number(t[1]) % 12
  if (t[3].toUpperCase() === "PM") h += 12
  return h * 60 + Number(t[2] ?? 0)
}

export function sortShows(shows: Show[]) {
  return [...shows].sort((a, b) => a.date.localeCompare(b.date) || minutes(a.time) - minutes(b.time))
}

// Shows at the same venue (same slug and show type) on the same day or on
// back-to-back days become one row. A gap of a day or more starts a new row.
export function groupShows(shows: Show[]): ShowGroup[] {
  const groups: ShowGroup[] = []
  const open = new Map<string, ShowGroup>()
  for (const show of sortShows(shows)) {
    const id = `${show.slug}|${show.showType ?? ""}`
    const g = open.get(id)
    const last = g?.shows[g.shows.length - 1]
    if (g && last && dayNumber(show.date) - dayNumber(last.date) <= 1) {
      g.shows.push(show)
      continue
    }
    const fresh: ShowGroup = {
      key: `${id}|${show.date}|${show.time ?? ""}`,
      city: show.city,
      venue: show.venue,
      showType: show.showType,
      shows: [show],
    }
    open.set(id, fresh)
    groups.push(fresh)
  }
  return groups
}

export function groupDates(g: ShowGroup) {
  const days = [...new Set(g.shows.map((s) => s.date))]
  const first = parts(days[0])
  const last = parts(days[days.length - 1])
  if (days.length === 1) return { date: `${MONTHS[first.m - 1]} ${first.d}`, weekday: DAYS[first.weekday] }
  const join = days.length === 2 ? " & " : " to "
  const end = first.m === last.m ? `${last.d}` : `${MONTHS[last.m - 1]} ${last.d}`
  return {
    date: `${MONTHS[first.m - 1]} ${first.d}${join}${end}`,
    weekday: `${DAYS[first.weekday]} to ${DAYS[last.weekday]}`,
  }
}

export function monthHeading(date: string) {
  const { y, m } = parts(date)
  return `${LONG_MONTHS[m - 1]} ${y}`
}

// "Fri, Jan 15 · 8 PM"
export function showLine(show: Show) {
  const { m, d, weekday } = parts(show.date)
  const day = DAYS[weekday][0] + DAYS[weekday].slice(1).toLowerCase()
  const mon = MONTHS[m - 1][0] + MONTHS[m - 1].slice(1).toLowerCase()
  return `${day}, ${mon} ${d}${show.time ? ` · ${show.time}` : ""}`
}

// Lower case, accents off, dots and commas off: "montreal" finds "Montréal, QC",
// "st louis" finds "St. Louis, MO", "toronto on" finds "Toronto, ON".
export function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim()
}

// Matches the start of the city, of the province or state, or of the whole label,
// and the start of any word in the city ("louis" finds St. Louis).
export function cityMatches(city: string, query: string) {
  const q = normalize(query)
  if (!q) return true
  const [rawName, rawRegion = ""] = city.split(",")
  const name = normalize(rawName)
  return normalize(city).startsWith(q) || normalize(rawRegion).startsWith(q) || name.split(/[\s-]+/).some((w) => w.startsWith(q))
}

export function summary(shows: Show[]) {
  const cities = new Set(shows.map((s) => s.city))
  return { shows: shows.length, cities: cities.size, onlyCity: cities.size === 1 ? [...cities][0] : null }
}

export function count(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

export type LatLng = [number, number]

export function distanceKm(a: LatLng, b: LatLng) {
  const rad = (x: number) => (x * Math.PI) / 180
  const dLat = rad(b[0] - a[0])
  const dLng = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

// "165 mi away" for US English browsers, km for everyone else.
export function distanceLabel(km: number, miles: boolean) {
  const n = miles ? km / 1.609344 : km
  const unit = miles ? "mi" : "km"
  return n < 10 ? `Under 10 ${unit} away` : `${Math.round(n).toLocaleString("en-US")} ${unit} away`
}
