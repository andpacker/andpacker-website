"use client"

import { useEffect, useState } from "react"

// Homegrown Tour presale line on /thepack (D5). Shows only from Mon Dec 7 00:00 ET
// until the public announce, Thu Dec 10 8:30 PM ET, so an early or late deploy
// never shows it out of its window. Client-side because /thepack is a static page.
const START = Date.parse("2026-12-07T00:00:00-05:00")
const END = Date.parse("2026-12-10T20:30:00-05:00")

export default function PresaleLine() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const now = Date.now()
    setShow(now >= START && now < END)
  }, [])
  if (!show) return null
  return (
    <p data-presale-line className="text-white font-semibold text-base md:text-lg bg-[#0D41CB] px-4 py-3 mb-6">
      Homegrown Tour presale: Tue Dec 8, 8:30 PM ET. Join to get the link.
    </p>
  )
}
