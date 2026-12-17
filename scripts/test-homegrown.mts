// Tests for the Homegrown Tour page data (lib/homegrown.ts) and Notify Me logic
// (lib/homegrownNotify.ts). Run: npm run test:homegrown
import { test } from "node:test"
import assert from "node:assert/strict"
import { NOTIFY_CITIES, RELEASED, affFor, ticketUrl } from "../lib/homegrown.ts"
import { NOTIFY_TAG, SOURCE, joinNotify, tagNamesFor, validateNotify } from "../lib/homegrownNotify.ts"
import type { WaitlistKit } from "../lib/dayCareWaitlist.ts"

// The staged shows (build plan, Dec 2): never on the page until they open.
const STAGED = [
  "2005515788711", "2005515794729", "2005515799744", // Ottawa Fri 7:00, Fri 9:30, Sat 5:00
  "2005517504844", "2005517507853", // Vancouver Thu 7:00, 9:30
  "2005619749661", "2005619752670", // Montreal Wed 7:00, 9:30
]

test("aff: site by default, the three names only", () => {
  assert.equal(affFor(undefined), "site")
  assert.equal(affFor("che"), "che")
  assert.equal(affFor(" Jacob "), "jacob")
  assert.equal(affFor(["andrew", "che"]), "andrew")
  assert.equal(affFor("pack"), "site")
  assert.equal(affFor("<script>"), "site")
})

