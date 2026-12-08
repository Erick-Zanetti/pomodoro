import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Timer from "./Timer";

const base = {
  mode: "focus" as const,
  timeRemaining: 1500,
  totalDuration: 1500,
  pomodoroCount: 0,
  isAlarmRinging: false,
  longBreakInterval: 4,
};

function digits(container: HTMLElement) {
  return Array.from(container.querySelectorAll("span.text-7xl")).map((s) => s.textContent);
}

describe("Timer", () => {
  it.each([
    [1500, ["25", "00"]],
    [61, ["01", "01"]],
    [9, ["00", "09"]],
    [0, ["00", "00"]],
    [6000, ["100", "00"]],
  ])("formats %i seconds as mm:ss", (seconds, expected) => {
    const { container } = render(<Timer {...base} timeRemaining={seconds} />);
    expect(digits(container)).toEqual(expected);
  });

  it("labels the current mode", () => {
    render(<Timer {...base} mode="longBreak" />);
    expect(screen.getByText("Long Break")).toBeInTheDocument();
  });

  it("fills one dot per completed pomodoro in the current cycle", () => {
    const { container } = render(<Timer {...base} pomodoroCount={6} />);
    const dots = Array.from(container.querySelectorAll<HTMLElement>(".mt-4 > div"));
    expect(dots).toHaveLength(4);
    const filled = dots.filter((d) => d.style.backgroundColor === "rgb(196, 101, 74)");
    expect(filled).toHaveLength(2);
  });

  it("pulses while the alarm rings", () => {
    const { container } = render(<Timer {...base} isAlarmRinging />);
    expect(container.firstElementChild).toHaveClass("alarm-active");
  });
});
