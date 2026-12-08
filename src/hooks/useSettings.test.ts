import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../types";
import { useSettings } from "./useSettings";

const KEY = "pomodoro-settings";

describe("useSettings", () => {
  it("falls back to the defaults when nothing is stored", () => {
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
  });

  it("merges stored values over the defaults", () => {
    localStorage.setItem(KEY, JSON.stringify({ focusDuration: 40 }));
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual({ ...DEFAULT_SETTINGS, focusDuration: 40 });
  });

  it("ignores corrupt stored JSON", () => {
    localStorage.setItem(KEY, "{not json");
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
  });

  it("updateSettings applies a patch and persists it", () => {
    const { result } = renderHook(() => useSettings());
    act(() => result.current.updateSettings({ shortBreakDuration: 7, autoStartBreaks: true }));
    const expected = { ...DEFAULT_SETTINGS, shortBreakDuration: 7, autoStartBreaks: true };
    expect(result.current.settings).toEqual(expected);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(expected);
  });

  it("resetSettings restores and persists the defaults", () => {
    localStorage.setItem(KEY, JSON.stringify({ focusDuration: 40 }));
    const { result } = renderHook(() => useSettings());
    act(() => result.current.resetSettings());
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(DEFAULT_SETTINGS);
  });
});
