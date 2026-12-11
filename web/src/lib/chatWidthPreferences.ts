// Per-device choice of how wide the chat column may grow, counted in columns
// of chat code. "auto" keeps the responsive default; every other choice only
// widens the column, so code blocks, tables and diagrams fit without wrapping.
// "Widen text too" lets paragraphs follow the wider column. Both are mirrored
// onto the style root as data attributes, which the chat-column CSS reads.

import { useSyncExternalStore } from "react";
import { getStyleRoot } from "./host";
import { createStoredChoicePreference, isStorageEventFor } from "./storedChoicePreference";

export const CHAT_WIDTH_STORAGE_KEY = "omnigent:chat-width";
export const CHAT_WIDEN_TEXT_STORAGE_KEY = "omnigent:chat-widen-text";

export const CHAT_WIDTHS = ["auto", "100", "120", "160", "full"] as const;
export type ChatWidth = (typeof CHAT_WIDTHS)[number];

export const DEFAULT_CHAT_WIDTH: ChatWidth = "auto";
export const DEFAULT_CHAT_WIDEN_TEXT = false;

const widthPreference = createStoredChoicePreference(
  CHAT_WIDTH_STORAGE_KEY,
  CHAT_WIDTHS,
  DEFAULT_CHAT_WIDTH,
);
const widenTextPreference = createStoredChoicePreference(
  CHAT_WIDEN_TEXT_STORAGE_KEY,
  ["false", "true"],
  DEFAULT_CHAT_WIDEN_TEXT ? "true" : "false",
);

// This tab's choices while storage refuses to save them, so the controls still work.
let unsavedWidth: ChatWidth | undefined;
let unsavedWidenText: boolean | undefined;

/** Read the width; unknown values, and unreadable storage with no unsaved choice, mean Auto. */
export function readChatWidth(): ChatWidth {
  return unsavedWidth ?? widthPreference.read();
}

/** Read whether paragraphs follow a widened column. */
export function readChatWidenText(): boolean {
  return unsavedWidenText ?? widenTextPreference.read() === "true";
}

/** Mirror both preferences onto the style root; with Auto, neither attribute is set. */
export function applyChatWidth(): void {
  const root = getStyleRoot();
  if (!root) return;
  const width = readChatWidth();
  if (width === DEFAULT_CHAT_WIDTH) {
    root.removeAttribute("data-chat-width");
    root.removeAttribute("data-chat-widen-text");
    return;
  }
  root.setAttribute("data-chat-width", width);
  root.toggleAttribute("data-chat-widen-text", readChatWidenText());
}

/** Persist the width and re-lay the chat column. */
export function writeChatWidth(width: ChatWidth): void {
  unsavedWidth = width;
  if (widthPreference.write(width)) unsavedWidth = undefined;
  applyChatWidth();
}

/** Persist whether paragraphs follow a widened column. */
export function writeChatWidenText(widen: boolean): void {
  unsavedWidenText = widen;
  if (widenTextPreference.write(widen ? "true" : "false")) unsavedWidenText = undefined;
  applyChatWidth();
}

/** Re-read after a same-tab write that bypassed the writers (settings import). */
export function notifyChatWidthChanged(): void {
  unsavedWidth = undefined;
  unsavedWidenText = undefined;
  applyChatWidth();
  widthPreference.notifyChanged();
  widenTextPreference.notifyChanged();
}

/** Re-lay the column when another window changes either preference; call once at boot. */
export function followChatWidthChanges(): () => void {
  const onStorage = (event: StorageEvent) => {
    const width = isStorageEventFor(event, CHAT_WIDTH_STORAGE_KEY);
    const widenText = isStorageEventFor(event, CHAT_WIDEN_TEXT_STORAGE_KEY);
    if (width) unsavedWidth = undefined;
    if (widenText) unsavedWidenText = undefined;
    if (width || widenText) applyChatWidth();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

/** Live width, including changes made in other windows. */
export function useChatWidth(): ChatWidth {
  return useSyncExternalStore(widthPreference.subscribe, readChatWidth, () => DEFAULT_CHAT_WIDTH);
}

/** Live "Widen text too" choice, including changes made in other windows. */
export function useChatWidenText(): boolean {
  return useSyncExternalStore(
    widenTextPreference.subscribe,
    readChatWidenText,
    () => DEFAULT_CHAT_WIDEN_TEXT,
  );
}
