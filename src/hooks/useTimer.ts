import { useState, useRef, useCallback, useEffect } from "react";
import { type TimerMode, type PomodoroSettings, getDurationForMode } from "../types";
import { playAlarm, stopAlarm, ensureAudioReady } from "../utils/alarm";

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

export function useTimer(settings: PomodoroSettings): TimerAPI {
  const [mode, setMode] = useState<TimerMode>("focus");
  const [timeRemaining, setTimeRemaining] = useState(() =>
    getDurationForMode("focus", settings)
  );
  const [totalDuration, setTotalDuration] = useState(() =>
    getDurationForMode("focus", settings)
  );
  const [isRunning, setIsRunning] = useState(false);
  const [pomodoroCount, setPomodoroCount] = useState(0);
  const [isAlarmRinging, setIsAlarmRinging] = useState(false);

  const endTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    endTimeRef.current = null;
  }, []);

  const advanceToNext = useCallback(
    (currentMode: TimerMode, currentCount: number) => {
      const s = settingsRef.current;
      let nextMode: TimerMode;
      let nextCount = currentCount;

      if (currentMode === "focus") {
        nextCount = currentCount + 1;
        nextMode =
          nextCount % s.longBreakInterval === 0 ? "longBreak" : "shortBreak";
      } else {
        nextMode = "focus";
      }

      const dur = getDurationForMode(nextMode, s);
      setMode(nextMode);
      setTimeRemaining(dur);
      setTotalDuration(dur);
      setPomodoroCount(nextCount);

      const shouldAutoStart =
        (nextMode === "focus" && s.autoStartPomodoros) ||
        (nextMode !== "focus" && s.autoStartBreaks);

      if (shouldAutoStart) {
        endTimeRef.current = Date.now() + dur * 1000;
        setIsRunning(true);
      } else {
        setIsRunning(false);
      }
    },
    []
  );

  // Main countdown effect
  useEffect(() => {
    if (!isRunning) {
      clearTimer();
      return;
    }

    // Set absolute end time if not already set
    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + timeRemaining * 1000;
    }

    intervalRef.current = setInterval(() => {
      const remaining = Math.ceil(
        (endTimeRef.current! - Date.now()) / 1000
      );

      if (remaining <= 0) {
        clearTimer();
        setTimeRemaining(0);
        setIsRunning(false);
        setIsAlarmRinging(true);
        playAlarm();

        // Advance after alarm finishes
        setTimeout(() => {
          setIsAlarmRinging(false);
          stopAlarm();
          advanceToNext(mode, pomodoroCount);
        }, 4500);
      } else {
        setTimeRemaining(remaining);
      }
    }, 250); // Check 4x/sec for accuracy

    return clearTimer;
  }, [isRunning, mode, pomodoroCount, clearTimer, advanceToNext, timeRemaining]);

  const start = useCallback(() => {
    ensureAudioReady();
    if (isAlarmRinging) return;
    endTimeRef.current = Date.now() + timeRemaining * 1000;
    setIsRunning(true);
  }, [timeRemaining, isAlarmRinging]);

  const pause = useCallback(() => {
    clearTimer();
    setIsRunning(false);
  }, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    stopAlarm();
    setIsAlarmRinging(false);
    setIsRunning(false);
    const dur = getDurationForMode(mode, settingsRef.current);
    setTimeRemaining(dur);
    setTotalDuration(dur);
  }, [mode, clearTimer]);

  const switchMode = useCallback(
    (newMode: TimerMode) => {
      clearTimer();
      stopAlarm();
      setIsAlarmRinging(false);
      setIsRunning(false);
      setMode(newMode);
      const dur = getDurationForMode(newMode, settingsRef.current);
      setTimeRemaining(dur);
      setTotalDuration(dur);
    },
    [clearTimer]
  );

  // Reset timer when settings change for current mode
  useEffect(() => {
    if (!isRunning && !isAlarmRinging) {
      const dur = getDurationForMode(mode, settings);
      setTimeRemaining(dur);
      setTotalDuration(dur);
    }
  }, [
    settings.focusDuration,
    settings.shortBreakDuration,
    settings.longBreakDuration,
    mode,
    isRunning,
    isAlarmRinging,
    settings,
  ]);

  return {
    mode,
    timeRemaining,
    totalDuration,
    isRunning,
    pomodoroCount,
    isAlarmRinging,
    start,
    pause,
    reset,
    switchMode,
  };
}
