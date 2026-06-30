import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RenderScheduler } from "../core/RenderScheduler.js";

describe("RenderScheduler", () => {
	let rafCallbacks = [];
	let rafId = 0;

	const createStore = (snapshot = { phase: "prepare" }) => {
		const state = { snapshot };
		return {
			state,
			store: {
				getSnapshot: vi.fn(() => state.snapshot),
				subscribe: vi.fn((listener) => {
					state.listener = listener;
					return () => {
						state.unsubscribed = true;
					};
				}),
			},
		};
	};

	beforeEach(() => {
		rafCallbacks = [];
		rafId = 0;
		globalThis.requestAnimationFrame = vi.fn((cb) => {
			rafCallbacks.push(cb);
			return ++rafId;
		});
		globalThis.cancelAnimationFrame = vi.fn();
	});

	afterEach(() => {
		delete globalThis.requestAnimationFrame;
		delete globalThis.cancelAnimationFrame;
	});

	it("coalesces render requests and flushes once with latest reason", () => {
		const { store } = createStore({ missionIndex: 0 });
		const renderer = { render: vi.fn() };
		const scheduler = new RenderScheduler({ store, renderer });
		scheduler.init();

		store.subscribe.mock.calls[0][0](
			{ missionIndex: 0 },
			{ type: "card:select" },
		);
		store.subscribe.mock.calls[0][0](
			{ missionIndex: 0 },
			{ type: "card:move" },
		);

		expect(globalThis.requestAnimationFrame).toHaveBeenCalledTimes(1);
		expect(renderer.render).not.toHaveBeenCalled();

		const callback = rafCallbacks.shift();
		callback();

		expect(renderer.render).toHaveBeenCalledTimes(1);
		expect(renderer.render).toHaveBeenCalledWith(
			{ missionIndex: 0 },
			"card:move",
		);
	});

	it("flushNow renders immediately and cancels pending frame", () => {
		const { store, state } = createStore({ missionIndex: 0 });
		const renderer = { render: vi.fn() };
		const scheduler = new RenderScheduler({ store, renderer });
		scheduler.init();

		state.listener({}, { type: "layout:change" });
		expect(globalThis.requestAnimationFrame).toHaveBeenCalledTimes(1);
		expect(globalThis.cancelAnimationFrame).not.toHaveBeenCalled();

		scheduler.flushNow("manual");

		expect(globalThis.cancelAnimationFrame).toHaveBeenCalledWith(1);
		expect(renderer.render).toHaveBeenCalledWith({ missionIndex: 0 }, "manual");
	});

	it("stops updates after destroy", () => {
		const { store, state } = createStore({ missionIndex: 1 });
		const renderer = { render: vi.fn() };
		const scheduler = new RenderScheduler({ store, renderer });
		scheduler.init();

		state.listener({}, { type: "phase:complete" });
		scheduler.destroy();

		expect(state.listener).toBeTypeOf("function");
		expect(state.unsubscribed).toBe(true);
		expect(globalThis.cancelAnimationFrame).toHaveBeenCalled();
		expect(globalThis.requestAnimationFrame).toHaveBeenCalledTimes(1);
	});
});
