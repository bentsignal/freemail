import { Stack } from "expo-router";

import type { MobileMailbox } from "../store";
import { useColor } from "~/hooks/use-color";

export interface CleanViewMenuAction {
  disabled: boolean;
  label: string;
  onPress: () => void;
}

export interface SourceMenuAction {
  isShowingSource: boolean;
  onPress: () => void;
}

function ignore() {
  return undefined;
}

/** Mounted with the screen so the native push transition animates the header in. */
export function ThreadReaderLoadingToolbar({
  mailbox,
  title,
}: {
  mailbox: MobileMailbox;
  title: string | undefined;
}) {
  return (
    <ThreadReaderToolbar
      canMoveToInbox={false}
      isPinned={false}
      mailbox={mailbox}
      title={title ?? ""}
      onArchive={ignore}
      onDelete={ignore}
      onMoveToInbox={ignore}
      onPin={ignore}
      onReply={ignore}
      onRestore={ignore}
      onUnsubscribe={ignore}
    />
  );
}

interface ThreadReaderToolbarProps {
  canMoveToInbox: boolean;
  cleanViewAction?: CleanViewMenuAction;
  isPinned: boolean;
  mailbox: MobileMailbox;
  onArchive: () => void;
  onDelete: () => void;
  onMoveToInbox: () => void;
  onPin: () => void;
  onReply: () => void;
  onRestore: () => void;
  onUnsubscribe: () => void;
  sourceAction?: SourceMenuAction;
  title: string;
  unsubscribeName?: string;
}

export function ThreadReaderToolbar({
  canMoveToInbox,
  cleanViewAction,
  isPinned,
  mailbox,
  onArchive,
  onDelete,
  onMoveToInbox,
  onPin,
  onReply,
  onRestore,
  onUnsubscribe,
  sourceAction,
  title,
  unsubscribeName,
}: ThreadReaderToolbarProps) {
  const destructive = useColor("destructive");
  const viewMenu = getViewMenu(cleanViewAction, sourceAction);
  const isInbox = mailbox === "inbox";
  const isArchive = mailbox === "archive";
  const pinLabel = isPinned ? "Unpin" : "Pin";
  return (
    <>
      <Stack.Screen options={{ title }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu accessibilityLabel="More" icon="ellipsis">
          <Stack.Toolbar.MenuAction
            disabled={viewMenu.clean.disabled}
            hidden={viewMenu.clean.hidden}
            icon="sparkles"
            onPress={viewMenu.clean.onPress}
          >
            {viewMenu.clean.label}
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={viewMenu.source.hidden}
            icon="chevron.left.forwardslash.chevron.right"
            onPress={viewMenu.source.onPress}
          >
            {viewMenu.source.label}
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={!isInbox}
            icon={isPinned ? "pin.slash" : "pin"}
            onPress={onPin}
          >
            {pinLabel}
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={!isInbox || !unsubscribeName}
            icon="envelope.badge.shield.half.filled"
            onPress={onUnsubscribe}
          >
            {`Unsubscribe from ${unsubscribeName ?? ""}`}
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.Button
          accessibilityLabel="Archive"
          hidden={!isInbox}
          icon="archivebox"
          onPress={onArchive}
        />
        <Stack.Toolbar.Button
          accessibilityLabel="Move to Inbox"
          hidden={mailbox !== "all" || !canMoveToInbox}
          icon="tray.and.arrow.down"
          onPress={onMoveToInbox}
        />
        <Stack.Toolbar.Button
          accessibilityLabel="Restore"
          hidden={!isArchive}
          icon="arrow.uturn.backward"
          onPress={onRestore}
        />
        <Stack.Toolbar.Button
          accessibilityLabel="Delete"
          hidden={!isArchive}
          icon="trash"
          tintColor={destructive}
          onPress={onDelete}
        />
        <Stack.Toolbar.Button
          accessibilityLabel="Reply"
          hidden={isArchive}
          icon="arrowshape.turn.up.left"
          onPress={onReply}
        />
      </Stack.Toolbar>
    </>
  );
}

function getViewMenu(
  cleanViewAction: CleanViewMenuAction | undefined,
  sourceAction: SourceMenuAction | undefined,
) {
  return {
    clean: getCleanViewMenuItem(cleanViewAction),
    source: getSourceMenuItem(sourceAction),
  };
}

function getCleanViewMenuItem(action: CleanViewMenuAction | undefined) {
  return {
    disabled: action?.disabled ?? true,
    hidden: !action,
    label: action?.label ?? "",
    onPress: action?.onPress ?? ignore,
  };
}

function getSourceMenuItem(action: SourceMenuAction | undefined) {
  return {
    hidden: !action,
    label: action?.isShowingSource ? "Hide Source" : "View Source",
    onPress: action?.onPress ?? ignore,
  };
}
