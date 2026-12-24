import type { ModelSelection, ProviderInstanceId } from "@t3tools/contracts";
import { getProviderOptionDescriptors } from "@t3tools/shared/model";

import { isProviderInstancePickerReady, type ProviderInstanceEntry } from "../../providerInstances";

const PROVIDERS = {
  claude: { driver: "claudeAgent", effortId: "effort" },
  codex: { driver: "codex", effortId: "reasoningEffort" },
  antigravity: { driver: "antigravity", effortId: "thought_level" },
} as const;
type ProviderName = keyof typeof PROVIDERS;

const LEVELS = ["easy", "medium", "hard", "extreme"] as const;
export type TaskLevel = (typeof LEVELS)[number];

export interface ModelSuggestion {
  readonly level: TaskLevel;
  readonly why: string;
  /** The board's picks for that level, first choice first. */
  readonly picks: ReadonlyArray<{
    readonly provider: ProviderName;
    readonly model: string;
    readonly effort: string;
  }>;
}

const asRecord = (value: unknown) =>
  (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;

/** The board's answer: a suggestion, or why there is none. */
export function readModelSuggestion(
  answer: unknown,
): ModelSuggestion | { readonly error: string | null } {
  const data = asRecord(answer);
  const level = LEVELS.find((candidate) => candidate === data.level);
  if (level === undefined || typeof data.why !== "string" || !Array.isArray(data.picks)) {
    return { error: typeof data.error === "string" ? data.error : null };
  }
  const picks = data.picks.flatMap((item) => {
    const { provider, model, effort } = asRecord(item);
    return typeof provider === "string" &&
      Object.hasOwn(PROVIDERS, provider) &&
      typeof model === "string" &&
      typeof effort === "string"
      ? [{ provider: provider as ProviderName, model, effort }]
      : [];
  });
  return { level, why: data.why, picks };
}

export interface SuggestedPick {
  readonly entry: ProviderInstanceEntry;
  readonly modelName: string;
  readonly effort: string | null;
  readonly selection: ModelSelection;
  /** The chat already uses this model at this effort. */
  readonly current: boolean;
}

/**
 * The account a pick runs on: the chat's own, else the one of the user's default model, else the
 * only one there is. Between several others it can't know, so it offers none instead of guessing.
 */
function accountFor(
  driver: string,
  entries: ReadonlyArray<ProviderInstanceEntry>,
  selection: ModelSelection,
  defaultInstanceId: ProviderInstanceId | null,
): ProviderInstanceEntry | null {
  const usable = entries.filter(
    (entry) => entry.driverKind === driver && isProviderInstancePickerReady(entry),
  );
  return (
    usable.find((entry) => entry.instanceId === selection.instanceId) ??
    usable.find((entry) => entry.instanceId === defaultInstanceId) ??
    (usable.length === 1 ? (usable[0] ?? null) : null)
  );
}

/** The picks this user can take, in the board's order. Models an account lacks are left out. */
export function resolveSuggestedPicks(
  suggestion: ModelSuggestion,
  entries: ReadonlyArray<ProviderInstanceEntry>,
  selection: ModelSelection,
  defaultInstanceId: ProviderInstanceId | null,
): ReadonlyArray<SuggestedPick> {
  return suggestion.picks.flatMap((pick) => {
    const { driver, effortId } = PROVIDERS[pick.provider];
    const entry = accountFor(driver, entries, selection, defaultInstanceId);
    const model = entry?.models.find((candidate) => candidate.slug === pick.model);
    if (!entry || !model) return [];
    const isSelected = selection.instanceId === entry.instanceId && selection.model === model.slug;
    const effort =
      model.capabilities === null
        ? undefined
        : getProviderOptionDescriptors({
            caps: model.capabilities,
            selections: isSelected ? selection.options : undefined,
          }).find((option) => option.id === effortId);
    const takesEffort =
      effort?.type === "select" && effort.options.some((choice) => choice.id === pick.effort);
    const currentEffort =
      effort?.type === "select"
        ? (effort.currentValue ?? effort.options.find((choice) => choice.isDefault)?.id)
        : undefined;
    return [
      {
        entry,
        modelName: model.name,
        effort: takesEffort ? pick.effort : null,
        selection: {
          instanceId: entry.instanceId,
          model: model.slug,
          ...(takesEffort ? { options: [{ id: effortId, value: pick.effort }] } : {}),
        },
        current: isSelected && (!takesEffort || currentEffort === pick.effort),
      },
    ];
  });
}
