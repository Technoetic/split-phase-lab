import { describe, expect, it, vi } from "vitest";
import { SemanticEventBus } from "../core/SemanticEventBus.js";

if (typeof globalThis.Element === "undefined") {
	globalThis.Element = class {};
}

const withElementType = (fn) => {
	const original = globalThis.Element;
	return async () => {
		try {
			return await fn();
		} finally {
			globalThis.Element = original;
		}
	};
};

describe("SemanticEventBus", () => {
	it("emits known events and notifies handlers", async () => {
		const bus = new SemanticEventBus();
		await bus.init();
		const listener = vi.fn();
		bus.on("card:move", listener);

		const event = await bus.emit("card:move", {
			tokenId: "token-1",
			toZoneId: "prepare",
		});

		expect(listener).toHaveBeenCalledTimes(1);
		expect(listener).toHaveBeenCalledWith(
			expect.objectContaining({
				type: "card:move",
				payload: { tokenId: "token-1", toZoneId: "prepare" },
			}),
		);
		expect(Object.isFrozen(event)).toBe(true);
		expect(Object.isFrozen(event.payload)).toBe(true);
		expect(event.createdAt).toBeTypeOf("number");
	});

	it("keeps bounded event history and clears history", async () => {
		const bus = new SemanticEventBus();
		await bus.init();
		for (let i = 0; i < 21; i += 1) {
			await bus.emit("layout:change", { index: i });
		}

		const history = bus.getHistory();
		expect(history).toHaveLength(20);
		expect(history[0].type).toBe("layout:change");
		expect(history[0].payload.index).toBe(1);
		expect(history.at(-1).payload.index).toBe(20);

		bus.clear();
		expect(bus.getHistory()).toHaveLength(0);
	});

	it("throws on unknown event types", async () => {
		const bus = new SemanticEventBus();
		await bus.init();

		await expect(bus.emit("lesson:skip", {})).rejects.toThrow(
			"Unknown semantic event type: lesson:skip",
		);
	});

	it("rejects non-serializable payloads", async () => {
		await withElementType(async () => {
			const bus = new SemanticEventBus();
			await bus.init();
			const action = () => bus.emit("card:move", { action: () => undefined });

			const domAction = () =>
				bus.emit("card:move", { element: new globalThis.Element() });

			await expect(action()).rejects.toThrow(
				'Semantic event payload "action" must be serializable.',
			);
			await expect(domAction()).rejects.toThrow(
				'Semantic event payload "element" must be serializable.',
			);
		})();
	});

	it("rejects function payloads even when Element is unavailable", async () => {
		await withElementType(async () => {
			delete globalThis.Element;
			const bus = new SemanticEventBus();
			await bus.init();

			await expect(
				bus.emit("card:move", { action: () => undefined }),
			).rejects.toThrow(
				'Semantic event payload "action" must be serializable.',
			);
		})();
	});

	it("logs rejected listeners and continues dispatching", async () => {
		const logger = {
			debug: vi.fn(),
			error: vi.fn(),
		};
		const bus = new SemanticEventBus({ logger });
		await bus.init();
		const fail = vi.fn().mockRejectedValue(new Error("boom"));
		const succeed = vi.fn();

		bus.on("glossary:unlock", fail);
		bus.on("glossary:unlock", succeed);
		await bus.emit("glossary:unlock", { termId: "dom" });

		expect(logger.debug).toHaveBeenCalledTimes(1);
		expect(succeed).toHaveBeenCalledTimes(1);
		expect(logger.error).toHaveBeenCalledTimes(1);
		expect(logger.error).toHaveBeenCalledWith(
			"semantic-event-error",
			expect.any(Error),
		);
	});

	it("continues when debug or error logging fails", async () => {
		const logger = {
			debug: vi.fn(() => {
				throw new Error("debug failed");
			}),
			error: vi.fn(() => {
				throw new Error("error failed");
			}),
		};
		const bus = new SemanticEventBus({ logger });
		await bus.init();
		const succeed = vi.fn();
		bus.on("glossary:unlock", async () => {
			throw new Error("listener failed");
		});
		bus.on("glossary:unlock", succeed);

		await expect(
			bus.emit("glossary:unlock", { termId: "dom" }),
		).resolves.toEqual(expect.objectContaining({ type: "glossary:unlock" }));
		expect(succeed).toHaveBeenCalledTimes(1);
		expect(logger.debug).toHaveBeenCalledTimes(1);
		expect(logger.error).toHaveBeenCalledTimes(1);
	});
});
