# ics-cli

CLI tool for reading ICS (iCalendar) files from URLs or local paths.
Outputs events as plain text tables or JSON. Designed for AI agent consumption.

## Setup

```
bun install
```

## Usage

```
bun run src/index.ts add work https://calendar.google.com/...
bun run src/index.ts today
bun run src/index.ts today --json
bun run src/index.ts week --calendar work
bun run src/index.ts next --limit 10 --json
bun run src/index.ts events --from 2026-03-01 --to 2026-03-07 --json
```

## Build Binary

```
bun run build
./ics-cli today
```

## Architecture

Single-package CLI at src/. Commander-based. Config at ~/.config/ics-cli/config.json.
Key modules: index.ts (CLI), calendar.ts (fetch+parse), config.ts (persistence), formatter.ts (output).
