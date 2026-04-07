import { type TimerMode, MODE_LABELS } from "../types";

interface ModeSelectorProps {
  mode: TimerMode;
  onSwitch: (mode: TimerMode) => void;
}

const modes: TimerMode[] = ["focus", "shortBreak", "longBreak"];

export default function ModeSelector({ mode, onSwitch }: ModeSelectorProps) {
  return (
    <div className="flex gap-2 rounded-2xl bg-surface/50 p-1.5 backdrop-blur-sm">
      {modes.map((m) => {
        const isActive = m === mode;
        const isFocus = m === "focus";
        const activeColor = isFocus ? "bg-terracotta" : "bg-sage";

        return (
          <button
            key={m}
            onClick={() => onSwitch(m)}
            className={`
              rounded-xl px-5 py-2.5 text-sm font-medium transition-all duration-300
              ${
                isActive
                  ? `${activeColor} text-cream shadow-lg`
                  : "text-muted hover:text-cream-dim hover:bg-surface-hover"
              }
            `}
          >
            {MODE_LABELS[m]}
          </button>
        );
      })}
    </div>
  );
}
