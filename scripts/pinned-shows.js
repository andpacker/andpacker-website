/**
 * Shows on Andrew's OWN Eventbrite that are not on punchup yet.
 *
 * The site copies punchup. Until a show is added there, pin it here and the
 * nightly sync adds the row itself. A pin drops out on its own when punchup
 * gets a row with the same Eventbrite event id, or the same date, venue
 * and time, and past
 * dates drop with every other past show. Delete a pin once punchup has it.
 * The Eventbrite check (./eventbrite-status.js) runs on pinned rows too, so
 * Low Tickets and Sold Out still set themselves from the real count.
 *
 * 2026-12-17: St. John's, NL (Homegrown), 4 shows, public at noon ET Dec 17.
 */

const ST_JOHNS = {
  city: "St. John's, NL",
  venue: "Station Lounge",
  slug: "station-lounge",
};
const HOMEGROWN_EB = (id) =>
  `https://www.eventbrite.ca/e/andrew-packer-che-durena-jacob-balshin-live-homegrown-comedy-tour-tickets-${id}`;

const PINNED_SHOWS = [
  { ...ST_JOHNS, date: "2027-05-07", time: "7 PM", eventbriteId: "2006912887471" },
  { ...ST_JOHNS, date: "2027-05-07", time: "9:30 PM", eventbriteId: "2006913258581" },
  { ...ST_JOHNS, date: "2027-05-08", time: "7 PM", eventbriteId: "2006913259584" },
  { ...ST_JOHNS, date: "2027-05-08", time: "9:30 PM", eventbriteId: "2006913266605" },
].map(({ eventbriteId, ...s }) => ({ ...s, eventbriteId, ticketUrl: HOMEGROWN_EB(eventbriteId) }));

/**
 * Adds each pin that punchup does not already carry. Returns the rows to add
 * (tour-dates.json shape, no eventbriteId field). Pure: does not touch `shows`.
 */
function pinnedToAdd(shows, pinned = PINNED_SHOWS) {
  // Same Eventbrite event, or the same night + venue + time (punchup's sold-out
  // and Join Waitlist rows carry no Eventbrite link at this point).
  const onPunchup = (p) =>
    shows.some(
      (s) =>
        (s.ticketUrl || "").includes(p.eventbriteId) ||
        (s.date === p.date && s.slug === p.slug && s.time === p.time)
    );
  return pinned
    .filter((p) => !onPunchup(p))
    .map(({ eventbriteId, ...row }) => ({
      slug: row.slug,
      date: row.date,
      city: row.city,
      venue: row.venue,
      ticketUrl: row.ticketUrl,
      status: "on_sale",
      time: row.time,
    }));
}

module.exports = { PINNED_SHOWS, pinnedToAdd };
