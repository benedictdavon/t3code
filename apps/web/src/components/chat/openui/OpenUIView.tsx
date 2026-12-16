import "./disableDevtools";

import { Renderer } from "@openuidev/react-lang";

import { openUILibrary } from "./library";

export default function OpenUIView({ source, isStreaming }: { source: string; isStreaming: boolean }) {
  return (
    <div className="openui-block p-3 text-sm" data-thread-find-ignore>
      <Renderer response={source} library={openUILibrary} isStreaming={isStreaming} />
    </div>
  );
}
