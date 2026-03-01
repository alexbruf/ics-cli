---
name: calendar
description: Query calendar events from ICS feeds — show today's schedule, this week's events, upcoming meetings. Use when the user asks about their calendar, schedule, meetings, appointments, or availability.
allowed-tools: Bash(ics-cli *)
---

You have access to the `ics-cli` CLI for querying ICS calendar data. Always use `--json` for structured data when processing programmatically.

## Available Commands

| Command | What it returns |
|---|---|
| `ics-cli list` | Show saved calendars |
| `ics-cli add <name> <url>` | Save a calendar |
| `ics-cli remove <name>` | Remove a saved calendar |
| `ics-cli today --json` | Today's events as JSON |
| `ics-cli week --json` | This week's events (Mon-Sun) as JSON |
| `ics-cli next --json -n 10` | Next 10 upcoming events |
| `ics-cli events --from 2026-03-01 --to 2026-03-07 --json` | Events in date range |
| `ics-cli events -c work --json` | Events from specific calendar |
| `ics-cli events -u https://example.com/cal.ics --json` | Events from ad-hoc URL |

## JSON Output Format

Each event is an object with: `summary`, `start` (ISO 8601), `end`, `location`, `description`, `uid`, `allDay`, `calendar`.

## Tips

- If no `-c` calendar is specified, all saved calendars are queried
- Use `ics-cli today` for quick schedule overview
- Dates are ISO 8601 — all-day events use `YYYY-MM-DD`, timed events include full timestamp
- Empty results return `[]` in JSON mode
