import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { PINNED_SHOWS, pinnedToAdd } = require("./pinned-shows.js");

// No punchup rows: every pin is added, in tour-dates.json shape.
const all = pinnedToAdd([]);
assert.equal(all.length, PINNED_SHOWS.length);
for (const r of all) {
  assert.deepEqual(Object.keys(r).sort(), ["city", "date", "slug", "status", "ticketUrl", "time", "venue"]);
  assert.equal(r.status, "on_sale");
  assert.match(r.ticketUrl, /^https:\/\/www\.eventbrite\.ca\/e\/.+-\d{13}$/);
}

// The 4 St. John's ids, each on its own row.
const ids = ["2006912887471", "2006913258581", "2006913259584", "2006913266605"];
for (const id of ids) assert.equal(all.filter((r) => r.ticketUrl.endsWith(id)).length, 1, id);

// punchup already has one (with an ?aff= tail): that pin is skipped, the rest stay.
const some = pinnedToAdd([{ ticketUrl: `https://www.eventbrite.ca/e/x-tickets-${ids[1]}?aff=site` }]);
assert.equal(some.length, PINNED_SHOWS.length - 1);
assert.ok(!some.some((r) => r.ticketUrl.endsWith(ids[1])));

// punchup lists one sold out (no ticket link yet): same date|slug|time, so skipped.
const so = pinnedToAdd([{ date: "2027-05-08", slug: "station-lounge", time: "7 PM", ticketUrl: "" }]);
assert.equal(so.length, PINNED_SHOWS.length - 1);
assert.ok(!so.some((r) => r.date === "2027-05-08" && r.time === "7 PM"));

// Pure: the PINNED_SHOWS entries keep their eventbriteId.
assert.ok(PINNED_SHOWS.every((p) => p.eventbriteId));

console.log("pinned-shows: all tests passed");
