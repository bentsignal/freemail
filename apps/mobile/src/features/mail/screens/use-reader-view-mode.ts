import { useState } from "react";

import type { MailMessage } from "@freemail/features/mail";
import { getDefaultReaderView } from "@freemail/features/mail";

import type { MessageViewMode } from "./thread-message-body";
import type { SourceMenuAction } from "./thread-reader-toolbar";

/** Hiding the source returns to the view that was showing before it. */
export function useReaderViewMode(messages: readonly MailMessage[]) {
  const [viewMode, setViewMode] = useState<MessageViewMode>(() =>
    getDefaultReaderView(messages),
  );
  const [textViewMode, setTextViewMode] = useState(viewMode);
  function changeViewMode(mode: MessageViewMode) {
    setViewMode(mode);
    if (mode !== "source") setTextViewMode(mode);
  }
  const sourceAction = {
    isShowingSource: viewMode === "source",
    onPress: () =>
      changeViewMode(viewMode === "source" ? textViewMode : "source"),
  } satisfies SourceMenuAction;
  return { changeViewMode, sourceAction, viewMode };
}
