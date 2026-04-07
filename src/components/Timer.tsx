import ProgressRing from "./ProgressRing";
import { type TimerMode, MODE_LABELS } from "../types";

interface TimerProps {
  mode: TimerMode;
  timeRemaining: number;
  totalDuration: number;
  pomodoroCount: number;
  isAlarmRinging: boolean;
  longBreakInterval: number;
}

function formatTime(seconds: number): { minutes: string; secs: string } {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return {
    minutes: String(m).padStart(2, "0"),
    secs: String(s).padStart(2, "0"),
  };
}

export default function Timer({
  mode,
  timeRemaining,
  totalDuration,
  pomodoroCount,
  isAlarmRinging,
  longBreakInterval,
}: TimerProps) {
  const progress = totalDuration > 0 ? 1 - timeRemaining / totalDuration : 0;
  const { minutes, secs } = formatTime(timeRemaining);

  const accentColor = mode === "focus" ? "#C4654A" : "#8B9A7B";
  const glowColor =
    mode === "focus"
      ? "rgba(196, 101, 74, 0.15)"
      : "rgba(139, 154, 123, 0.12)";

  const completedInCycle = pomodoroCount % longBreakInterval;

  return (
    <div
      className={`relative flex items-center justify-center ${isAlarmRinging ? "alarm-active" : ""}`}
    >
      {/* Outer glow */}
      <div
        className="absolute rounded-full blur-3xl"
        style={{
          width: 340,
          height: 340,
          background: glowColor,
          opacity: progress > 0 ? 0.8 : 0.3,
          transition: "opacity 2s ease",
        }}
      />

      {/* Ring */}
      <div className="relative">
        <ProgressRing
          progress={progress}
          size={300}
          strokeWidth={6}
          color={accentColor}
        />

        {/* Content inside ring */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {/* Time display */}
          <div className="flex items-baseline gap-1" style={{ fontFamily: "var(--font-display)" }}>
            <span className="text-7xl font-bold tracking-tight text-cream">
              {minutes}
            </span>
            <span
              className="text-5xl font-bold text-cream-dim"
              style={{ marginBottom: 4 }}
            >
              :
            </span>
            <span className="text-7xl font-bold tracking-tight text-cream">
              {secs}
            </span>
          </div>

          {/* Mode label */}
          <span
            className="mt-2 text-sm font-medium tracking-widest uppercase"
            style={{ color: accentColor }}
          >
            {MODE_LABELS[mode]}
          </span>

          {/* Pomodoro dots */}
          <div className="mt-4 flex gap-2">
            {Array.from({ length: longBreakInterval }).map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-500"
                style={{
                  width: 8,
                  height: 8,
                  backgroundColor:
                    i < completedInCycle ? accentColor : "rgba(107, 108, 138, 0.3)",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
