// oxlint-disable t3code/no-untranslated-copy -- descriptions are model-facing prompt text, never shown in the UI.
import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { CheckIcon } from "lucide-react";
import { z } from "zod/v4";

import { cn } from "~/lib/utils";
import { Badge } from "../../ui/badge";

// The components an agent may emit in an ```openui-lang fence. Display only: no actions,
// queries or forms, so a rendered block can never do anything the markdown could not.

const Tone = z.enum(["neutral", "info", "success", "warning", "error"]);
type Tone = z.infer<typeof Tone>;

const badgeVariant = {
  neutral: "secondary",
  info: "info",
  success: "success",
  warning: "warning",
  error: "error",
} as const satisfies Record<Tone, string>;

const toneText: Record<Tone, string> = {
  neutral: "text-foreground",
  info: "text-info-foreground",
  success: "text-success-foreground",
  warning: "text-warning-foreground",
  error: "text-destructive-foreground",
};

const toneSurface: Record<Tone, string> = {
  neutral: "border-border bg-muted/40",
  info: "border-info/24 bg-info/8",
  success: "border-success/24 bg-success/8",
  warning: "border-warning/24 bg-warning/8",
  error: "border-destructive/24 bg-destructive/8",
};

const Text = defineComponent({
  name: "Text",
  description: 'Plain text. "code" styles identifiers.',
  props: z.object({
    content: z.string(),
    variant: z.enum(["body", "title", "muted", "code"]).optional(),
  }),
  component: ({ props }) => {
    if (props.variant === "code") {
      return (
        <code className="block rounded-md bg-muted px-2 py-1 font-mono text-xs">
          {props.content}
        </code>
      );
    }
    return (
      <p
        className={cn(
          "m-0",
          props.variant === "title" && "font-semibold text-base",
          props.variant === "muted" && "text-muted-foreground text-xs",
        )}
      >
        {props.content}
      </p>
    );
  },
});

const Tag = defineComponent({
  name: "Tag",
  description: "Status label.",
  props: z.object({ label: z.string(), tone: Tone.optional() }),
  component: ({ props }) => (
    <Badge variant={badgeVariant[props.tone ?? "neutral"]}>{props.label}</Badge>
  ),
});

const Stat = defineComponent({
  name: "Stat",
  description: "Tone colors only the delta.",
  props: z.object({
    label: z.string(),
    value: z.union([z.string(), z.number()]),
    delta: z.string().optional(),
    tone: Tone.optional(),
  }),
  component: ({ props }) => (
    <div className="flex min-w-28 flex-1 flex-col gap-0.5 rounded-lg border border-border px-3 py-2">
      <span className="text-muted-foreground text-xs">{props.label}</span>
      <span className="font-semibold text-xl tabular-nums">{String(props.value ?? "")}</span>
      {props.delta ? (
        <span className={cn("text-xs", toneText[props.tone ?? "neutral"])}>{props.delta}</span>
      ) : null}
    </div>
  ),
});

const Progress = defineComponent({
  name: "Progress",
  description: "Use a positive max. Default 100.",
  props: z.object({
    label: z.string(),
    value: z.number(),
    max: z.number().optional(),
    tone: Tone.optional(),
  }),
  component: ({ props }) => {
    const max = props.max && props.max > 0 ? props.max : 100;
    const ratio = Math.min(1, Math.max(0, (props.value ?? 0) / max));
    return (
      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-xs">
          <span>{props.label}</span>
          <span className="text-muted-foreground tabular-nums">
            {props.value ?? 0} / {max}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full",
              props.tone === "success" && "bg-success",
              props.tone === "warning" && "bg-warning",
              props.tone === "error" && "bg-destructive",
              props.tone === "info" && "bg-info",
              (props.tone === undefined || props.tone === "neutral") && "bg-primary",
            )}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      </div>
    );
  },
});

const Checklist = defineComponent({
  name: "Checklist",
  description: "Read-only steps.",
  props: z.object({
    items: z.array(z.object({ label: z.string(), done: z.boolean() })),
  }),
  component: ({ props }) => (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {(props.items ?? []).map((item, index) => (
        // oxlint-disable-next-line react/no-array-index-key -- generated rows have no ids and never reorder
        <li key={index} className="flex items-start gap-2">
          <span
            aria-hidden
            className={cn(
              "mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded border",
              item?.done
                ? "border-success/40 bg-success/16 text-success-foreground"
                : "border-border",
            )}
          >
            {item?.done ? <CheckIcon className="size-3" /> : null}
          </span>
          <span className={cn(item?.done && "text-muted-foreground line-through")}>
            {item?.label}
          </span>
        </li>
      ))}
    </ul>
  ),
});

