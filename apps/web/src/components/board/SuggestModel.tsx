import type { ModelSelection } from "@t3tools/contracts";
import { T, useGT, Var } from "gt-react";
import { GaugeIcon } from "lucide-react";
import { useRef, useState } from "react";

import { type DraftId, composerTargetKey, useComposerDraftStore } from "../../composerDraftStore";
import { usePrimarySettings } from "../../hooks/useSettings";
import type { ProviderInstanceEntry } from "../../providerInstances";
import { readPrimaryEnvironmentId } from "../../state/environments";
import {
  ComposerControl,
  ComposerControlIcon,
  type ComposerControlSize,
} from "../chat/ComposerControl";
import { cancelHeldComposerSend } from "../chat/preparingComposerImages";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { Spinner } from "../ui/spinner";
import { BOARD_ORIGIN, useStartBoard } from "./boardServer";
import {
  type ModelSuggestion,
  readModelSuggestion,
  resolveSuggestedPicks,
  type SuggestedPick,
  type TaskLevel,
} from "./modelSuggestion";

type SuggestState =
  | { readonly kind: "asking" }
  | { readonly kind: "answer"; readonly suggestion: ModelSuggestion }
  | { readonly kind: "error"; readonly text: string };

/**
 * Asks a small model how hard the message being written is, and offers a fitting model from each
 * provider the user has. It runs only on a click, and the pick changes only when the user takes
 * one, for this chat alone.
 */
export function SuggestModel(props: {
  readonly draftId: DraftId;
  readonly entries: ReadonlyArray<ProviderInstanceEntry>;
  readonly selection: ModelSelection;
  readonly getPrompt: () => string;
  readonly size: ComposerControlSize;
  readonly disabled: boolean;
}) {
  const gt = useGT();
  const startBoard = useStartBoard();
  const defaultInstanceId = usePrimarySettings(
    (settings) => settings.defaultModelSelection?.instanceId ?? null,
  );
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<SuggestState>({ kind: "asking" });
  const asking = useRef<AbortController | null>(null);

  const ask = async () => {
    asking.current?.abort();
    const stop = new AbortController();
    asking.current = stop;
    setState({ kind: "asking" });
    try {
      if (!(await startBoard(readPrimaryEnvironmentId(), stop.signal))) {
        throw new Error(gt`The board didn’t start. Run start.cmd in its folder, then try again.`);
      }
      const response = await fetch(`${BOARD_ORIGIN}/suggest`, {
        method: "POST",
        body: JSON.stringify({ text: props.getPrompt() }),
        signal: stop.signal,
      });
      const answer: unknown = await response.json();
      const suggestion = readModelSuggestion(answer);
      if (stop.signal.aborted) return;
      setState(
        "error" in suggestion
          ? { kind: "error", text: suggestion.error ?? gt`Try again.` }
          : { kind: "answer", suggestion },
      );
    } catch (error) {
      if (stop.signal.aborted) return;
      setState({
        kind: "error",
        text: error instanceof Error && error.message ? error.message : gt`Try again.`,
      });
    }
  };

  const use = (pick: SuggestedPick) => {
    cancelHeldComposerSend(composerTargetKey(props.draftId));
    // Not remembered as the default: the suggestion is about this message only.
    useComposerDraftStore.getState().setModelSelection(props.draftId, pick.selection, {
      explicit: true,
      replaceOptions: true,
    });
    setOpen(false);
  };

  const levelName: Record<TaskLevel, string> = {
    easy: gt({ context: "how hard a task is" })`Easy task`,
    medium: gt({ context: "how hard a task is" })`Medium task`,
    hard: gt({ context: "how hard a task is" })`Hard task`,
    extreme: gt({ context: "how hard a task is" })`Very hard task`,
  };
  const picks =
    state.kind === "answer"
      ? resolveSuggestedPicks(state.suggestion, props.entries, props.selection, defaultInstanceId)
      : [];

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void ask();
        else asking.current?.abort();
      }}
    >
      <PopoverTrigger
        render={
          <ComposerControl
            size={props.size}
            disabled={props.disabled}
            aria-label={gt`Suggest a model for this message`}
          />
        }
      >
        <ComposerControlIcon icon={GaugeIcon} size={props.size} />
        <span data-composer-control-label>
          <T context="button that recommends a model">Suggest</T>
        </span>
      </PopoverTrigger>
      <PopoverPopup side="top" align="end" width="md">
        <div className="flex flex-col gap-3 text-sm" role="status">
          {state.kind === "asking" ? (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Spinner className="size-4" />
              <T>Reading your message…</T>
            </p>
          ) : state.kind === "error" ? (
            <>
              <div className="flex flex-col gap-1">
                <p className="font-medium">
                  <T>No suggestion this time</T>
                </p>
                <p className="text-muted-foreground">{state.text}</p>
              </div>
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => void ask()}>
                  <T>Try again</T>
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <p className="font-medium">{levelName[state.suggestion.level]}</p>
                <p className="text-muted-foreground">{state.suggestion.why}</p>
              </div>
              {picks.length === 0 ? (
                <p className="text-muted-foreground">
                  <T>None of the suggested models is set up here.</T>
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {picks.map((pick, index) => (
                    <li key={pick.entry.instanceId} className="flex items-center gap-2">
                      <ProviderInstanceIcon
                        driverKind={pick.entry.driverKind}
                        displayName={pick.entry.displayName}
                        iconClassName="size-4"
                      />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">
                          {pick.effort === null ? (
                            pick.modelName
                          ) : (
                            <T>
                              <Var>{pick.modelName}</Var>, <Var>{pick.effort}</Var>
                            </T>
                          )}
                        </span>
                        <span className="truncate text-muted-foreground text-xs">
                          {index === 0 ? (
                            <T>
                              Best fit, <Var>{pick.entry.displayName}</Var>
                            </T>
                          ) : (
                            pick.entry.displayName
                          )}
                        </span>
                      </span>
                      {pick.current ? (
                        <span className="px-2 text-muted-foreground">
                          <T context="the model this chat already uses">In use</T>
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant={index === 0 ? "default" : "outline"}
                          aria-label={gt`Use ${{ model: pick.modelName }}`}
                          onClick={() => use(pick)}
                        >
                          <T>Use</T>
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </PopoverPopup>
    </Popover>
  );
}
