import {
  createTag,
  findSubscriberAnyState,
  getSubscriberTags,
  listTags,
  tagSubscriber,
} from "@/lib/kit"
import type { WaitlistKit } from "@/lib/dayCareWaitlist"
import { NOTIFY_CITIES } from "@/lib/homegrown"
import { GENERIC_ERROR, joinNotify, validateNotify } from "@/lib/homegrownNotify"

// Homegrown Tour 2027 Notify Me (andpacker.com/homegrown). The rules live in
// lib/homegrownNotify.ts; this file only wires in Kit. Same shape as
// app/api/daycare-waitlist/route.ts.

function crossSite(req: Request): boolean {
  const origin = req.headers.get("origin")
  if (!origin) return false
  try {
    return new URL(origin).host !== req.headers.get("host")
  } catch {
    return true
  }
}

export async function POST(req: Request) {
  if (crossSite(req)) return Response.json({ error: GENERIC_ERROR }, { status: 403 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 })
  }

  const checked = validateNotify(body, NOTIFY_CITIES)
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 })

  const apiSecret = process.env.KIT_API_SECRET
  if (!apiSecret) {
    console.error("homegrown-notify: KIT_API_SECRET missing")
    return Response.json({ error: GENERIC_ERROR }, { status: 500 })
  }

  const kit: WaitlistKit = {
    findSubscriber: (email) => findSubscriberAnyState(apiSecret, email),
    listTags: () => listTags(apiSecret),
    createTag: (name) => createTag(apiSecret, name),
    subscriberTags: (id) => getSubscriberTags(apiSecret, id),
    tagSubscribe: (tagId, payload) => tagSubscriber(apiSecret, tagId, payload),
    pause: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  }

  try {
    const result = await joinNotify(kit, checked.input)
    if (!result.ok) {
      console.error(`homegrown-notify: ${result.reason}`)
      return Response.json({ error: GENERIC_ERROR }, { status: 502 })
    }
    return Response.json({ success: true, city: result.city })
  } catch {
    console.error("homegrown-notify: unexpected error")
    return Response.json({ error: GENERIC_ERROR }, { status: 500 })
  }
}