const Table = defineComponent({
  name: "Table",
  description: "One primitive cell per column in each row.",
  props: z.object({
    columns: z.array(z.string()),
    rows: z.array(z.array(z.union([z.string(), z.number(), z.boolean()]))),
  }),
  component: ({ props }) => (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="m-0 w-full border-collapse text-xs">
        <thead className="bg-muted/50">
          <tr>
            {(props.columns ?? []).map((column, index) => (
              // oxlint-disable-next-line react/no-array-index-key -- generated rows have no ids and never reorder
              <th key={index} className="px-2! py-1.5! text-left font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(props.rows ?? []).map((row, rowIndex) => (
            // oxlint-disable-next-line react/no-array-index-key -- generated rows have no ids and never reorder
            <tr key={rowIndex} className="border-border border-t">
              {(row ?? []).map((cell, cellIndex) => (
                // oxlint-disable-next-line react/no-array-index-key -- generated rows have no ids and never reorder
                <td key={cellIndex} className="px-2! py-1.5! tabular-nums">
                  {String(cell ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
});

const Callout = defineComponent({
  name: "Callout",
  description: "Highlight a finding.",
  props: z.object({ tone: Tone, title: z.string(), body: z.string().optional() }),
  component: ({ props }) => (
    <div className={cn("rounded-lg border px-3 py-2", toneSurface[props.tone ?? "neutral"])}>
      <p className={cn("m-0 font-medium", toneText[props.tone ?? "neutral"])}>{props.title}</p>
      {props.body ? <p className="m-0 mt-0.5 text-muted-foreground">{props.body}</p> : null}
    </div>
  ),
});

const Leaf = z.union([
  Text.ref,
  Tag.ref,
  Stat.ref,
  Progress.ref,
  Checklist.ref,
  Table.ref,
  Callout.ref,
]);

const Card = defineComponent({
  name: "Card",
  description: "Group leaves only. No Card or Stack inside.",
  props: z.object({
    children: z.array(Leaf),
    title: z.string().optional(),
    direction: z.enum(["column", "row"]).optional(),
  }),
  component: ({ props, renderNode }) => (
    <section className="flex flex-1 flex-col gap-2 rounded-lg border border-border bg-card p-3">
      {props.title ? <h4 className="m-0! font-semibold text-sm">{props.title}</h4> : null}
      <div
        className={cn("flex gap-2", props.direction === "row" ? "flex-row flex-wrap" : "flex-col")}
      >
        {renderNode(props.children)}
      </div>
    </section>
  ),
});

const Stack = defineComponent({
  name: "Stack",
  description: 'Root only. Both layouts default to "column" and wrap in "row".',
  props: z.object({
    children: z.array(z.union([Card.ref, ...Leaf.options])),
    direction: z.enum(["column", "row"]).optional(),
  }),
  component: ({ props, renderNode }) => (
    <div
      className={cn("flex gap-2", props.direction === "row" ? "flex-row flex-wrap" : "flex-col")}
    >
      {renderNode(props.children)}
    </div>
  ),
});

export const openUILibrary = createLibrary({
  components: [Stack, Card, Text, Tag, Stat, Progress, Checklist, Table, Callout],
  root: "Stack",
});

// The prompt is assembled here instead of with openUILibrary.prompt(): its built-in sections
// teach charts, forms and a generic three-argument call that this library does not have.
const promptPreamble = [
  "Default to Markdown. Use OpenUI blocks only when the host's runtime info says you are running in T3 Code. Skip them when host, user or project instructions require another format; in particular, use the host's chart for numeric trends and comparisons.",
  "When enabled, use one `openui-lang` fence in the final reply if the main deliverable is a test report, side-by-side comparison or plan status with multiple rows, metrics or steps. Replace the equivalent Markdown table or list. Skip it for explanations, code edits, routine updates and one-line results.",
  "Keep links, source code, diffs and commands outside. Add interpretation or next steps only when useful. Do not repeat rows or numbers.",
];

const promptRules = [
  "Start with `root = Stack([...])`. One assignment per line. Inline calls or reference names defined later. Define every referenced name once in this block. Every definition must be reachable from root.",
  'Calls are positional. Omit trailing optional arguments (?). Use `null` only to skip an optional slot before a later argument. Use colons for object fields, e.g. `{label: "Build", done: true}`.',
  'Double-quote strings. Escape quotes as `\\"` and backslashes as `\\\\` (e.g. `"C:\\\\new\\\\tests"`).',
  "Use only these display components.",
];

const promptExample = [
  "root = Stack([report])",
  'report = Card([details], "Tests")',
  'details = Table(["Suite", "Passed", "Failed"], [["API", 12, 1], ["CLI", 8, 0]])',
].join("\n");

/** Instructions an agent needs to emit blocks this library renders. See AGENT_PROMPT.md. */
export function openUIAgentPrompt(): string {
  const signatures = Object.values(openUILibrary.toSpec().components).map(
    // oxlint-disable-next-line t3code/no-em-dash-copy -- model-facing prompt text in OpenUI's signature format, never shown in the UI.
    (component) => `${component.signature} — ${component.description}`,
  );
  return `${[
    ...promptPreamble,
    promptRules.map((rule) => `- ${rule}`).join("\n"),
    signatures.join("\n"),
    `Example\n\n\`\`\`openui-lang\n${promptExample}\n\`\`\``,
  ].join("\n\n")}\n`;
}
