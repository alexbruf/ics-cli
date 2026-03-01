#!/usr/bin/env bun
import { program } from "commander";
import { addCalendar, removeCalendar, getCalendar, listCalendars, getAllCalendarUrls } from "./config.js";
import { fetchIcs, parseEvents } from "./calendar.js";
import { formatJson, formatTable } from "./formatter.js";

function resolveSource(
  calendar: string | undefined,
  url: string | undefined,
): Array<[string | null, string]> {
  if (url) return [[null, url]];
  if (calendar) {
    const cal = getCalendar(calendar);
    if (!cal) {
      console.error(`Calendar '${calendar}' not found. Use 'ics-cli list' to see saved calendars.`);
      process.exit(1);
    }
    return [[cal.name, cal.url]];
  }
  const all = getAllCalendarUrls();
  if (all.length === 0) {
    console.error("No calendars configured. Use 'ics-cli add <name> <url>' or pass --url.");
    process.exit(1);
  }
  return all;
}

async function fetchAndDisplay(opts: {
  calendar?: string;
  url?: string;
  from?: Date | null;
  to?: Date | null;
  json?: boolean;
  limit?: number;
}) {
  const sources = resolveSource(opts.calendar, opts.url);
  const allEvents = [];

  for (const [name, sourceUrl] of sources) {
    try {
      const icsText = await fetchIcs(sourceUrl);
      const events = parseEvents(icsText, opts.from ?? null, opts.to ?? null, name);
      allEvents.push(...events);
    } catch (e: any) {
      console.error(`Error fetching '${name || sourceUrl}': ${e.message}`);
    }
  }

  // Re-sort merged events
  allEvents.sort((a, b) => a.start.localeCompare(b.start));

  if (opts.limit) {
    allEvents.splice(opts.limit);
  }

  if (allEvents.length === 0) {
    if (opts.json) {
      console.log("[]");
    } else {
      console.log("No events found.");
    }
    return;
  }

  console.log(opts.json ? formatJson(allEvents) : formatTable(allEvents));
}

function parseDate(s: string): Date {
  const d = new Date(s + "T00:00:00");
  if (isNaN(d.getTime())) {
    console.error(`Invalid date: ${s}. Use YYYY-MM-DD format.`);
    process.exit(1);
  }
  return d;
}

program.name("ics-cli").description("Read and query ICS calendar files").version("0.1.0");

// ── Config commands ──────────────────────────────────────

program
  .command("add")
  .description("Save a calendar URL with a name")
  .argument("<name>", "Calendar name")
  .argument("<url>", "ICS URL or file path")
  .action((name: string, url: string) => {
    addCalendar(name, url);
    console.log(`Added calendar '${name}'`);
  });

program
  .command("list")
  .description("List saved calendars")
  .option("--json", "Output as JSON")
  .action((opts: { json?: boolean }) => {
    const cals = listCalendars();
    if (opts.json) {
      console.log(JSON.stringify(cals, null, 2));
    } else if (cals.length === 0) {
      console.log("No calendars saved. Use 'ics-cli add <name> <url>' to add one.");
    } else {
      for (const cal of cals) {
        console.log(`  ${cal.name}: ${cal.url}`);
      }
    }
  });

program
  .command("remove")
  .description("Remove a saved calendar")
  .argument("<name>", "Calendar name")
  .action((name: string) => {
    if (removeCalendar(name)) {
      console.log(`Removed calendar '${name}'`);
    } else {
      console.error(`Calendar '${name}' not found`);
      process.exit(1);
    }
  });

// ── Event query commands ─────────────────────────────────

program
  .command("events")
  .description("Fetch and display calendar events")
  .option("-c, --calendar <name>", "Saved calendar name")
  .option("-u, --url <url>", "ICS URL or file path")
  .option("--from <date>", "Start date (YYYY-MM-DD)")
  .option("--to <date>", "End date (YYYY-MM-DD)")
  .option("--json", "Output as JSON")
  .option("-n, --limit <n>", "Max events to show", parseInt)
  .action(async (opts) => {
    await fetchAndDisplay({
      calendar: opts.calendar,
      url: opts.url,
      from: opts.from ? parseDate(opts.from) : null,
      to: opts.to ? parseDate(opts.to) : null,
      json: opts.json,
      limit: opts.limit,
    });
  });

program
  .command("today")
  .description("Show today's events")
  .option("-c, --calendar <name>", "Saved calendar name")
  .option("-u, --url <url>", "ICS URL or file path")
  .option("--json", "Output as JSON")
  .action(async (opts) => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start.getTime() + 86400000);
    await fetchAndDisplay({
      calendar: opts.calendar,
      url: opts.url,
      from: start,
      to: end,
      json: opts.json,
    });
  });

program
  .command("week")
  .description("Show this week's events (Mon-Sun)")
  .option("-c, --calendar <name>", "Saved calendar name")
  .option("-u, --url <url>", "ICS URL or file path")
  .option("--json", "Output as JSON")
  .action(async (opts) => {
    const now = new Date();
    const day = now.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset);
    const sunday = new Date(monday.getTime() + 7 * 86400000);
    await fetchAndDisplay({
      calendar: opts.calendar,
      url: opts.url,
      from: monday,
      to: sunday,
      json: opts.json,
    });
  });

program
  .command("next")
  .description("Show next N upcoming events")
  .option("-c, --calendar <name>", "Saved calendar name")
  .option("-u, --url <url>", "ICS URL or file path")
  .option("--json", "Output as JSON")
  .option("-n, --limit <n>", "Number of upcoming events", parseInt, 5)
  .action(async (opts) => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start.getTime() + 365 * 86400000);
    await fetchAndDisplay({
      calendar: opts.calendar,
      url: opts.url,
      from: start,
      to: end,
      json: opts.json,
      limit: opts.limit,
    });
  });

program.parse();
