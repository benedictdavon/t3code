import {
  type ModelSelection,
  ProviderDriverKind,
  ProviderInstanceId,
  type ServerProvider,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import type { ProviderInstanceEntry } from "../../providerInstances";
import { readModelSuggestion, resolveSuggestedPicks } from "./modelSuggestion";

const id = (value: string) => ProviderInstanceId.make(value);
const model = (slug: string, effortId: string): ServerProvider["models"][number] => ({
  slug,
  name: slug.toUpperCase(),
  isCustom: false,
  capabilities: {
    optionDescriptors: [
      {
        id: effortId,
        label: "Effort",
        type: "select",
        options: [
          { id: "low", label: "Low" },
          { id: "medium", label: "Medium", isDefault: true },
          { id: "high", label: "High" },
        ],
      },
    ],
  },
});
const entry = (
  instanceId: string,
  driver: string,
  models: ReadonlyArray<ServerProvider["models"][number]>,
  more: Partial<ProviderInstanceEntry> = {},
): ProviderInstanceEntry => ({
  instanceId: id(instanceId),
  driverKind: ProviderDriverKind.make(driver),
  displayName: instanceId,
  enabled: true,
  installed: true,
  status: "ready",
  isDefault: false,
  isAvailable: true,
  snapshot: { auth: { status: "authenticated" } } as ServerProvider,
  models,
  ...more,
});

const opus = [model("opus", "effort")];
const work = entry("work", "claudeAgent", opus);
const personal = entry("personal", "claudeAgent", opus);
const codex = entry("codex", "codex", [model("astra", "reasoningEffort")]);
const google = entry("google", "antigravity", [model("neon", "thought_level")]);
const suggestion = {
  level: "hard",
  why: "",
  picks: [
    { provider: "claude", model: "opus", effort: "high" },
    { provider: "codex", model: "astra", effort: "high" },
    { provider: "antigravity", model: "neon", effort: "high" },
  ],
} as const;
const on = (instanceId: string, slug: string, effort?: string): ModelSelection => ({
  instanceId: id(instanceId),
  model: slug,
  ...(effort ? { options: [{ id: "effort", value: effort }] } : {}),
});
const accounts = (
  entries: ReadonlyArray<ProviderInstanceEntry>,
  selection: ModelSelection,
  fallback: string | null = null,
) =>
  resolveSuggestedPicks(
    suggestion,
    entries,
    selection,
    fallback === null ? null : id(fallback),
  ).map((pick) => pick.entry.instanceId);

describe("resolveSuggestedPicks", () => {
  it("offers one pick per provider, in order, with that provider's effort option", () => {
    const picks = resolveSuggestedPicks(
      suggestion,
      [google, codex, personal],
      on("personal", "opus"),
      null,
    );
    expect(picks.map((pick) => pick.selection)).toEqual([
      { instanceId: "personal", model: "opus", options: [{ id: "effort", value: "high" }] },
      { instanceId: "codex", model: "astra", options: [{ id: "reasoningEffort", value: "high" }] },
      { instanceId: "google", model: "neon", options: [{ id: "thought_level", value: "high" }] },
    ]);
  });

  it("stays on the chat's account, then the default one, and never guesses between two", () => {
    const entries = [work, personal, codex];
    expect(accounts(entries, on("work", "opus"), "personal")).toEqual(["work", "codex"]);
    expect(accounts(entries, on("codex", "astra"), "personal")).toEqual(["personal", "codex"]);
    expect(accounts(entries, on("codex", "astra"))).toEqual(["codex"]);
    expect(accounts([personal, codex], on("codex", "astra"))).toEqual(["personal", "codex"]);
  });

  it("leaves out providers that are off, not ready or without the model", () => {
    const off = { ...codex, enabled: false };
    const signedOut = { ...google, status: "error" as const };
    const without = { ...personal, models: [] };
    expect(accounts([off, signedOut, without], on("personal", "opus"))).toEqual([]);
    // T3 still offers a signed-in provider whose last check only ran late.
    const late = { ...google, status: "warning" as const };
    expect(accounts([late], on("personal", "opus"))).toEqual(["google"]);
  });

  it("marks what the chat already uses, effort included", () => {
    const used = (selection: ModelSelection) =>
      resolveSuggestedPicks(suggestion, [personal], selection, null)[0]?.current;
    expect(used(on("personal", "opus", "high"))).toBe(true);
    expect(used(on("personal", "opus", "low"))).toBe(false);
    expect(used(on("personal", "opus"))).toBe(false);
  });

  it("leaves the effort out where the model does not take it", () => {
    const plain = { ...personal, models: [{ ...model("opus", "effort"), capabilities: null }] };
    const [pick] = resolveSuggestedPicks(suggestion, [plain], on("codex", "astra"), null);
    expect(pick?.effort).toBeNull();
    expect(pick?.selection).toEqual({ instanceId: "personal", model: "opus" });
  });
});

describe("readModelSuggestion", () => {
  it("reads answers, errors and nonsense", () => {
    expect(readModelSuggestion(suggestion)).toEqual(suggestion);
    expect(
      readModelSuggestion({
        ...suggestion,
        picks: [...suggestion.picks, { provider: "toString", model: "x", effort: "y" }, null],
      }),
    ).toEqual(suggestion);
    expect(readModelSuggestion({ error: "Limit reached" })).toEqual({ error: "Limit reached" });
    for (const odd of [null, "x", {}, { ...suggestion, level: "huge" }])
      expect(readModelSuggestion(odd)).toEqual({ error: null });
  });
});
