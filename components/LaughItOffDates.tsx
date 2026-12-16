"use client";

import { useState } from "react";
import type { Show } from "@/lib/tour";
import WaitlistForm from "@/components/WaitlistForm";
import { ComingSoonTag, LowTicketsTag, SoldOutTag } from "@/components/ShowTypeBadge";
import { LIO_ADDRESS, lioDate, lioVenueName } from "@/lib/laughitoff";

// The date list on /laughitoff. Same buttons as the homepage tour list
// (components/TourDates.tsx): blue Get Tickets when on sale, Notify Me First
// (tickets soon) or Join Waitlist (sold out) opening the same WaitlistForm.

function showKey(s: Show) {
  return `${s.date}|${s.slug}|${s.time ?? ""}`;
}

export default function LaughItOffDates({ shows }: { shows: Show[] }) {
  const [open, setOpen] = useState<string | null>(null);

  if (shows.length === 0) {
    return (
      <p className="text-[#888] text-center">New dates soon.</p>
    );
  }

  return (
    <ul className="max-w-3xl mx-auto divide-y divide-[#222] border-y border-[#222]">
      {shows.map((s) => {
        const k = showKey(s);
        const isOpen = open === k;
        const list = s.status === "sold_out" || s.status === "coming_soon";
        const soon = s.status === "coming_soon";
        const address = LIO_ADDRESS[s.slug];
        return (
          <li key={k} className="py-5">
            <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
              <div className="flex-1">
                <p className="font-[family-name:var(--font-display)] font-extrabold text-white uppercase text-2xl leading-tight">
                  {lioDate(s.date)}
                  {s.time ? ` · ${s.time}` : ""}
                </p>
                <p className="text-[#888] text-sm">
                  {lioVenueName(s)}
                  {address ? `, ${address}` : ""}, {s.city.split(",")[0]}
                </p>
                {soon && <ComingSoonTag />}
                {s.status === "low_tickets" && <LowTicketsTag />}
                {s.status === "sold_out" && <SoldOutTag />}
              </div>
              <div>
                {list ? (
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : k)}
                    aria-expanded={isOpen}
                    className="ring-1 ring-inset ring-white text-white hover:bg-white hover:text-black font-[family-name:var(--font-display)] font-bold uppercase tracking-widest text-sm px-5 py-3 transition-colors"
                  >
                    {soon ? "Notify Me First" : "Join Waitlist"}
                  </button>
                ) : (
                  <a
                    href={s.ticketUrl}
                    target="_blank"
                    rel="noopener"
                    data-ticket
                    className="inline-block bg-[#0D41CB] hover:bg-[#0b35a8] text-white font-[family-name:var(--font-display)] font-bold uppercase tracking-widest text-sm px-5 py-3 transition-colors"
                  >
                    Get Tickets
                  </a>
                )}
              </div>
            </div>
            {isOpen && <WaitlistForm show={s} />}
          </li>
        );
      })}
    </ul>
  );
}
