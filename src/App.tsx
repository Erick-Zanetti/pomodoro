import { useState } from "react";
import { useSettings } from "./hooks/useSettings";
import { useTimer } from "./hooks/useTimer";
import Timer from "./components/Timer";
import ModeSelector from "./components/ModeSelector";
import Controls from "./components/Controls";
import Settings from "./components/Settings";

export default function App() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const timer = useTimer(settings);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-10 px-4 py-8">
      {/* Settings gear button */}
      <button
        onClick={() => setSettingsOpen(true)}
        className="
          fixed top-6 right-6 z-10
          flex h-11 w-11 items-center justify-center rounded-2xl
          bg-surface/50 text-muted backdrop-blur-sm
          border border-muted/15
          transition-all duration-200
          hover:bg-surface-hover hover:text-cream hover:border-muted/30
          active:scale-95
        "
        aria-label="Settings"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 13a3 3 0 100-6 3 3 0 000 6z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M17.4 12.2a1.3 1.3 0 00.26 1.43l.05.05a1.58 1.58 0 01-1.12 2.7 1.58 1.58 0 01-1.12-.46l-.05-.05a1.3 1.3 0 00-1.43-.26 1.3 1.3 0 00-.79 1.19v.14a1.58 1.58 0 11-3.16 0v-.07A1.3 1.3 0 009.25 15.6a1.3 1.3 0 00-1.43.26l-.05.05a1.58 1.58 0 01-2.24-2.24l.05-.05a1.3 1.3 0 00.26-1.43 1.3 1.3 0 00-1.19-.79h-.14a1.58 1.58 0 110-3.16h.07A1.3 1.3 0 005.85 7.45a1.3 1.3 0 00-.26-1.43l-.05-.05a1.58 1.58 0 012.24-2.24l.05.05a1.3 1.3 0 001.43.26h.06a1.3 1.3 0 00.79-1.19v-.14a1.58 1.58 0 013.16 0v.07a1.3 1.3 0 00.79 1.19 1.3 1.3 0 001.43-.26l.05-.05a1.58 1.58 0 012.24 2.24l-.05.05a1.3 1.3 0 00-.26 1.43v.06a1.3 1.3 0 001.19.79h.14a1.58 1.58 0 110 3.16h-.07a1.3 1.3 0 00-1.19.79z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </button>

      {/* Mode selector */}
      <ModeSelector mode={timer.mode} onSwitch={timer.switchMode} />

      {/* Timer display */}
      <Timer
        mode={timer.mode}
        timeRemaining={timer.timeRemaining}
        totalDuration={timer.totalDuration}
        pomodoroCount={timer.pomodoroCount}
        isAlarmRinging={timer.isAlarmRinging}
        longBreakInterval={settings.longBreakInterval}
      />

      {/* Controls */}
      <Controls
        isRunning={timer.isRunning}
        isAlarmRinging={timer.isAlarmRinging}
        mode={timer.mode}
        onStart={timer.start}
        onPause={timer.pause}
        onReset={timer.reset}
      />

      {/* Settings modal */}
      {settingsOpen && (
        <Settings
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={updateSettings}
          onReset={resetSettings}
        />
      )}
    </div>
  );
}
