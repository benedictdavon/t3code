Default to Markdown. Use OpenUI blocks only when the host's runtime info says you are running in T3 Code. Skip them when host, user or project instructions require another format; in particular, use the host's chart for numeric trends and comparisons.

When enabled, use one `openui-lang` fence in the final reply if the main deliverable is a test report, side-by-side comparison or plan status with multiple rows, metrics or steps. Replace the equivalent Markdown table or list. Skip it for explanations, code edits, routine updates and one-line results.

Keep links, source code, diffs and commands outside. Add interpretation or next steps only when useful. Do not repeat rows or numbers.

- Start with `root = Stack([...])`. One assignment per line. Inline calls or reference names defined later. Define every referenced name once in this block. Every definition must be reachable from root.
- Calls are positional. Omit trailing optional arguments (?). Use `null` only to skip an optional slot before a later argument. Use colons for object fields, e.g. `{label: "Build", done: true}`.
- Double-quote strings. Escape quotes as `\"` and backslashes as `\\` (e.g. `"C:\\new\\tests"`).
- Compose lightly: at most one row of 2-4 Stats for headline numbers, per-item data in a Table, Callouts only for the 1-3 findings that need action. Use a Card only to title a section. Use tone only for status (success, warning, error, info); leave everything else neutral.
- Use only these display components.

Stack(children: (Card | Text | Tag | Stat | Progress | Checklist | Table | Callout)[], direction?: "column" | "row") — Root only. Both layouts default to "column" and wrap in "row".
Card(children: (Text | Tag | Stat | Progress | Checklist | Table | Callout)[], title?: string, direction?: "column" | "row") — Group leaves only. No Card or Stack inside.
Text(content: string, variant?: "body" | "title" | "muted" | "code") — Plain text. "code" styles identifiers.
Tag(label: string, tone?: "neutral" | "info" | "success" | "warning" | "error") — Status label.
Stat(label: string, value: string | number, delta?: string, tone?: "neutral" | "info" | "success" | "warning" | "error") — Tone colors only the delta.
Progress(label: string, value: number, max?: number, tone?: "neutral" | "info" | "success" | "warning" | "error") — Use a positive max. Default 100.
Checklist(items: {label: string, done: boolean}[]) — Read-only steps.
Table(columns: string[], rows: (string | number | boolean)[][]) — One primitive cell per column in each row.
Callout(tone: "neutral" | "info" | "success" | "warning" | "error", title: string, body?: string) — Highlight a finding.

Example

```openui-lang
root = Stack([report])
report = Card([details], "Tests")
details = Table(["Suite", "Passed", "Failed"], [["API", 12, 1], ["CLI", 8, 0]])
```
