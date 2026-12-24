import { useGT } from "gt-react";
import { CodeIcon, LayoutDashboardIcon } from "lucide-react";
import { lazy, Suspense, use, useState, type ReactNode } from "react";

import { RenderErrorBoundary } from "../RenderErrorBoundary";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { MarkdownCodeBlock } from "./MarkdownCodeBlock";
import { findRevealRef, MarkdownFindContext } from "./markdownFindContext";

const OpenUIView = lazy(() => import("./openui/OpenUIView"));

export const isOpenUIFenceLanguage = (language: string) => /^openui(?:-lang)?$/i.test(language);

export function MarkdownOpenUICodeBlock({
  code,
  language,
  fenceTitle,
  theme,
  isStreaming,
  children,
}: {
  code: string;
  language: string;
  fenceTitle: string | null;
  theme: "light" | "dark";
  isStreaming: boolean;
  children: ReactNode;
}) {
  const gt = useGT();
  const [showCode, setShowCode] = useState(false);
  const searching = use(MarkdownFindContext);
  const sourceRevealRef = findRevealRef(() => setShowCode(true));
  const canShowUI = code.trim().length > 0;
  const showUI = canShowUI && !showCode;
  const toggleLabel = showCode ? gt`Show UI` : gt`Show code`;
  return (
    <MarkdownCodeBlock
      code={code}
      language={language}
      fenceTitle={fenceTitle}
      theme={theme}
      isStreaming={isStreaming}
      canWrap={!showUI}
      diagram={showUI}
      viewToggle={
        canShowUI ? (
          <SharedTooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                onClick={() => setShowCode((value) => !value)}
                aria-label={toggleLabel}
              />
            }
            label={toggleLabel}
          >
            {showCode ? (
              <LayoutDashboardIcon className="size-3" />
            ) : (
              <CodeIcon className="size-3" />
            )}
          </SharedTooltipTrigger>
        ) : null
      }
    >
      {showUI ? (
        <RenderErrorBoundary resetKeys={[code, theme]} fallback={children}>
          <Suspense fallback={children}>
            <OpenUIView source={code} isStreaming={isStreaming} />
          </Suspense>
          {searching ? (
            <pre ref={sourceRevealRef} hidden aria-hidden>
              {code}
            </pre>
          ) : null}
        </RenderErrorBoundary>
      ) : (
        children
      )}
    </MarkdownCodeBlock>
  );
}
