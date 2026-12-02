"use client"

import { useState } from "react"
import { NOTIFY_CITIES } from "@/lib/homegrown"
import { CONSENT_TEXT, GENERIC_ERROR, OTHER_CITY } from "@/lib/homegrownNotify"

// Notify Me for Homegrown Tour spring cities. Posts to /api/homegrown-notify,
// which answers success only once Kit has the person active with every tag.
// A plain select: the list is short (the /daycarecomedy picker is for ~60 cities).

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

function trackLead() {
  const w = window as unknown as { fbq?: (...args: unknown[]) => void }
  if (typeof w.fbq !== "function") return
  try {
    w.fbq("track", "Lead", { content_name: "Homegrown 2027 Notify" })
  } catch {
    // A broken pixel must never affect the sign-up.
  }
}

export default function HomegrownNotifyForm() {
  const [email, setEmail] = useState("")
  const [city, setCity] = useState("")
  const [otherCity, setOtherCity] = useState("")
  const [hp, setHp] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [error, setError] = useState("")
  const [joined, setJoined] = useState("")

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.")
    if (!city) return setError("Choose a city, or pick Other.")
    if (city === OTHER_CITY && otherCity.trim().length < 2) return setError("Type the city you'd attend.")

    setStatus("loading")
    try {
      const res = await fetch("/api/homegrown-notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), city, otherCity: otherCity.trim(), hg_hp: hp }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success && typeof data.city === "string") {
        setJoined(data.city)
        setStatus("success")
        trackLead()
      } else {
        setError(typeof data.error === "string" ? data.error : GENERIC_ERROR)
        setStatus("error")
      }
    } catch {
      setError("Connection problem. Check your signal and try again.")
      setStatus("error")
    }
  }

  if (status === "success") {
    return (
      <div role="status" className="py-6 text-center">
        <p className="text-white font-[family-name:var(--font-display)] font-bold text-2xl uppercase tracking-wide">
          You&apos;re on the list for {joined}.
        </p>
        <p className="text-white/70 mt-2">I&apos;ll email you when tickets go on sale.</p>
      </div>
    )
  }

  const field =
    "w-full bg-white/10 border border-white/30 text-white placeholder-white/50 px-5 py-4 outline-none focus:border-white transition-colors text-base"
  const label = "block text-left text-sm font-semibold text-white mb-1.5"

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 max-w-md mx-auto text-left">
      <div>
        <label htmlFor="hg-email" className={label}>Email address</label>
        <input
          id="hg-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={field}
        />
      </div>
      <div>
        <label htmlFor="hg-city" className={label}>Which city would you attend?</label>
        <select
          id="hg-city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className={`${field} appearance-none`}
        >
          <option value="" className="bg-[#0A0A0A]">Choose a city</option>
          {NOTIFY_CITIES.map((c) => (
            <option key={c} value={c} className="bg-[#0A0A0A]">{c}</option>
          ))}
          <option value={OTHER_CITY} className="bg-[#0A0A0A]">Other / nearby city</option>
        </select>
      </div>
      {city === OTHER_CITY && (
        <div>
          <label htmlFor="hg-other" className={label}>Your city</label>
          <input
            id="hg-other"
            type="text"
            maxLength={80}
            autoComplete="address-level2"
            value={otherCity}
            onChange={(e) => setOtherCity(e.target.value)}
            className={field}
          />
        </div>
      )}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor="hg-hp">Leave this empty</label>
        <input id="hg-hp" type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
      </div>
      {error && (
        <p role="alert" className="text-white/80 text-sm bg-white/10 px-4 py-3">{error}</p>
      )}
      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full bg-white text-[#0D41CB] hover:bg-white/90 disabled:opacity-60 font-[family-name:var(--font-display)] font-bold uppercase tracking-widest text-sm px-8 py-4 transition-colors"
      >
        {status === "loading" ? "Saving..." : "Notify Me"}
      </button>
      <p className="text-xs leading-relaxed text-white/50 text-center">
        {CONSENT_TEXT}{" "}
        <a href="/privacy" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">
          Privacy
        </a>
      </p>
    </form>
  )
}
