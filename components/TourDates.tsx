"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { tourDates, type Show } from "@/lib/tour";
import cityCoords from "@/data/city-coords.json";
import ShowTypeBadge, { ComingSoonTag, LowTicketsTag, SoldOutTag } from "@/components/ShowTypeBadge";
import { getTodayYMD } from "@/app/shows/[slug]/venueShows";
import WaitlistForm from "@/components/WaitlistForm";
import {
  cityMatches,
  count,
  distanceKm,
  distanceLabel,
  groupDates,
  groupShows,
  monthHeading,
  showLine,
  summary,
  type LatLng,
  type ShowGroup,
} from "@/lib/tourList";

const COORDS = cityCoords as unknown as Record<string, LatLng>;
const DISPLAY = "font-[family-name:var(--font-display)]";
const BLUE = "#0D41CB";

// One per show; a same-night double header shares date + slug, so time is in it.
function showKey(show: Show) {
  return `${show.date}|${show.slug}|${show.time ?? ""}`;
}

function PinIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}>
      <path d="M12 21s-7-6.2-7-12a7 7 0 1 1 14 0c0 5.8-7 12-7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </svg>
  );
}

// One show inside an open row: its day and time, then the way in. On sale and low
// tickets get BUY TICKETS (the same link the old Get Tickets used); sold out says
// SOLD OUT and keeps the waitlist; coming soon keeps Notify Me.
function ShowLine({ show, waitlistOpen, onToggleWaitlist }: { show: Show; waitlistOpen: boolean; onToggleWaitlist: () => void }) {
  const soldOut = show.status === "sold_out";
  const soon = show.status === "coming_soon";
  return (
    <div className="py-4 border-b border-[#2a2a2a] last:border-b-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-white">{showLine(show)}</div>
          <div className="flex flex-wrap gap-x-1.5">
            {show.status === "low_tickets" && <LowTicketsTag />}
            {soon && <ComingSoonTag />}
          </div>
        </div>
        {soldOut ? (
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <span className={`${DISPLAY} font-bold uppercase tracking-widest text-base text-[#888] px-2 py-3`}>Sold Out</span>
            <button
              type="button"
              onClick={onToggleWaitlist}
              aria-expanded={waitlistOpen}
              className="text-xs uppercase tracking-widest text-white underline underline-offset-4"
            >
              Join waitlist
            </button>
          </div>
        ) : soon ? (
          <button
            type="button"
            onClick={onToggleWaitlist}
            aria-expanded={waitlistOpen}
            className={`${DISPLAY} flex-shrink-0 ring-1 ring-inset ring-white text-white hover:bg-white hover:text-black font-bold uppercase tracking-widest text-base px-5 py-3 transition-colors`}
          >
            Notify Me
          </button>
        ) : (
          <a
            href={show.ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Buy tickets, ${show.city}, ${showLine(show)}`}
            className={`${DISPLAY} flex-shrink-0 bg-[#0D41CB] hover:bg-[#0b35a8] text-white font-bold uppercase tracking-widest text-base px-5 py-3 transition-colors`}
          >
            Buy Tickets
          </a>
        )}
      </div>
      {waitlistOpen && <WaitlistForm show={show} />}
    </div>
  );
}

export default function TourDates() {
  const [query, setQuery] = useState("");
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [openWaitlist, setOpenWaitlist] = useState<string | null>(null);
  // The visitor's spot stays in this component's memory for the visit: never
  // sent anywhere, never written to storage.
  const [here, setHere] = useState<LatLng | null>(null);
  const [nearMe, setNearMe] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locateFailed, setLocateFailed] = useState(false);
  const [miles, setMiles] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  // Each NEAR ME attempt gets a number; a late answer from an older attempt is ignored.
  const attempt = useRef(0);

  useEffect(() => {
    setMiles(navigator.language === "en-US");
  }, []);

  // Past shows drop off after mount, not during render: the home page is built
  // once at deploy, so filtering on the server would freeze yesterday's list into
  // the HTML and the browser's first render would disagree with it. A show stays
  // listed through its own day (Toronto calendar date, like the /shows pages),
  // so a 10 PM show is still there at 9 PM.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    setToday(getTodayYMD());
  }, []);
  const upcomingShows = useMemo(
    () => (today ? tourDates.filter((s) => s.date >= today) : tourDates),
    [today]
  );
  const total = summary(upcomingShows);

  const matching = useMemo(() => upcomingShows.filter((s) => cityMatches(s.city, query)), [upcomingShows, query]);
  const groups = useMemo(() => groupShows(matching), [matching]);

  const distances = useMemo(() => {
    const out = new Map<string, number>();
    if (!here) return out;
    for (const g of groups) {
      const spot = COORDS[g.city];
      if (spot) out.set(g.key, distanceKm(here, spot));
    }
    return out;
  }, [groups, here]);

  const showNear = nearMe && here !== null;
  const ordered: ShowGroup[] = showNear
    ? [...groups].sort((a, b) => (distances.get(a.key) ?? Infinity) - (distances.get(b.key) ?? Infinity))
    : groups;

  function failLocate() {
    attempt.current++;
    setLocating(false);
    setNearMe(false);
    setLocateFailed(true);
    searchRef.current?.focus();
  }

  function toggleNearMe() {
    if (locating) return;
    if (nearMe) {
      setNearMe(false);
      return;
    }
    setLocateFailed(false);
    setQuery("");
    if (here) {
      setNearMe(true);
      return;
    }
    if (!("geolocation" in navigator)) return failLocate();
    setLocating(true);
    const mine = ++attempt.current;
    // The browser's own timeout only starts once permission is given, so a prompt
    // that is ignored or dismissed would never answer. Our own 8 second limit
    // covers that.
    const timer = setTimeout(() => {
      if (attempt.current === mine) failLocate();
    }, 8000);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timer);
        if (attempt.current !== mine) return;
        setHere([pos.coords.latitude, pos.coords.longitude]);
        setNearMe(true);
        setLocating(false);
      },
      () => {
        clearTimeout(timer);
        if (attempt.current === mine) failLocate();
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
    );
  }

  function onSearch(value: string) {
    setQuery(value);
    setOpenRow(null);
    if (value) {
      setNearMe(false);
      setLocateFailed(false);
    }
  }

  const filtered = summary(matching);
  let status: string | null = null;
  if (locateFailed) status = "Couldn't get your location, type your city instead.";
  else if (query.trim() && filtered.shows === 0) status = `No shows in ${query.trim()} yet.`;
  else if (query.trim())
    status = `${count(filtered.shows, "show", "shows")} in ${filtered.onlyCity ?? count(filtered.cities, "city", "cities")}`;

  let lastMonth = "";

  return (
    <section id="tour" className="pt-7 pb-16 px-6">
      <div className="max-w-xl mx-auto">
        <h2 className={`${DISPLAY} font-extrabold uppercase text-[clamp(2.5rem,8vw,4rem)] leading-none tracking-tight text-white`}>
          Tour Dates
        </h2>

        {upcomingShows.length === 0 ? (
          <div className="mt-12 border border-[#222] py-16 text-center">
            <p className="text-[#888] tracking-widest uppercase text-sm">No upcoming dates right now. Check back soon.</p>
          </div>
        ) : (
          <>
            <p className="mt-4 text-[#888]">
              {count(total.shows, "show", "shows")} in {count(total.cities, "city", "cities")}
            </p>

            <div className="mt-6 flex gap-2.5">
              <label className="relative flex-1 min-w-0">
                <span className="sr-only">Search your city</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-[#888]">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => onSearch(e.target.value)}
                  placeholder="Search your city"
                  autoComplete="off"
                  className={`w-full h-14 bg-[#141414] border border-[#333] focus:border-white outline-none text-white placeholder-[#888] pl-11 ${query ? "pr-11" : "pr-3"} text-base [&::-webkit-search-cancel-button]:hidden`}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => onSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center text-[#aaa] hover:text-white text-2xl leading-none"
                  >
                    ×
                  </button>
                )}
              </label>
              <button
                type="button"
                onClick={toggleNearMe}
                aria-pressed={nearMe}
                aria-busy={locating}
                className={`${DISPLAY} h-14 flex-shrink-0 flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 font-bold uppercase tracking-widest text-sm sm:text-base transition-colors ${
                  nearMe ? "bg-[#0D41CB] border border-[#0D41CB] text-white" : "border border-[#333] text-white hover:border-white"
                }`}
              >
                <PinIcon className="h-5 w-5" />
                {locating ? "Finding…" : "Near Me"}
              </button>
            </div>

            <p aria-live="polite" className={`text-[#aaa] text-sm ${status ? "mt-4" : "h-0 overflow-hidden"}`}>
              {status}
            </p>

            {showNear && (
              <p className="mt-5 flex items-center gap-2 text-[#888]">
                <PinIcon className="h-4 w-4" /> Closest to you first
              </p>
            )}

            <ul className={showNear ? "mt-2" : "mt-4"}>
              {ordered.map((g) => {
                const dates = groupDates(g);
                const open = openRow === g.key;
                const panelId = `tour-panel-${g.key.replace(/[^a-z0-9]/gi, "-")}`;
                const month = monthHeading(g.shows[0].date);
                const heading = !showNear && month !== lastMonth ? month : null;
                lastMonth = month;
                const km = distances.get(g.key);
                return (
                  <Fragment key={g.key}>
                    {heading && (
                      <li className={`${DISPLAY} font-bold tracking-[0.3em] text-[#3b6cf0] text-lg pt-8 pb-2`}>
                        <h3>{heading}</h3>
                      </li>
                    )}
                    <li className="border-b border-[#222]">
                      <button
                        type="button"
                        onClick={() => setOpenRow(open ? null : g.key)}
                        aria-expanded={open}
                        aria-controls={open ? panelId : undefined}
                        className="w-full min-h-[56px] py-4 flex items-center gap-3 sm:gap-4 text-left hover:bg-[#0f0f0f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white transition-colors"
                      >
                        <span className="w-[7rem] sm:w-[8.5rem] flex-shrink-0">
                          <span className={`${DISPLAY} block font-extrabold text-white text-xl sm:text-2xl leading-tight whitespace-nowrap`}>{dates.date}</span>
                          <span className="block text-[#888] text-sm tracking-wide">{dates.weekday}</span>
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-white text-base sm:text-lg leading-snug">{g.city}</span>
                          <span className="flex flex-wrap gap-x-1.5">
                            <ShowTypeBadge showType={g.showType} />
                            {g.shows.every((s) => s.status === "sold_out") ? (
                              <SoldOutTag />
                            ) : (
                              g.shows.some((s) => s.status === "low_tickets") && <LowTicketsTag />
                            )}
                          </span>
                          {showNear && (
                            <span className="block text-[#888] text-sm">{km === undefined ? "Distance unknown" : distanceLabel(km, miles)}</span>
                          )}
                        </span>
                        <span aria-hidden="true" className={`flex-shrink-0 text-sm ${open ? "text-white" : "text-[#777]"}`}>
                          {open ? "▲" : "▼"}
                        </span>
                      </button>
                      {open && (
                        <div id={panelId} className="mb-4 bg-[#141414] border-l-4 px-5 py-2" style={{ borderLeftColor: BLUE }}>
                          <div className="pt-3 text-white text-lg font-semibold">{g.venue}</div>
                          {g.shows.map((show) => {
                            const key = showKey(show);
                            const wl = openWaitlist === key;
                            return (
                              <ShowLine
                                key={key}
                                show={show}
                                waitlistOpen={wl}
                                onToggleWaitlist={() => setOpenWaitlist(wl ? null : key)}
                              />
                            );
                          })}
                        </div>
                      )}
                    </li>
                  </Fragment>
                );
              })}
            </ul>
          </>
        )}

        <div className="mt-12 flex justify-center">
          <Image
            src="/birth-plan-tour-poster.jpg"
            alt="Andrew Packer Birth Plan Tour poster, listing the tour dates and cities from October 2026 to February 2027"
            width={1080}
            height={1350}
            sizes="(max-width: 624px) calc(100vw - 48px), 576px"
            className="h-auto w-full max-w-xl"
          />
        </div>
      </div>
    </section>
  );
}
