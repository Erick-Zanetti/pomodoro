import { useCallback, useEffect, useReducer, useState } from "react";
import { type PomodoroSettings, type TimerMode } from "../types";
import { ensureAudioReady, playAlarm, stopAlarm } from "../utils/alarm";
import { createInitialState, timerReducer } from "./timerMachine";

interface TimerAPI {
  mode: TimerMode;
  timeRemaining: number;
  totalDuration: number;
  isRunning: boolean;
  pomodoroCount: number;
  isAlarmRinging: boolean;
  start: () => void;
  pause: () => void;
  reset: () => void;
  switchMode: (mode: TimerMode) => void;
}

/** How often the countdown re-reads the wall clock (4x/sec for an accurate display). */
const TICK_MS = 250;
/** How long the alarm rings before the next session is loaded. */
const ALARM_MS = 4500;

export function useTimer(settings: PomodoroSettings): TimerAPI {
  const [state, dispatch] = useReducer(timerReducer, settings, createInitialState);

  // Feed new settings into the machine during render (not in an effect), so an idle
  // timer shows the new duration in the same render that received the settings.
  const [prevSettings, setPrevSettings] = useState(settings);
  if (settings !== prevSettings) {
    setPrevSettings(settings);
    dispatch({ type: "settingsChanged", settings });
  }

  const { isRunning, isAlarmRinging } = state;

  // Countdown: poll the wall clock while running; the end time lives in the state.
  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => dispatch({ type: "tick", now: Date.now() }), TICK_MS);
    return () => clearInterval(id);
  }, [isRunning]);

  // Alarm: ring, then advance to the next session. Resetting or switching mode while
  // it rings clears isAlarmRinging, which cancels the pending advance via the cleanup.
  useEffect(() => {
    if (!isAlarmRinging) return;
    playAlarm();
    const id = setTimeout(() => {
      stopAlarm();
      dispatch({ type: "alarmDone", now: Date.now() });
    }, ALARM_MS);
    return () => clearTimeout(id);
  }, [isAlarmRinging]);

  const start = useCallback(() => {
    ensureAudioReady();
    dispatch({ type: "start", now: Date.now() });
  }, []);

  const pause = useCallback(() => dispatch({ type: "pause" }), []);

  const reset = useCallback(() => {
    stopAlarm();
    dispatch({ type: "reset" });
  }, []);

  const switchMode = useCallback((mode: TimerMode) => {
    stopAlarm();
    dispatch({ type: "switchMode", mode });
  }, []);

  return {
    mode: state.mode,
    timeRemaining: state.timeRemaining,
    totalDuration: state.totalDuration,
    isRunning,
    pomodoroCount: state.pomodoroCount,
    isAlarmRinging,
    start,
    pause,
    reset,
    switchMode,
  };
}
