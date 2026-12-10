import type { Metadata } from "next"
import Nav from "@/components/Nav"
import Image from "next/image"
import Footer from "@/components/Footer"
import HomegrownNotifyForm from "@/components/HomegrownNotifyForm"
import { RELEASED, affFor, ticketUrl } from "@/lib/homegrown"

// The Homegrown Comedy Tour 2027 (Andrew Packer, Che Durena, Jacob Balshin).
// Cities and links: lib/homegrown.ts. Ticket buttons on our own Eventbrite events
// carry ?aff=: "site" by default, or andrew / che / jacob when the page is opened
// as /homegrown?from=che (each person's bio link). Billing order on our own
// pieces: Andrew, Che, Jacob. Never "sold out" here.

const PAGE_URL = "https://andpacker.com/homegrown"
const TITLE = "The Homegrown Comedy Tour 2027 | Andrew Packer, Che Durena, Jacob Balshin"
const DESCRIPTION =
  "Before the 10 million followers, it was three Canadian comics and a lot of highway. Now they're back for one tour. Every city and ticket link."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PAGE_URL, siteName: "Andrew Packer", type: "website" },
}

export default async function HomegrownPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const aff = affFor((await searchParams).from)

  return (
    <>
      <Nav />
      <main className="bg-[#0A0A0A]">
        <section className="pt-28 pb-12 px-6 text-center">
          <p className="font-[family-name:var(--font-display)] font-extrabold text-white tracking-[0.15em] uppercase text-lg md:text-2xl mb-3">
            Andrew Packer, Che Durena &amp; Jacob Balshin
          </p>
          <h1 className="font-[family-name:var(--font-display)] font-extrabold text-white uppercase leading-none text-[clamp(3rem,11vw,6rem)] tracking-tight mb-5">
            The Homegrown Comedy Tour
          </h1>
          <p className="text-white/85 text-lg md:text-xl leading-relaxed max-w-xl mx-auto">
            Before the 10 million followers, it was three Canadian comics and a lot of highway. Now
            they&apos;re back for one tour.
          </p>

          {/* The approved v2 4x5 tour poster (Dec 7). */}
          <div className="mt-10 mx-auto w-full max-w-md">
            <Image
              src="/homegrown-tour-2027-poster.jpg"
              alt="Homegrown Live Comedy Tour 2027 poster: Andrew Packer, Che Durena and Jacob Balshin. Montreal Mar 4, Ottawa Mar 6, Toronto Mar 12 + 13, Vancouver Mar 19, Victoria Mar 20, Calgary Apr 7 + 11, Edmonton Apr 8-10, Regina May 1."
              width={1080}
              height={1350}
              priority
              sizes="(min-width: 768px) 448px, 100vw"
              className="w-full h-auto"
            />
          </div>
        </section>

        <section aria-labelledby="dates" className="px-6 pb-20">
          <h2
            id="dates"
            className="font-[family-name:var(--font-display)] font-extrabold text-white uppercase text-3xl md:text-4xl text-center mb-8"
          >
            Tour Dates
          </h2>
          <ul className="max-w-3xl mx-auto divide-y divide-[#222] border-y border-[#222]">
            {RELEASED.map((c) => (
              <li key={c.city} className="py-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
                <div className="flex-1">
                  <p className="font-[family-name:var(--font-display)] font-extrabold text-white uppercase text-2xl leading-tight">
                    {c.city}
                  </p>
                  <p className="text-[#888] text-sm">
                    {c.dates} · {c.venue}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {c.shows.map((s) =>
                    !ticketUrl(s, aff) ? (
                      <span
                        key={s.label}
                        className="border border-white/40 text-white font-[family-name:var(--font-display)] font-bold uppercase tracking-widest text-sm px-5 py-3"
                      >
                        {s.label}
                      </span>
                    ) : (
                    <a
                      key={s.label}
                      href={ticketUrl(s, aff)}
                      target="_blank"
                      rel="noopener"
                      data-ticket
                      className="bg-[#0D41CB] hover:bg-[#0b35a8] text-white font-[family-name:var(--font-display)] font-bold uppercase tracking-widest text-sm px-5 py-3 transition-colors"
                    >
                      {s.eventbriteId ? `${s.label} Tickets` : s.label}
                    </a>
                    )
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="notify" className="px-6 py-20 bg-[#0D41CB]">
          <div className="max-w-xl mx-auto text-center">
            <h2
              id="notify"
              className="font-[family-name:var(--font-display)] font-extrabold text-white uppercase text-3xl md:text-4xl mb-3"
            >
              More Cities This Spring
            </h2>
            <p className="text-white/85 text-lg mb-8">
              More cities are coming. Pick the one you&apos;d go to and I&apos;ll email you when
              tickets go on sale there.
            </p>
            <HomegrownNotifyForm />
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
