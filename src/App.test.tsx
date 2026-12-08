import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./utils/alarm", () => ({
  playAlarm: vi.fn(),
  stopAlarm: vi.fn(),
  ensureAudioReady: vi.fn(),
}));

function shownTime(container: HTMLElement) {
  return Array.from(container.querySelectorAll("span.text-7xl"))
    .map((s) => s.textContent)
    .join(":");
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("App", () => {
  it("start, pause, resume and reset from the controls", () => {
    const { container } = render(<App />);
    expect(shownTime(container)).toBe("25:00");

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    advance(3000);
    expect(shownTime(container)).toBe("24:57");

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    advance(5000);
    expect(shownTime(container)).toBe("24:57");

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    advance(2000);
    expect(shownTime(container)).toBe("24:55");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(shownTime(container)).toBe("25:00");
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("switches modes from the selector", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Short Break" }));
    expect(shownTime(container)).toBe("05:00");
  });

  it("opens settings with a fresh draft each time and applies saved durations", () => {
    const { container } = render(<App />);
    expect(screen.queryByRole("heading", { name: "Settings" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getAllByRole("button", { name: "+" })[0]);
    // Close without saving: the draft is discarded.
    fireEvent.click(container.querySelector(".modal-overlay")!);
    expect(screen.queryByRole("heading", { name: "Settings" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const focusInput = screen.getAllByRole("spinbutton")[0] as HTMLInputElement;
    expect(focusInput.value).toBe("25");

    fireEvent.click(screen.getAllByRole("button", { name: "+" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(shownTime(container)).toBe("26:00");
    expect(JSON.parse(localStorage.getItem("pomodoro-settings")!).focusDuration).toBe(26);
  });
});
