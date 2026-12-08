import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../types";
import Settings from "./Settings";

function setup() {
  const props = {
    settings: DEFAULT_SETTINGS,
    onClose: vi.fn(),
    onSave: vi.fn(),
    onReset: vi.fn(),
  };
  render(<Settings {...props} />);
  const inputs = screen.getAllByRole("spinbutton") as HTMLInputElement[];
  return { props, inputs, user: userEvent.setup() };
}

describe("Settings", () => {
  it("shows the saved settings as the initial draft", () => {
    const { inputs } = setup();
    expect(inputs.map((i) => i.value)).toEqual(["25", "5", "15", "4"]);
  });

  it("saves the edited draft and closes", async () => {
    const { props, inputs, user } = setup();
    await user.click(screen.getAllByRole("button", { name: "+" })[0]);
    await user.click(screen.getAllByRole("button", { name: "-" })[1]);
    await user.click(screen.getAllByRole("switch")[0]);
    expect(inputs[0].value).toBe("26");

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(props.onSave).toHaveBeenCalledWith({
      ...DEFAULT_SETTINGS,
      focusDuration: 26,
      shortBreakDuration: 4,
      autoStartBreaks: true,
    });
    expect(props.onClose).toHaveBeenCalled();
  });

  it("clamps the stepper buttons to the allowed range", async () => {
    const { inputs, user } = setup();
    // Long break interval: min 2, max 10, starts at 4.
    const minus = screen.getAllByRole("button", { name: "-" })[3];
    for (let n = 0; n < 5; n++) await user.click(minus);
    expect(inputs[3].value).toBe("2");
  });

  it("ignores typed values outside the range or not numbers", () => {
    const { inputs } = setup();
    fireEvent.change(inputs[0], { target: { value: "0" } });
    expect(inputs[0].value).toBe("25");
    fireEvent.change(inputs[0], { target: { value: "121" } });
    expect(inputs[0].value).toBe("25");
    fireEvent.change(inputs[0], { target: { value: "45" } });
    expect(inputs[0].value).toBe("45");
  });

  it("Default resets the settings and closes", async () => {
    const { props, user } = setup();
    await user.click(screen.getByRole("button", { name: "Default" }));
    expect(props.onReset).toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalled();
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it("closes without saving on backdrop click", async () => {
    const { props, user } = setup();
    await user.click(screen.getByRole("heading", { name: "Settings" }));
    expect(props.onClose).not.toHaveBeenCalled();
    await user.click(document.querySelector(".modal-overlay")!);
    expect(props.onClose).toHaveBeenCalled();
    expect(props.onSave).not.toHaveBeenCalled();
  });
});
