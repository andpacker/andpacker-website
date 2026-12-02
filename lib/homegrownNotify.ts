// Notify Me for Homegrown Tour 2027 spring cities (andpacker.com/homegrown).
//
// Same pattern as the Day Care Comedy waitlist (lib/dayCareWaitlist.ts, D15):
// email + the city someone would attend, fixed tag names, success only after Kit
// reads the person back active with every tag. Pure logic; the route passes Kit in
// and scripts/test-homegrown.mts runs it against a fake Kit.
//
// Tags for a listed city: `Homegrown 2027 Notify - <City, PR>` and the general
// `<City, PR>` tag. "Other" gets `Homegrown 2027 Notify - Other` only (no city tag,
// typed text is never turned into a tag). The custom field `source` is set to
// "homegrown" only for a NEW subscriber, so nobody's first-touch source is
// overwritten. The `city` field is never written (it is where people live).

import type { KitSub, WaitlistKit } from "./dayCareWaitlist.ts"

export const NOTIFY_TAG = "Homegrown 2027 Notify"
export const OTHER_CITY = "Other"
export const SOURCE = "homegrown"

export const CONSENT_TEXT =
  "By signing up, you agree to get Homegrown Tour emails from Andrew Packer, including when tickets go on sale near you. You can unsubscribe at any time."

export const GENERIC_ERROR =
  "We couldn't add this email. Try another address, or email info@andpacker.com."

const MAX_EMAIL = 254
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/
const OTHER_RE = /^[\p{L}\p{M}][\p{L}\p{M} .,'’()-]{1,79}$/u
const NEVER_RETRY = new Set(["bounced", "complained", "blocked"])
const lower = (s: string) => s.toLowerCase()

export type NotifyInput = { email: string; city: string } // city = a listed city or OTHER_CITY

export type NotifyValidation = { ok: true; input: NotifyInput } | { ok: false; error: string }

export function validateNotify(body: unknown, cities: readonly string[]): NotifyValidation {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Bad request." }
  }
  const b = body as Record<string, unknown>
  const hp = b.hg_hp
  if (hp !== undefined && hp !== null && !(typeof hp === "string" && hp.trim() === "")) {
    return { ok: false, error: GENERIC_ERROR }
  }
  const email = typeof b.email === "string" ? b.email.trim() : ""
  if (!email || email.length > MAX_EMAIL || !EMAIL_RE.test(email)) {
    return { ok: false, error: "Enter a valid email address." }
  }
  const city = typeof b.city === "string" ? b.city.trim() : ""
  if (city === OTHER_CITY) {
    const text = typeof b.otherCity === "string" ? b.otherCity.replace(/\s+/g, " ").trim() : ""
    if (!OTHER_RE.test(text)) return { ok: false, error: "Type the city you'd attend." }
    return { ok: true, input: { email, city: OTHER_CITY } }
  }
  if (!cities.includes(city)) {
    return { ok: false, error: "Choose a city from the list, or pick Other." }
  }
  return { ok: true, input: { email, city } }
}

export function tagNamesFor(city: string): string[] {
  return city === OTHER_CITY
    ? [`${NOTIFY_TAG} - ${OTHER_CITY}`]
    : [`${NOTIFY_TAG} - ${city}`, city]
}

export type NotifyResult = { ok: true; city: string } | { ok: false; reason: string }

export async function joinNotify(kit: WaitlistKit, input: NotifyInput): Promise<NotifyResult> {
  const wanted = tagNamesFor(input.city)

  const existing = await kit.findSubscriber(input.email)
  if (existing === undefined) return { ok: false, reason: "lookup failed" }
  if (existing && NEVER_RETRY.has(lower(existing.state))) {
    return { ok: false, reason: `state ${existing.state}` }
  }

  const all = await kit.listTags()
  if (!all) return { ok: false, reason: "tag list failed" }
  const ids: number[] = []
  for (const name of wanted) {
    const found = all.find((t) => lower(t.name) === lower(name))
    const id = found ? found.id : await kit.createTag(name)
    if (id == null) return { ok: false, reason: `tag create failed: ${name}` }
    ids.push(id)
  }

  let have = new Set<string>()
  if (existing) {
    const tags = await kit.subscriberTags(existing.id)
    if (!tags) return { ok: false, reason: "subscriber tags failed" }
    have = new Set(tags.map(lower))
  }

  const active = existing ? lower(existing.state) === "active" : false
  let first = true
  for (let i = 0; i < wanted.length; i++) {
    if (active && have.has(lower(wanted[i]))) continue
    const payload: { email: string; fields?: Record<string, string> } = { email: input.email }
    // Only a brand-new person gets source; their first call creates them.
    if (first && !existing) payload.fields = { source: SOURCE }
    if (!(await kit.tagSubscribe(ids[i], payload))) {
      return { ok: false, reason: `tag failed: ${wanted[i]}` }
    }
    first = false
  }

  let problem = await readBack(kit, input.email, wanted)
  if (problem) {
    await kit.pause?.(800)
    problem = await readBack(kit, input.email, wanted)
  }
  if (problem) return { ok: false, reason: problem }
  return { ok: true, city: input.city === OTHER_CITY ? "your city" : input.city.split(",")[0].trim() }
}

async function readBack(kit: WaitlistKit, email: string, wanted: string[]): Promise<string | null> {
  const after: KitSub | null | undefined = await kit.findSubscriber(email)
  if (!after) return "not found after signup"
  if (lower(after.state) !== "active") return `state ${after.state} after signup`
  const tags = await kit.subscriberTags(after.id)
  if (!tags) return "read-back tags failed"
  const have = new Set(tags.map(lower))
  const missing = wanted.filter((t) => !have.has(lower(t)))
  return missing.length ? `missing after signup: ${missing.join(", ")}` : null
}
