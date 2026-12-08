import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type PomodoroSettings } from "../types";
import { useTimer } from "./useTimer";

vi.mock("../utils/alarm", () => ({
  playAlarm: vi.fn(),
  stopAlarm: vi.fn(),
  ensureAudioReady: vi.fn(),
}));

const alarm = await import("../utils/alarm");

const ALARM_MS = 4500;

const fastSettings: PomodoroSettings = {
  ...DEFAULT_SETTINGS,
  focusDuration: 1,
  shortBreakDuration: 2,
  longBreakDuration: 3,
  longBreakInterval: 2,
};

function setup(settings: PomodoroSettings = fastSettings) {
  return renderHook(({ s }) => useTimer(s), { initialProps: { s: settings } });
}

/** Advance fake time in small steps so the 250 ms polling interval observes it. */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Run the current session to zero and let the alarm finish. */
function completeSession(result: { current: ReturnType<typeof useTimer> }) {
  advance(result.current.timeRemaining * 1000 + 250);
  advance(ALARM_MS);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(alarm.playAlarm).mockClear();
  vi.mocked(alarm.stopAlarm).mockClear();
  vi.mocked(alarm.ensureAudioReady).mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useTimer", () => {
  it("starts idle in focus mode with the full focus duration", () => {
    const { result } = setup();
    expect(result.current.mode).toBe("focus");
    expect(result.current.timeRemaining).toBe(60);
    expect(result.current.totalDuration).toBe(60);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.pomodoroCount).toBe(0);
    expect(result.current.isAlarmRinging).toBe(false);
  });

  it("does not tick while idle", () => {
    const { result } = setup();
    advance(10_000);
    expect(result.current.timeRemaining).toBe(60);
  });

  it("counts down once started and unlocks audio on start", () => {
    const { result } = setup();
    act(() => result.current.start());
    expect(result.current.isRunning).toBe(true);
    expect(alarm.ensureAudioReady).toHaveBeenCalledTimes(1);

    advance(1000);
    expect(result.current.timeRemaining).toBe(59);
    advance(9000);
    expect(result.current.timeRemaining).toBe(50);
  });

  it("pause freezes the remaining time and resume continues from it", () => {
    const { result } = setup();
    act(() => result.current.start());
    advance(10_000);
    act(() => result.current.pause());
    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeRemaining).toBe(50);

    advance(30_000);
    expect(result.current.timeRemaining).toBe(50);

    act(() => result.current.start());
    advance(5000);
    expect(result.current.isRunning).toBe(true);
    expect(result.current.timeRemaining).toBe(45);
  });

  it("reset stops the timer and restores the full duration of the current mode", () => {
    const { result } = setup();
    act(() => result.current.start());
    advance(15_000);
    act(() => result.current.reset());
    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeRemaining).toBe(60);
    expect(result.current.totalDuration).toBe(60);
    advance(5000);
    expect(result.current.timeRemaining).toBe(60);
  });

  it("switchMode stops the timer and loads the new mode's duration", () => {
    const { result } = setup();
    act(() => result.current.start());
    advance(3000);
    act(() => result.current.switchMode("longBreak"));
    expect(result.current.mode).toBe("longBreak");
    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeRemaining).toBe(180);
    expect(result.current.totalDuration).toBe(180);
    expect(result.current.pomodoroCount).toBe(0);
  });

  it("rings the alarm at zero, then advances focus -> short break without auto-start", () => {
    const { result } = setup();
    act(() => result.current.start());
    advance(60_000 + 250);

    expect(result.current.timeRemaining).toBe(0);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.isAlarmRinging).toBe(true);
    expect(alarm.playAlarm).toHaveBeenCalledTimes(1);

    advance(ALARM_MS);
    expect(result.current.isAlarmRinging).toBe(false);
    expect(alarm.stopAlarm).toHaveBeenCalled();
    expect(result.current.mode).toBe("shortBreak");
    expect(result.current.pomodoroCount).toBe(1);
    expect(result.current.timeRemaining).toBe(120);
    expect(result.current.totalDuration).toBe(120);
    expect(result.current.isRunning).toBe(false);
  });

  it("start is ignored while the alarm is ringing", () => {
    const { result } = setup();
    act(() => result.current.start());
    advance(60_000 + 250);
    expect(result.current.isAlarmRinging).toBe(true);

    act(() => result.current.start());
    expect(result.current.isRunning).toBe(false);
  });

  it("reset while the alarm rings cancels the pending advance", () => {
    const { result } = setup();
    act(() => result.current.start());
    advance(60_000 + 250);
    expect(result.current.isAlarmRinging).toBe(true);

    act(() => result.current.reset());
    expect(result.current.isAlarmRinging).toBe(false);
    expect(alarm.stopAlarm).toHaveBeenCalled();
    advance(ALARM_MS * 2);
    expect(result.current.mode).toBe("focus");
    expect(result.current.pomodoroCount).toBe(0);
    expect(result.current.timeRemaining).toBe(60);
  });

  it("switching mode while the alarm rings cancels the pending advance", () => {
    const { result } = setup();
    act(() => result.current.start());
    advance(60_000 + 250);
    act(() => result.current.switchMode("longBreak"));
    advance(ALARM_MS * 2);
    expect(result.current.mode).toBe("longBreak");
    expect(result.current.pomodoroCount).toBe(0);
    expect(result.current.timeRemaining).toBe(180);
  });

  it("stops ticking after unmount", () => {
    const { result, unmount } = setup();
    act(() => result.current.start());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("goes back to focus after a break and takes a long break every N pomodoros", () => {
    const { result } = setup();

    act(() => result.current.start());
    completeSession(result);
    expect(result.current.mode).toBe("shortBreak");

    act(() => result.current.start());
    completeSession(result);
    expect(result.current.mode).toBe("focus");
    expect(result.current.pomodoroCount).toBe(1);

    act(() => result.current.start());
    completeSession(result);
    expect(result.current.mode).toBe("longBreak");
    expect(result.current.pomodoroCount).toBe(2);
    expect(result.current.timeRemaining).toBe(180);
  });

  it("auto-starts breaks and pomodoros when enabled", () => {
    const { result } = setup({
      ...fastSettings,
      autoStartBreaks: true,
      autoStartPomodoros: true,
    });

    act(() => result.current.start());
    completeSession(result);
    expect(result.current.mode).toBe("shortBreak");
    expect(result.current.isRunning).toBe(true);
    advance(1000);
    expect(result.current.timeRemaining).toBe(119);

    advance(119_000 + 250);
    advance(ALARM_MS);
    expect(result.current.mode).toBe("focus");
    expect(result.current.isRunning).toBe(true);
  });

  it("only auto-starts the session type that is enabled", () => {
    const { result } = setup({ ...fastSettings, autoStartBreaks: true });

    act(() => result.current.start());
    completeSession(result);
    expect(result.current.mode).toBe("shortBreak");
    expect(result.current.isRunning).toBe(true);

    completeSession(result);
    expect(result.current.mode).toBe("focus");
    expect(result.current.isRunning).toBe(false);
  });

  it("applies new durations immediately while idle", () => {
    const { result, rerender } = setup();
    rerender({ s: { ...fastSettings, focusDuration: 50 } });
    expect(result.current.timeRemaining).toBe(3000);
    expect(result.current.totalDuration).toBe(3000);
  });

  it("does not interrupt a running session when settings change", () => {
    const { result, rerender } = setup();
    act(() => result.current.start());
    advance(5000);
    rerender({ s: { ...fastSettings, focusDuration: 50 } });
    expect(result.current.isRunning).toBe(true);
    expect(result.current.timeRemaining).toBe(55);
    expect(result.current.totalDuration).toBe(60);
  });

  it("uses the latest settings when advancing to the next session", () => {
    const { result, rerender } = setup();
    act(() => result.current.start());
    rerender({ s: { ...fastSettings, shortBreakDuration: 7 } });
    completeSession(result);
    expect(result.current.mode).toBe("shortBreak");
    expect(result.current.timeRemaining).toBe(420);
  });

  it("keeps time accurately from the wall clock even if ticks are delayed", () => {
    const { result } = setup();
    act(() => result.current.start());
    // Simulate a throttled background tab: wall clock jumps, one tick fires.
    act(() => {
      vi.setSystemTime(Date.now() + 20_000);
      vi.advanceTimersByTime(250);
    });
    expect(result.current.timeRemaining).toBe(40);
  });
});
