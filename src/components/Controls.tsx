import { type TimerMode } from "../types";

interface ControlsProps {
  isRunning: boolean;
  isAlarmRinging: boolean;
  mode: TimerMode;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}

export default function Controls({
  isRunning,
  isAlarmRinging,
  mode,
  onStart,
  onPause,
  onReset,
}: ControlsProps) {
  const isFocus = mode === "focus";
  const accentBg = isFocus ? "bg-terracotta hover:bg-terracotta-glow" : "bg-sage hover:bg-sage-glow";

  return (
    <div className="flex items-center gap-4">
      {/* Main start/pause button */}
      <button
        onClick={isRunning ? onPause : onStart}
        disabled={isAlarmRinging}
        className={`
          ${accentBg}
          rounded-2xl px-10 py-4 text-lg font-semibold text-cream
          shadow-lg transition-all duration-200
          hover:shadow-xl hover:scale-[1.02]
          active:scale-[0.98]
          disabled:opacity-50 disabled:cursor-not-allowed
        `}
      >
        {isRunning ? "Pausar" : "Iniciar"}
      </button>

      {/* Reset button */}
      <button
        onClick={onReset}
        className="
          rounded-2xl border border-muted/30 px-6 py-4
          text-lg font-medium text-muted
          transition-all duration-200
          hover:border-cream-dim/40 hover:text-cream-dim
          active:scale-[0.97]
        "
      >
        Resetar
      </button>
    </div>
  );
}
