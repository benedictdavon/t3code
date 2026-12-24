# OpenUI blocks: design rules

How `openui-lang` blocks should look inside a T3 Code chat. Read this before changing
[`library.tsx`](./library.tsx) or adding a component. The model composes the blocks; these
rules make any composition it picks come out looking right.

## What a block is

A small, read-only report inside a chat reply: a test run, a plan's status, a comparison.
The reader is mid-task and scanning, so the block should be understood in a couple of
seconds, then let them return to the conversation. This is product UI, not a landing page.
Being familiar and consistent matters more than being expressive.

## 1. Inherit, don't invent

A block must look like T3 Code drew it.

- Use T3's tokens only: `foreground`, `muted-foreground`, `card`, `border`, `muted`, and the
  status pairs `info` / `success` / `warning` / `destructive` (each has a `-foreground` text
  shade). No hex values, no new palette, no custom radius or font.
- Reuse T3 primitives over look-alikes:
  - `Badge` for Tag.
  - `Alert` (compact) for Callout.
  - The chat's markdown table styles for Table: don't restyle `th`/`td`; only add alignment.
- Both themes come for free from the tokens. Never branch on light or dark in a component.

## 2. One level of containment

- **Card is the only box.** It has a border, the `card` surface, `rounded-lg` and 14px padding.
- Nothing inside a Card draws its own bordered box. Stats are bare label-and-value pairs.
  Tables use rules between rows, not an outer frame.
- The one exception is Callout, a status note (border plus tint plus icon) and not a
  container. Stack many of them and the block reads like an alarm; keep it to a few.
- Never nest Card or Stack in a Card. The schema forbids it and the renderer may not catch it.
- Banned: a colored bar down one side of a box. Use a full border, a tint or an icon.

## 3. Color means status, and nothing else

- **Neutral by default.** Most text is `foreground`, secondary text is `muted-foreground`,
  and that is the whole palette for most blocks.
- A tone appears only when it carries a state: success = good or done, warning = needs
  attention, error = broken or failing, info = notable but fine. Never use tone to decorate,
  to tell series apart, or to rank.
- Color never carries meaning alone:
  - Tag and Callout have a text label.
  - Callout also gets an icon.
  - A Stat delta is itself text ("+12%", "-3 failing").
- Text uses the `-foreground` shade of a tone (readable on the card). Base shades
  (`bg-success`, `text-warning` on icons) are for fills and icons only.
- Tints stay faint: about 4–16% of the tone on the surface. A full-strength fill is
  reserved for small marks such as a progress bar.
- Progress: the track is a light step of the bar's own hue, so the state reads across the
  whole bar.

## 4. Typography

One family, T3's sans. Monospace only for literal code or identifiers (`Text(..., "code")`).

| Role                          | Style                                                                    |
| ----------------------------- | ------------------------------------------------------------------------ |
| Block heading (`Text` title)  | 16px semibold, snug leading                                              |
| Section heading (Card title)  | 14px semibold                                                            |
| Body, table cells, list items | 14px regular (inherits the chat's table and prose size)                  |
| Labels, meta, deltas          | 12px, `muted-foreground` (or a tone's `-foreground`)                     |
| Stat value                    | 24px semibold, leading 1, slight negative tracking, proportional figures |

- Build hierarchy from **weight and muted color**, not from size jumps; the scale is tight on
  purpose.
- Sentence case everywhere. No all-caps labels, no eyebrows over headings, no trailing colons.
- `tabular-nums` belongs in columns (Table, Progress counts) where digits must line up. A
  standalone large number (Stat) keeps proportional figures; tabular digits look loose at
  that size.
- Number columns are right-aligned, header included. Text columns are left-aligned.

## 5. Layout and spacing

On a 4px grid, with more space between groups than within them:

| Between                                   | Gap                                  |
| ----------------------------------------- | ------------------------------------ |
| Sections in the root Stack                | 12px                                 |
| Card title and its content                | 12px                                 |
| Items in a column inside a Card           | 8px                                  |
| Items in a row inside a Card (e.g. Stats) | 24px horizontally, 12px when wrapped |
| Checklist rows                            | 6px                                  |

- Rows wrap; a block must survive a narrow chat column without horizontal scrolling. Only a
  wide Table scrolls, inside itself.
- Left-align everything. Nothing is centered.

## 6. Composition (what the model should be steered toward)

These go into the agent prompt in compressed form:

- Lead with the answer. If there is a headline, it is one row of 2–4 Stats, not more.
  Skip Stats entirely when no number is the point.
- Per-item data goes in a Table, not a pile of Stats or Callouts.
- Callouts are for the few findings that need action, typically 1–3.
- Use a Card to give a section a title. A block with a single section needs no Card.
- Don't restate in prose what the block shows. The prose interprets.

## Component reference

| Component | Rendered as                                      | Notes                                                                                    |
| --------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Stack     | flex column (or wrapping row), 12px gap          | root only                                                                                |
| Card      | bordered `card` surface, 14px padding            | the only container; leaves only                                                          |
| Text      | `p` / monospace `code` chip                      | variants: body, title, muted, code                                                       |
| Tag       | `Badge` (`secondary` when neutral), `self-start` | short status label; never stretches in a column                                          |
| Stat      | label / value / optional delta                   | value never colored; tone colors the delta                                               |
| Progress  | label + count, 6px bar on a tinted track         | neutral bar is `foreground` at 70%                                                       |
| Checklist | check box + label                                | box border `muted-foreground/40` so it shows in dark; done items recede to muted         |
| Table     | the chat's markdown table                        | header medium weight and muted; number columns right-aligned; no rule under the last row |
| Callout   | `Alert` compact, `role="note"`, tone icon        | neutral uses the default alert                                                           |

## Checklist for a new component

1. Does an existing T3 primitive already do this? Use it.
2. Does it draw a box inside a Card? Remove the box.
3. Does it use color for something other than status? Remove the color.
4. Is meaning carried by color alone? Add a label or an icon.
5. Is any text below 12px, in all caps or in monospace without being code? Fix it.
6. Does it wrap at a 320px chat width?
7. Is it readable in both themes, including the custom T3 themes?

## Previewing

To look at a change without the desktop app, server-render a block with the real components and
open it with `apps/web/dist/assets/diffRendering-*.css` linked, in both `<html>` and
`<html class="dark">`. Don't set `data-theme-id` to a made-up value: it disables the base theme
tokens.
