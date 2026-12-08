import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, type PomodoroSettings, getDurationForMode } from "../types";
import {
  type TimerState,
  createInitialState,
  getNextSession,
  secondsUntil,
  timerReducer,
} from "./timerMachine";

const settings: PomodoroSettings = {
  ...DEFAULT_SETTINGS,
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  longBreakInterval: 4,
};

const T0 = 1_000_000;

function running(state: TimerState, now = T0): TimerState {
  return timerReducer(state, { type: "start", now });
}

function ringing(): TimerState {
  const s = running(createInitialState(settings));
  return timerReducer(s, { type: "tick", now: T0 + 25 * 60_000 });
}

describe("getDurationForMode", () => {
  it("converts each mode's minutes to seconds", () => {
    expect(getDurationForMode("focus", settings)).toBe(1500);
    expect(getDurationForMode("shortBreak", settings)).toBe(300);
    expect(getDurationForMode("longBreak", settings)).toBe(900);
  });
});

describe("getNextSession", () => {
  it("follows a focus session with a short break and counts the pomodoro", () => {
    expect(getNextSession("focus", 0, settings)).toEqual({
      mode: "shortBreak",
      pomodoroCount: 1,
      autoStart: false,
    });
  });

  it("takes a long break when the count reaches a multiple of the interval", () => {
    expect(getNextSession("focus", 3, settings).mode).toBe("longBreak");
    expect(getNextSession("focus", 4, settings).mode).toBe("shortBreak");
    expect(getNextSession("focus", 7, settings).mode).toBe("longBreak");
  });

  it("returns to focus after either break without changing the count", () => {
    expect(getNextSession("shortBreak", 2, settings)).toEqual({
      mode: "focus",
      pomodoroCount: 2,
      autoStart: false,
    });
    expect(getNextSession("longBreak", 4, settings).mode).toBe("focus");
  });

  it("auto-starts breaks and pomodoros independently", () => {
    const s = { ...settings, autoStartBreaks: true, autoStartPomodoros: false };
    expect(getNextSession("focus", 0, s).autoStart).toBe(true);
    expect(getNextSession("shortBreak", 1, s).autoStart).toBe(false);
    const p = { ...settings, autoStartBreaks: false, autoStartPomodoros: true };
    expect(getNextSession("focus", 0, p).autoStart).toBe(false);
    expect(getNextSession("longBreak", 4, p).autoStart).toBe(true);
  });
});

describe("secondsUntil", () => {
  it("rounds partial seconds up", () => {
    expect(secondsUntil(T0 + 1500, T0)).toBe(2);
    expect(secondsUntil(T0 + 1000, T0)).toBe(1);
    expect(secondsUntil(T0 + 1, T0)).toBe(1);
  });

  it("is zero or negative once the end time has passed", () => {
    expect(secondsUntil(T0, T0)).toBe(0);
    expect(secondsUntil(T0, T0 + 2500)).toBe(-2);
  });
});

