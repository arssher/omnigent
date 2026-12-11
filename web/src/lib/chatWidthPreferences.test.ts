import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, onTestFinished, vi } from "vitest";
import {
  CHAT_WIDEN_TEXT_STORAGE_KEY,
  CHAT_WIDTH_STORAGE_KEY,
  applyChatWidth,
  followChatWidthChanges,
  notifyChatWidthChanged,
  readChatWidenText,
  readChatWidth,
  useChatWidenText,
  useChatWidth,
  writeChatWidenText,
  writeChatWidth,
} from "./chatWidthPreferences";

// Covers the choices and the <html> attributes; storedChoicePreference.test.ts covers shared storage.
const root = document.documentElement;

afterEach(() => {
  vi.restoreAllMocks();
  writeChatWidth("auto");
  writeChatWidenText(false);
  localStorage.clear();
});

it("defaults to Auto, sets no attributes, and only stores a wider choice", () => {
  applyChatWidth();
  expect(readChatWidth()).toBe("auto");
  expect(root.hasAttribute("data-chat-width")).toBe(false);
  localStorage.setItem(CHAT_WIDTH_STORAGE_KEY, "wide");
  expect(readChatWidth()).toBe("auto");

  writeChatWidth("120");
  expect(localStorage.getItem(CHAT_WIDTH_STORAGE_KEY)).toBe("120");
  expect(root.getAttribute("data-chat-width")).toBe("120");

  writeChatWidth("auto");
  expect(localStorage.getItem(CHAT_WIDTH_STORAGE_KEY)).toBeNull();
  expect(root.hasAttribute("data-chat-width")).toBe(false);
});

it("widens text only while the chat is wider than Auto", () => {
  writeChatWidenText(true);
  expect(localStorage.getItem(CHAT_WIDEN_TEXT_STORAGE_KEY)).toBe("true");
  expect(root.hasAttribute("data-chat-widen-text")).toBe(false);

  writeChatWidth("full");
  expect(root.getAttribute("data-chat-width")).toBe("full");
  expect(root.hasAttribute("data-chat-widen-text")).toBe(true);

  writeChatWidenText(false);
  expect(localStorage.getItem(CHAT_WIDEN_TEXT_STORAGE_KEY)).toBeNull();
  expect(root.hasAttribute("data-chat-widen-text")).toBe(false);

  writeChatWidenText(true);
  writeChatWidth("auto");
  expect(readChatWidenText()).toBe(true);
  expect(root.hasAttribute("data-chat-widen-text")).toBe(false);
});

it("follows another window's write and a same-tab import", () => {
  onTestFinished(followChatWidthChanges());
  const width = renderHook(() => useChatWidth());
  const widenText = renderHook(() => useChatWidenText());

  act(() => {
    localStorage.setItem(CHAT_WIDTH_STORAGE_KEY, "160");
    localStorage.setItem(CHAT_WIDEN_TEXT_STORAGE_KEY, "true");
    window.dispatchEvent(new StorageEvent("storage", { key: CHAT_WIDTH_STORAGE_KEY }));
    window.dispatchEvent(new StorageEvent("storage", { key: CHAT_WIDEN_TEXT_STORAGE_KEY }));
  });
  expect(width.result.current).toBe("160");
  expect(widenText.result.current).toBe(true);
  expect(root.getAttribute("data-chat-width")).toBe("160");
  expect(root.hasAttribute("data-chat-widen-text")).toBe(true);

  act(() => {
    localStorage.setItem(CHAT_WIDTH_STORAGE_KEY, "100");
    notifyChatWidthChanged();
  });
  expect(width.result.current).toBe("100");
  expect(root.getAttribute("data-chat-width")).toBe("100");
});

it("keeps this tab's choice when storage refuses to save it", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota exceeded");
  });
  const { result } = renderHook(() => useChatWidth());

  act(() => writeChatWidth("120"));
  expect(localStorage.getItem(CHAT_WIDTH_STORAGE_KEY)).toBeNull();
  expect(result.current).toBe("120");
  expect(root.getAttribute("data-chat-width")).toBe("120");
});
