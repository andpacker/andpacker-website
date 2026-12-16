import type { Metadata } from "next"
import Image from "next/image"
import Nav from "@/components/Nav"
import Footer from "@/components/Footer"
import LaughItOffDates from "@/components/LaughItOffDates"
import { laughItOffShows } from "@/lib/laughitoff"
import { getTodayYMD } from "@/app/shows/[slug]/venueShows"

// Laugh It Off live (andpacker.com/laughitoff): every planned date, like
// /homegrown. Dates and statuses: lib/laughitoff.ts. Copy is the approved
// Laugh It Off landing copy (showDetails.ts LIO_LANDING). The therapist is only
// ever "an actual therapist of 35 years": no name, no family relationship,
// never "licensed". Faces-free artwork only (US visa safety, as on the US page).

// Hourly, so a passed date drops off. tour-dates.json is bundled at build, so
// punchup status changes arrive with the scraper's next commit (a redeploy).
export const revalidate = 3600

const PAGE_URL = "https://andpacker.com/laughitoff"
const TITLE = "Laugh It Off Live 2027 | Comedy Therapy with a Real Therapist | Andrew Packer"
const DESCRIPTION =
  "Laugh It Off: comedy therapy with a real therapist, live in Toronto. Comedians take on the audience's real-life problems, and an actual therapist of 35 years helps everyone make sense of them. Every date and ticket link."
const OG_IMAGE = {
  url: "https://andpacker.com/laugh-it-off-banner-nofaces.jpg",
  width: 1920,
  height: 1080,
  alt: "Laugh It Off, a group therapy comedy show with an actual therapist of 35 years",
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "Andrew Packer",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] },
}

export default function LaughItOffLivePage() {
  const shows = laughItOffShows(getTodayYMD())

  return (
    <>
      <Nav />
      <main className="bg-[#0A0A0A]">
        <section className="pt-28 pb-12 px-6 text-center">
          <p className="font-[family-name:var(--font-display)] font-extrabold text-[#FBBF24] tracking-[0.15em] uppercase text-lg md:text-2xl mb-3">
            Comedy Therapy with a Real Therapist
          </p>
          <h1 className="font-[family-name:var(--font-display)] font-extrabold text-white uppercase leading-none text-[clamp(3rem,11vw,6rem)] tracking-tight mb-5">
            Laugh It Off Live
          </h1>
          <p className="text-white/85 text-lg md:text-xl leading-relaxed max-w-xl mx-auto">
            Bring a problem, or just come to laugh. Comedians take on the audience&apos;s
            real-life problems. An actual therapist of 35 years helps everyone make sense of
            them. Part stand-up, part therapy.
          </p>

          <div className="mt-10 mx-auto w-full max-w-2xl">
            <Image
              src="/laugh-it-off-banner-nofaces.jpg"
              alt={OG_IMAGE.alt}
              width={1920}
              height={1080}
              priority
              sizes="(min-width: 768px) 672px, 100vw"
              className="w-full h-auto"
            />
          </div>
        </section>

        <section aria-labelledby="dates" className="px-6 pb-20">
          <h2
            id="dates"
            className="font-[family-name:var(--font-display)] font-extrabold text-white uppercase text-3xl md:text-4xl text-center mb-8"
          >
            2027 Dates
          </h2>
          <LaughItOffDates shows={shows} />
        </section>
      </main>
      <Footer />
    </>
  )
}
