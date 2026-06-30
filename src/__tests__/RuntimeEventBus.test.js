import { describe, expect, it, vi } from "vitest";
import { RuntimeEventBus } from "../core/RuntimeEventBus.js";

describe("RuntimeEventBus", () => {
	it("invokes all handlers for emitted events", async () => {
		const bus = new RuntimeEventBus();
		const first = vi.fn();
		const second = vi.fn();
		bus.on("phase:complete", first);
		bus.on("phase:complete", second);

		await bus.emit("phase:complete", { phase: "prepare" });

		expect(first).toHaveBeenCalledTimes(1);
		expect(second).toHaveBeenCalledTimes(1);
		expect(first).toHaveBeenCalledWith({ phase: "prepare" });
		expect(second).toHaveBeenCalledWith({ phase: "prepare" });
	});

	it("supports unsubscribe to remove only one handler", async () => {
		const bus = new RuntimeEventBus();
		const keep = vi.fn();
		const remove = vi.fn();
		const unsubscribe = bus.on("layout:change", remove);
		bus.on("layout:change", keep);

		unsubscribe();
		await bus.emit("layout:change", { mode: "mobile" });

		expect(remove).not.toHaveBeenCalled();
		expect(keep).toHaveBeenCalledTimes(1);
	});

	it("logs rejected handlers but does not reject emit", async () => {
		const logger = { error: vi.fn() };
		const bus = new RuntimeEventBus({ logger });
		const fail = vi.fn(async () => {
			throw new Error("boom");
		});
		const pass = vi.fn();
		bus.on("safeguard", fail);
		bus.on("safeguard", pass);

		await bus.emit("safeguard");

		expect(pass).toHaveBeenCalled();
		expect(logger.error).toHaveBeenCalledTimes(1);
		expect(logger.error).toHaveBeenCalledWith(
			"[runtime-event]",
			expect.any(Error),
		);
	});

	it("keeps dispatch non-throwing when rejected-handler logging fails", async () => {
		const logger = {
			error: vi.fn(() => {
				throw new Error("logger failed");
			}),
		};
		const bus = new RuntimeEventBus({ logger });
		bus.on("safeguard", async () => {
			throw new Error("boom");
		});

		await expect(bus.emit("safeguard")).resolves.toBeUndefined();
		expect(logger.error).toHaveBeenCalledWith(
			"[runtime-event]",
			expect.any(Error),
		);
	});

	it("supports global clear", async () => {
		const bus = new RuntimeEventBus();
		const handler = vi.fn();
		bus.on("lesson:select", handler);
		bus.clear();

		await bus.emit("lesson:select", { index: 1 });
		expect(handler).not.toHaveBeenCalled();
	});

	it("rejects initialization when aborted", async () => {
		const bus = new RuntimeEventBus();
		await expect(bus.init({ aborted: true })).rejects.toMatchObject({
			name: "AbortError",
			message: "Runtime event bus init aborted",
		});
	});
});
