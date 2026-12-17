#!/usr/bin/env node
// Fills data/city-coords.json with a [lat, lng] for every city in
// data/tour-dates.json that it does not have yet. NEAR ME on the home page reads
// that file. Runs in the tour sync workflow after the scraper, so a new city gets
// placed once and is never looked up again. Lookups use OpenStreetMap Nominatim
// (one request a second, per its usage policy).
//
// It never fails the sync: a city it cannot place is left out of the file, and the
// site lists that city's shows last under NEAR ME. Hand-fix a wrong spot by editing
// the file; the script never overwrites an entry that is already there.

const fs = require("fs")
const path = require("path")

const ROOT = path.join(__dirname, "..")
const DATES = path.join(ROOT, "data", "tour-dates.json")
const COORDS = path.join(ROOT, "data", "city-coords.json")

const CA = new Set(["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"])

function query(city) {
  const region = city.split(",").pop().trim()
  if (CA.has(region)) return `${city}, Canada`
  if (/^[A-Z]{2}$/.test(region)) return `${city}, USA`
  return city
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function lookup(city) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query(city))}`
  const res = await fetch(url, { headers: { "User-Agent": "andpacker-website-tour-geocoder/1.0" } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const hits = await res.json()
  if (!hits.length) return null
  return [Math.round(Number(hits[0].lat) * 1e4) / 1e4, Math.round(Number(hits[0].lon) * 1e4) / 1e4]
}

async function main() {
  const shows = JSON.parse(fs.readFileSync(DATES, "utf8"))
  const coords = fs.existsSync(COORDS) ? JSON.parse(fs.readFileSync(COORDS, "utf8")) : {}
  const missing = [...new Set(shows.map((s) => s.city))].filter((c) => !coords[c])
  if (!missing.length) return console.log("geocode: every city already placed")
  for (const city of missing) {
    try {
      const ll = await lookup(city)
      if (ll) {
        coords[city] = ll
        console.log(`geocode: ${city} -> ${ll.join(", ")}`)
      } else console.log(`geocode: no match for ${city}, it will list last under NEAR ME`)
    } catch (e) {
      console.log(`geocode: lookup failed for ${city} (${e.message}), will retry next sync`)
    }
    await sleep(1100)
  }
  const sorted = Object.fromEntries(Object.entries(coords).sort(([a], [b]) => a.localeCompare(b)))
  fs.writeFileSync(COORDS, JSON.stringify(sorted, null, 2) + "\n")
}

main().catch((e) => {
  console.log(`geocode: skipped (${e.message})`)
})