test("every Eventbrite button carries the aff; venue links are untouched", () => {
  for (const c of RELEASED) {
    for (const s of c.shows) {
      const url = ticketUrl(s, "che")
      if (s.eventbriteId) assert.equal(url, `https://www.eventbrite.ca/e/${s.eventbriteId}?aff=che`)
      else if (s.venueUrl) assert.equal(url, s.venueUrl)
      else assert.equal(url, "") // Tickets Soon: no link yet
      if (url) assert.match(url, /^https:\/\//)
    }
  }
})

test("no staged event id anywhere in the page data", () => {
  const blob = JSON.stringify(RELEASED)
  for (const id of STAGED) assert.ok(!blob.includes(id), `staged id ${id} is on the page`)
})

test("released Eventbrite shows: the seven from Dec 10 (six + Regina) + St. John's 4 (Dec 17)", () => {
  const ids = RELEASED.flatMap((c) => c.shows.map((s) => s.eventbriteId).filter(Boolean)).sort()
  assert.deepEqual(ids, [
    "2005497166010", "2005515784699", "2005517490802", "2005517503841", "2005618120789", "2005618321389",
    "2005922389866",
    "2006912887471", "2006913258581", "2006913259584", "2006913266605",
  ])
})

// ---- Notify Me -------------------------------------------------------------

type Sub = { id: number; state: string; fields: Record<string, string>; tags: Set<string> }

function fakeKit() {
  const subs = new Map<string, Sub>()
  const tags = [{ id: 1, name: "saskatoon, sk" }]
  const fail = new Set<string>()
  let nextSub = 100, nextTag = 50
  const kit: WaitlistKit = {
    async findSubscriber(email) {
      if (fail.has("find")) return undefined
      const s = subs.get(email.toLowerCase())
      return s ? { id: s.id, state: s.state, fields: { ...s.fields } } : null
    },
    async listTags() { return tags.map((t) => ({ ...t })) },
    async createTag(name) { const t = { id: nextTag++, name }; tags.push(t); return t.id },
    async subscriberTags(id) {
      const s = [...subs.values()].find((x) => x.id === id)
      return s ? [...s.tags] : []
    },
    async tagSubscribe(tagId, payload) {
      const name = tags.find((t) => t.id === tagId)!.name
      if (fail.has(`tag:${name}`)) return false
      const key = payload.email.toLowerCase()
      let s = subs.get(key)
      if (!s) { s = { id: nextSub++, state: "active", fields: {}, tags: new Set() }; subs.set(key, s) }
      s.tags.add(name)
      Object.assign(s.fields, payload.fields ?? {})
      return true
    },
  }
  return { kit, subs, tags, fail }
}

const valid = (body: Record<string, unknown>) => {
  const v = validateNotify(body, NOTIFY_CITIES)
  assert.ok(v.ok, JSON.stringify(v))
  return v.input
}

test("validate: city must be on the list, Other needs text, honeypot refused", () => {
  assert.equal(validateNotify({ email: "a@b.co", city: "Toronto, ON" }, NOTIFY_CITIES).ok, false)
  assert.equal(validateNotify({ email: "a@b.co", city: "Other", otherCity: "" }, NOTIFY_CITIES).ok, false)
  assert.equal(validateNotify({ email: "a@b.co", city: "Halifax, NS", hg_hp: "x" }, NOTIFY_CITIES).ok, false)
  assert.equal(validateNotify({ email: "nope", city: "Halifax, NS" }, NOTIFY_CITIES).ok, false)
  assert.ok(validateNotify({ email: "a@b.co", city: "Other", otherCity: "Thunder Bay" }, NOTIFY_CITIES).ok)
})

test("Regina links to its own Eventbrite event, and is not in Notify Me", () => {
  const r = RELEASED.find((c) => c.city === "Regina, SK")!
  assert.ok(r && r.shows.length === 1)
  assert.equal(ticketUrl(r.shows[0], "site"), "https://www.eventbrite.ca/e/2005922389866?aff=site")
  assert.ok(!(NOTIFY_CITIES as readonly string[]).includes("Regina, SK"))
})

test("tags: notify tag + city tag; Other gets only its notify tag", () => {
  assert.deepEqual(tagNamesFor("Regina, SK"), [`${NOTIFY_TAG} - Regina, SK`, "Regina, SK"])
  assert.deepEqual(tagNamesFor("Other"), [`${NOTIFY_TAG} - Other`])
})

test("new person: both tags, source homegrown, existing city tag reused", async () => {
  const k = fakeKit()
  const r = await joinNotify(k.kit, valid({ email: "New@x.com", city: "Saskatoon, SK" }))
  assert.deepEqual(r, { ok: true, city: "Saskatoon" })
  const s = k.subs.get("new@x.com")!
  assert.deepEqual([...s.tags].sort(), ["Homegrown 2027 Notify - Saskatoon, SK", "saskatoon, sk"].sort())
  assert.equal(s.fields.source, SOURCE)
  assert.equal(k.tags.filter((t) => t.name.toLowerCase() === "saskatoon, sk").length, 1)
})

test("existing person: source and city field left alone", async () => {
  const k = fakeKit()
  k.subs.set("old@x.com", { id: 7, state: "active", fields: { source: "thepack", city: "Toronto" }, tags: new Set() })
  const r = await joinNotify(k.kit, valid({ email: "old@x.com", city: "Halifax, NS" }))
  assert.ok(r.ok)
  assert.deepEqual(k.subs.get("old@x.com")!.fields, { source: "thepack", city: "Toronto" })
})

test("bounced person is never retried; a failed tag is never reported as success", async () => {
  const k = fakeKit()
  k.subs.set("b@x.com", { id: 8, state: "bounced", fields: {}, tags: new Set() })
  assert.equal((await joinNotify(k.kit, valid({ email: "b@x.com", city: "Moncton, NB" }))).ok, false)
  k.fail.add("tag:Moncton, NB")
  assert.equal((await joinNotify(k.kit, valid({ email: "c@x.com", city: "Moncton, NB" }))).ok, false)
})

test("St. John's: 4 shows, each on its own Eventbrite event with the aff code", () => {
  const r = RELEASED.find((c) => c.city === "St. John's, NL")!
  assert.ok(r && r.shows.length === 4)
  assert.equal(ticketUrl(r.shows[1], "che"), "https://www.eventbrite.ca/e/2006913258581?aff=che")
  assert.equal(new Set(r.shows.map((s) => s.label)).size, 4)
})
