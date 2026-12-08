import { type PomodoroSettings, type TimerMode, getDurationForMode } from "../types";

/**
 * Pure state machine behind `useTimer`. Every transition takes the current wall-clock
 * time as an argument (instead of reading `Date.now()`), so it can be unit-tested
 * without timers and stays pure for React.
 */
export interface TimerState {
  mode: TimerMode;
  timeRemaining: number; // seconds
  totalDuration: number; // seconds
  isRunning: boolean;
  pomodoroCount: number;
  isAlarmRinging: boolean;
  /** Absolute timestamp (ms) the running session ends at; null when not running. */
  endTime: number | null;
  /** Latest settings, used whenever a new session is loaded. */
  settings: PomodoroSettings;
}

export type TimerAction =
  | { type: "start"; now: number }
  | { type: "pause" }
  | { type: "reset" }
  | { type: "switchMode"; mode: TimerMode }
  | { type: "tick"; now: number }
  | { type: "alarmDone"; now: number }
  | { type: "settingsChanged"; settings: PomodoroSettings };

export interface NextSession {
  mode: TimerMode;
  pomodoroCount: number;
  autoStart: boolean;
}

/** Which session follows `mode`: focus -> short/long break -> focus. */
export function getNextSession(
  mode: TimerMode,
  pomodoroCount: number,
  settings: PomodoroSettings
): NextSession {
  if (mode === "focus") {
    const nextCount = pomodoroCount + 1;
    return {
      mode: nextCount % settings.longBreakInterval === 0 ? "longBreak" : "shortBreak",
      pomodoroCount: nextCount,
      autoStart: settings.autoStartBreaks,
    };
  }
  return { mode: "focus", pomodoroCount, autoStart: settings.autoStartPomodoros };
}

/** Whole seconds left until `endTime`, rounded up so the display never shows 00:00 early. */
export function secondsUntil(endTime: number, now: number): number {
  return Math.ceil((endTime - now) / 1000);
}

export function createInitialState(settings: PomodoroSettings): TimerState {
  const duration = getDurationForMode("focus", settings);
  return {
    mode: "focus",
    timeRemaining: duration,
    totalDuration: duration,
    isRunning: false,
    pomodoroCount: 0,
    isAlarmRinging: false,
    endTime: null,
    settings,
  };
}

/** Stop everything and load the full duration of `mode`. */
function loadMode(state: TimerState, mode: TimerMode): TimerState {
  const duration = getDurationForMode(mode, state.settings);
  return {
    ...state,
    mode,
    timeRemaining: duration,
    totalDuration: duration,
    isRunning: false,
    isAlarmRinging: false,
    endTime: null,
  };
}

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case "start":
      if (state.isAlarmRinging) return state;
      return {
        ...state,
        isRunning: true,
        endTime: action.now + state.timeRemaining * 1000,
      };

    case "pause":
      return { ...state, isRunning: false, endTime: null };

    case "reset":
      return loadMode(state, state.mode);

    case "switchMode":
      return loadMode(state, action.mode);

    case "tick": {
      if (!state.isRunning || state.endTime === null) return state;
      const remaining = secondsUntil(state.endTime, action.now);
      if (remaining <= 0) {
        return {
          ...state,
          timeRemaining: 0,
          isRunning: false,
          isAlarmRinging: true,
          endTime: null,
        };
      }
      if (remaining === state.timeRemaining) return state;
      return { ...state, timeRemaining: remaining };
    }

    case "alarmDone": {
      if (!state.isAlarmRinging) return state;
      const next = getNextSession(state.mode, state.pomodoroCount, state.settings);
      const loaded = loadMode({ ...state, pomodoroCount: next.pomodoroCount }, next.mode);
      if (!next.autoStart) return loaded;
      return {
        ...loaded,
        isRunning: true,
        endTime: action.now + loaded.timeRemaining * 1000,
      };
    }

    case "settingsChanged": {
      const updated = { ...state, settings: action.settings };
      // A running or ringing session keeps its length; idle timers pick up the change.
      if (state.isRunning || state.isAlarmRinging) return updated;
      return loadMode(updated, state.mode);
    }
  }
}
