import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Minimal Web Audio stand-in that records what the alarm schedules. */
class FakeParam {
  setValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: AudioContextState = "suspended";
  currentTime = 0;
  destination = {};
  oscillators: { start: ReturnType<typeof vi.fn> }[] = [];
  resume = vi.fn(() => {
    this.state = "running";
    return Promise.resolve();
  });

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  createGain() {
    return { gain: new FakeParam(), connect: vi.fn() };
  }

  createOscillator() {
    const osc = {
      type: "",
      frequency: new FakeParam(),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    this.oscillators.push(osc);
    return osc;
  }
}

async function loadAlarm() {
  vi.resetModules();
  return import("./alarm");
}

beforeEach(() => {
  FakeAudioContext.instances = [];
  vi.useFakeTimers();
  vi.stubGlobal("AudioContext", FakeAudioContext);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("alarm", () => {
  it("ensureAudioReady creates one shared context and resumes it", async () => {
    const { ensureAudioReady } = await loadAlarm();
    ensureAudioReady();
    ensureAudioReady();
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(FakeAudioContext.instances[0].resume).toHaveBeenCalledTimes(1);
  });

  it("plays nine bells of five harmonics each", async () => {
    const { playAlarm } = await loadAlarm();
    playAlarm();
    expect(FakeAudioContext.instances[0].oscillators).toHaveLength(45);
  });

  it("ignores overlapping calls until the sequence ends", async () => {
    const { playAlarm } = await loadAlarm();
    playAlarm();
    playAlarm();
    const ctx = FakeAudioContext.instances[0];
    expect(ctx.oscillators).toHaveLength(45);

    vi.advanceTimersByTime(4500);
    playAlarm();
    expect(ctx.oscillators).toHaveLength(90);
  });

  it("stopAlarm lets the alarm play again immediately", async () => {
    const { playAlarm, stopAlarm } = await loadAlarm();
    playAlarm();
    stopAlarm();
    playAlarm();
    expect(FakeAudioContext.instances[0].oscillators).toHaveLength(90);
    expect(vi.getTimerCount()).toBe(1);
  });
});
