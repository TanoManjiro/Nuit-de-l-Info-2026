import { afterEach, describe, expect, it, vi } from "vitest";
import { createLoadingController } from "@/lib/loading-controller";

afterEach(() => vi.useRealTimers());

function setup() {
  vi.useFakeTimers();
  const handle = { done: vi.fn(async () => {}), close: vi.fn() };
  const open = vi.fn(() => handle);
  return { controller: createLoadingController(open), open, handle };
}

describe("foreground loading coordination", () => {
  it("does not open for operations shorter than 350 ms", async () => {
    const { controller, open } = setup();
    const task = controller.begin("Page");
    vi.advanceTimersByTime(349);
    await controller.end(task);
    vi.advanceTimersByTime(1000);
    expect(open).not.toHaveBeenCalled();
  });
  it("opens once at 350 ms and waits for all overlapping tasks", async () => {
    const { controller, open, handle } = setup();
    const a = controller.begin("Page");
    const b = controller.begin("Enregistrement");
    vi.advanceTimersByTime(350);
    expect(open).toHaveBeenCalledTimes(1);
    await controller.end(a);
    expect(handle.done).not.toHaveBeenCalled();
    await controller.end(b);
    expect(handle.done).toHaveBeenCalledTimes(1);
    await controller.end(b);
    expect(handle.done).toHaveBeenCalledTimes(1);
  });
  it("closes immediately on error without success animation", async () => {
    const { controller, handle } = setup();
    const task = controller.begin("Envoi");
    vi.advanceTimersByTime(350);
    await controller.end(task, false);
    expect(handle.close).toHaveBeenCalledTimes(1);
    expect(handle.done).not.toHaveBeenCalled();
  });
  it("cleans up both visible and delayed windows", () => {
    const { controller, open, handle } = setup();
    controller.begin("Page");
    controller.dispose();
    vi.advanceTimersByTime(350);
    expect(open).not.toHaveBeenCalled();
    controller.begin("Page");
    vi.advanceTimersByTime(350);
    controller.dispose();
    expect(handle.close).toHaveBeenCalledTimes(1);
  });
  it("removes a finishing window before a new operation opens", async () => {
    const { controller, open, handle } = setup();
    let resolve: () => void = () => {};
    handle.done.mockImplementation(() => new Promise<void>((done) => { resolve = done; }));
    const task = controller.begin("Page");
    vi.advanceTimersByTime(350);
    const ending = controller.end(task);
    controller.begin("Envoi");
    expect(handle.close).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(350);
    expect(open).toHaveBeenCalledTimes(2);
    resolve();
    await ending;
    controller.dispose();
  });
});