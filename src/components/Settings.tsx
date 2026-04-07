import { useState, useEffect } from "react";
import { type PomodoroSettings } from "../types";

interface SettingsProps {
  isOpen: boolean;
  settings: PomodoroSettings;
  onClose: () => void;
  onSave: (patch: Partial<PomodoroSettings>) => void;
  onReset: () => void;
}

function NumberInput({
  label,
  value,
  onChange,
  min = 1,
  max = 120,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label className="text-sm text-cream-dim">{label}</label>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          className="
            flex h-9 w-9 items-center justify-center rounded-lg
            bg-surface-hover text-cream-dim transition-colors
            hover:bg-muted/40 hover:text-cream
            active:scale-95
          "
        >
          -
        </button>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(e) => {
            const v = parseInt(e.target.value, 10);
            if (!isNaN(v) && v >= min && v <= max) onChange(v);
          }}
          className="
            w-14 rounded-lg bg-bg-light py-2 text-center text-sm
            font-medium text-cream outline-none
            border border-muted/20 focus:border-terracotta/50
            transition-colors
          "
        />
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          className="
            flex h-9 w-9 items-center justify-center rounded-lg
            bg-surface-hover text-cream-dim transition-colors
            hover:bg-muted/40 hover:text-cream
            active:scale-95
          "
        >
          +
        </button>
      </div>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label className="text-sm text-cream-dim">{label}</label>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`toggle-track relative h-7 w-12 rounded-full ${
          checked ? "bg-terracotta" : "bg-muted/30"
        }`}
      >
        <div
          className={`toggle-thumb absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-cream shadow ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export default function Settings({
  isOpen,
  settings,
  onClose,
  onSave,
  onReset,
}: SettingsProps) {
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    if (isOpen) setDraft(settings);
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const patch = (p: Partial<PomodoroSettings>) =>
    setDraft((d) => ({ ...d, ...p }));

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-overlay backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-content w-full max-w-md mx-4 rounded-3xl bg-bg-light border border-muted/15 p-8 shadow-2xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <h2
            className="text-2xl font-bold text-cream"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Configurações
          </h2>
          <button
            onClick={onClose}
            className="
              flex h-9 w-9 items-center justify-center rounded-xl
              text-muted transition-colors hover:bg-surface-hover hover:text-cream
            "
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M4 4L14 14M14 4L4 14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Time settings */}
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Tempo (minutos)
          </p>

          <NumberInput
            label="Pomodoro"
            value={draft.focusDuration}
            onChange={(v) => patch({ focusDuration: v })}
          />
          <NumberInput
            label="Pausa Curta"
            value={draft.shortBreakDuration}
            onChange={(v) => patch({ shortBreakDuration: v })}
          />
          <NumberInput
            label="Pausa Longa"
            value={draft.longBreakDuration}
            onChange={(v) => patch({ longBreakDuration: v })}
          />

          <div className="my-6 h-px bg-muted/15" />

          <Toggle
            label="Iniciar pausas automaticamente?"
            checked={draft.autoStartBreaks}
            onChange={(v) => patch({ autoStartBreaks: v })}
          />
          <Toggle
            label="Iniciar pomodoro automaticamente?"
            checked={draft.autoStartPomodoros}
            onChange={(v) => patch({ autoStartPomodoros: v })}
          />

          <div className="my-6 h-px bg-muted/15" />

          <NumberInput
            label="Intervalo para pausa longa"
            value={draft.longBreakInterval}
            onChange={(v) => patch({ longBreakInterval: v })}
            min={2}
            max={10}
          />
        </div>

        {/* Actions */}
        <div className="mt-8 flex gap-3">
          <button
            onClick={handleSave}
            className="
              flex-1 rounded-2xl bg-terracotta py-3.5
              text-sm font-semibold text-cream
              transition-all duration-200
              hover:bg-terracotta-glow hover:shadow-lg
              active:scale-[0.98]
            "
          >
            Salvar
          </button>
          <button
            onClick={() => {
              onReset();
              onClose();
            }}
            className="
              rounded-2xl border border-muted/25 px-5 py-3.5
              text-sm font-medium text-muted
              transition-colors hover:text-cream-dim hover:border-cream-dim/30
            "
          >
            Padrão
          </button>
        </div>
      </div>
    </div>
  );
}