describe("timerReducer", () => {
  it("starts idle in focus with the full focus duration", () => {
    expect(createInitialState(settings)).toMatchObject({
      mode: "focus",
      timeRemaining: 1500,
      totalDuration: 1500,
      isRunning: false,
      isAlarmRinging: false,
      pomodoroCount: 0,
      endTime: null,
    });
  });

  it("start sets an absolute end time from the remaining seconds", () => {
    const s = running(createInitialState(settings));
    expect(s.isRunning).toBe(true);
    expect(s.endTime).toBe(T0 + 1500 * 1000);
  });

  it("tick updates the remaining time from the wall clock", () => {
    const s = timerReducer(running(createInitialState(settings)), {
      type: "tick",
      now: T0 + 10_400,
    });
    expect(s.timeRemaining).toBe(1490);
  });

  it("tick returns the same state when the displayed second has not changed", () => {
    const s = running(createInitialState(settings));
    expect(timerReducer(s, { type: "tick", now: T0 + 200 })).toBe(s);
  });

  it("tick is a no-op while idle", () => {
    const s = createInitialState(settings);
    expect(timerReducer(s, { type: "tick", now: T0 + 60_000 })).toBe(s);
  });

  it("tick at or past the end time stops the timer and rings the alarm", () => {
    const s = ringing();
    expect(s).toMatchObject({
      timeRemaining: 0,
      isRunning: false,
      isAlarmRinging: true,
      endTime: null,
    });
  });

  it("pause keeps the remaining time; a later start resumes from it", () => {
    let s = running(createInitialState(settings));
    s = timerReducer(s, { type: "tick", now: T0 + 60_000 });
    s = timerReducer(s, { type: "pause" });
    expect(s.isRunning).toBe(false);
    expect(s.endTime).toBeNull();
    expect(s.timeRemaining).toBe(1440);

    s = running(s, T0 + 600_000);
    expect(s.endTime).toBe(T0 + 600_000 + 1440 * 1000);
  });

  it("start is ignored while the alarm rings", () => {
    const s = ringing();
    expect(timerReducer(s, { type: "start", now: T0 })).toBe(s);
  });

  it("reset restores the current mode's full duration and silences the alarm", () => {
    const s = timerReducer(ringing(), { type: "reset" });
    expect(s).toMatchObject({
      mode: "focus",
      timeRemaining: 1500,
      totalDuration: 1500,
      isRunning: false,
      isAlarmRinging: false,
      pomodoroCount: 0,
    });
  });

  it("switchMode loads the new mode idle and keeps the pomodoro count", () => {
    let s = running(createInitialState(settings));
    s = timerReducer(s, { type: "switchMode", mode: "shortBreak" });
    expect(s).toMatchObject({
      mode: "shortBreak",
      timeRemaining: 300,
      totalDuration: 300,
      isRunning: false,
      pomodoroCount: 0,
      endTime: null,
    });
  });

  it("alarmDone advances to the next session idle by default", () => {
    const s = timerReducer(ringing(), { type: "alarmDone", now: T0 });
    expect(s).toMatchObject({
      mode: "shortBreak",
      pomodoroCount: 1,
      timeRemaining: 300,
      totalDuration: 300,
      isRunning: false,
      isAlarmRinging: false,
      endTime: null,
    });
  });

  it("alarmDone auto-starts the next session when configured", () => {
    let s = ringing();
    s = timerReducer(s, {
      type: "settingsChanged",
      settings: { ...settings, autoStartBreaks: true },
    });
    s = timerReducer(s, { type: "alarmDone", now: T0 + 5 });
    expect(s.isRunning).toBe(true);
    expect(s.endTime).toBe(T0 + 5 + 300 * 1000);
  });

  it("alarmDone is ignored when the alarm is no longer ringing", () => {
    const s = createInitialState(settings);
    expect(timerReducer(s, { type: "alarmDone", now: T0 })).toBe(s);
  });

  it("settingsChanged reloads the duration while idle", () => {
    const s = timerReducer(createInitialState(settings), {
      type: "settingsChanged",
      settings: { ...settings, focusDuration: 50 },
    });
    expect(s.timeRemaining).toBe(3000);
    expect(s.totalDuration).toBe(3000);
  });

  it("settingsChanged keeps a running session's length but stores the new settings", () => {
    let s = running(createInitialState(settings));
    s = timerReducer(s, { type: "tick", now: T0 + 5000 });
    const next = { ...settings, focusDuration: 50 };
    s = timerReducer(s, { type: "settingsChanged", settings: next });
    expect(s.isRunning).toBe(true);
    expect(s.timeRemaining).toBe(1495);
    expect(s.totalDuration).toBe(1500);
    expect(s.settings).toBe(next);
  });

  it("settingsChanged while ringing does not interrupt the alarm", () => {
    const s = timerReducer(ringing(), {
      type: "settingsChanged",
      settings: { ...settings, shortBreakDuration: 10 },
    });
    expect(s.isAlarmRinging).toBe(true);
    expect(s.timeRemaining).toBe(0);
    expect(timerReducer(s, { type: "alarmDone", now: T0 }).timeRemaining).toBe(600);
  });

  it("does not mutate the previous state", () => {
    const s = createInitialState(settings);
    const snapshot = structuredClone(s);
    running(s);
    timerReducer(s, { type: "switchMode", mode: "longBreak" });
    expect(s).toEqual(snapshot);
  });
});
