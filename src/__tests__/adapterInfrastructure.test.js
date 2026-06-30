import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClockAdapter } from "../adapters/ClockAdapter.js";
import { DomMeasurementAdapter } from "../adapters/DomMeasurementAdapter.js";
import { MatchMediaAdapter } from "../adapters/MatchMediaAdapter.js";
import { StorageAdapter } from "../adapters/StorageAdapter.js";
import { MotionDirector } from "../motion/MotionDirector.js";

describe("ClockAdapter", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("waits with explicit duration and respects abort before completion", async () => {
		const clock = new ClockAdapter();
		const aborted = new AbortController();
		aborted.abort();

		await expect(
			clock.wait(120, { signal: aborted.signal }),
		).rejects.toMatchObject({
			name: "AbortError",
		});

		const signal = new AbortController();
		const ready = clock.wait(200, { signal: signal.signal });
		vi.advanceTimersByTime(80);
		signal.abort();
		await expect(ready).rejects.toMatchObject({ name: "AbortError" });
	});

	it("uses requestAnimationFrame when available for the next frame", async () => {
		const raf = vi.fn((cb) => {
			cb();
			return 7;
		});
		const clock = new ClockAdapter();

		globalThis.requestAnimationFrame = raf;
		await clock.nextFrame();

		expect(raf).toHaveBeenCalledTimes(1);
		delete globalThis.requestAnimationFrame;
	});

	it("falls back to setTimeout for next frame when RAF is unavailable", async () => {
		const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
		const clock = new ClockAdapter();

		delete globalThis.requestAnimationFrame;
		const result = clock.nextFrame();
		vi.advanceTimersByTime(16);

		await result;
		expect(setTimeoutSpy).toHaveBeenCalled();
		setTimeoutSpy.mockRestore();
	});

	it("uses Date.now when performance is unavailable", () => {
		const clock = new ClockAdapter();
		const originalPerformance = globalThis.performance;

		globalThis.performance = undefined;
		const dateNow = vi.spyOn(Date, "now").mockReturnValue(777);

		expect(clock.now()).toBe(777);

		dateNow.mockRestore();
		globalThis.performance = originalPerformance;
	});
});

describe("MatchMediaAdapter", () => {
	const createFakeMql = (matches = false) => {
		const handlers = [];
		const mql = {
			matches,
			addEventListener: vi.fn((event, handler) => {
				if (event === "change") handlers.push(handler);
			}),
			removeEventListener: vi.fn((event, handler) => {
				if (event !== "change") return;
				const idx = handlers.indexOf(handler);
				if (idx >= 0) handlers.splice(idx, 1);
			}),
			trigger: () => {
				for (const handler of handlers) {
					handler();
				}
			},
		};
		return mql;
	};

	it("no-op init when matchMedia is unavailable", async () => {
		const adapter = new MatchMediaAdapter({ matchMedia: undefined });
		await adapter.init();

		expect(adapter.getMode()).toBe("desktop");
		expect(adapter.isReducedMotion()).toBe(false);
		expect(adapter.subscribe).toBeTypeOf("function");
	});

	it("publishes mode and reduced-motion updates on listener", async () => {
		const queries = new Map();
		const matchMedia = vi.fn((query) => {
			const mql = createFakeMql(false);
			queries.set(query, mql);
			return mql;
		});

		const adapter = new MatchMediaAdapter({ matchMedia });
		await adapter.init();

		const listener = vi.fn();
		const unsubscribe = adapter.subscribe(listener);
		const previous = listener.mock.calls.length;

		const mobileMql = queries.get("(max-width: 767px)");
		const reducedMql = queries.get("(prefers-reduced-motion: reduce)");
		mobileMql.matches = true;
		mobileMql.trigger();

		expect(listener).toHaveBeenCalledWith({
			mode: "mobile",
			reducedMotion: false,
		});
		expect(adapter.getMode()).toBe("mobile");

		reducedMql.matches = true;
		reducedMql.trigger();
		expect(listener).toHaveBeenCalledWith({
			mode: "mobile",
			reducedMotion: true,
		});
		expect(mobileMql.addEventListener).toHaveBeenCalledTimes(1);
		expect(listener).toHaveBeenCalledTimes(previous + 2);
		expect(adapter.isReducedMotion()).toBe(true);

		unsubscribe();
		mobileMql.trigger();
		expect(listener).toHaveBeenCalledTimes(previous + 2);
	});

	it("tears down listeners and cache on destroy", async () => {
		const queries = new Map();
		const matchMedia = vi.fn((query) => {
			const mql = createFakeMql();
			queries.set(query, mql);
			return mql;
		});

		const adapter = new MatchMediaAdapter({ matchMedia });
		await adapter.init();
		adapter.destroy();

		for (const mql of queries.values()) {
			expect(mql.removeEventListener).toHaveBeenCalledWith(
				"change",
				expect.any(Function),
			);
		}
	});
});

describe("StorageAdapter", () => {
	it("detects storage availability and persists filtered progress snapshot", async () => {
		const storage = {
			setItem: vi.fn(),
			getItem: vi.fn(() =>
				JSON.stringify({
					currentMissionId: "mission-1",
					progress: { x: 1 },
					unitHistory: ["u1"],
				}),
			),
			removeItem: vi.fn(),
		};
		const adapter = new StorageAdapter({ storage, key: "unit-progress" });

		await adapter.init();
		expect(adapter.available).toBe(true);

		expect(adapter.load()).toEqual({
			currentMissionId: "mission-1",
			progress: { x: 1 },
			unitHistory: ["u1"],
		});
		adapter.save({
			currentMissionId: "mission-1",
			currentUnitId: "unit-2",
			progress: { x: 1 },
			glossary: { open: true },
			unitHistory: ["u1", "u2"],
			unrelated: "skip",
		});
		expect(storage.setItem).toHaveBeenCalledWith(
			"unit-progress",
			JSON.stringify({
				currentMissionId: "mission-1",
				currentUnitId: "unit-2",
				progress: { x: 1 },
				glossary: { open: true },
				unitHistory: ["u1", "u2"],
			}),
		);
	});

	it("falls back safely when storage parsing/availability fails", async () => {
		const storage = {
			setItem: vi.fn(() => {
				throw new Error("blocked");
			}),
			getItem: vi.fn(() => "{bad json"),
			removeItem: vi.fn(),
		};
		const adapter = new StorageAdapter({ storage });
		await adapter.init();
		expect(adapter.available).toBe(false);
		expect(adapter.load()).toBe(null);
		adapter.save({ currentMissionId: "m", progress: {} });
		adapter.clear();
		expect(storage.removeItem).toHaveBeenCalledWith("split-phase-progress");
	});
});

describe("DomMeasurementAdapter", () => {
	beforeEach(() => {
		globalThis.CSS = { escape: (value) => `${value}` };
	});

	afterEach(() => {
		delete globalThis.CSS;
	});

	it("reads bounding rect and finds elements by data-id", () => {
		const adapter = new DomMeasurementAdapter();
		const rect = {
			x: 1,
			y: 2,
			width: 3,
			height: 4,
			top: 1,
			right: 4,
			bottom: 6,
			left: 1,
		};
		const element = { getBoundingClientRect: vi.fn(() => rect) };
		const target = { id: "node", focus: vi.fn() };
		const root = { querySelector: vi.fn(() => target) };

		expect(adapter.getRect(element)).toEqual({
			x: 1,
			y: 2,
			width: 3,
			height: 4,
			top: 1,
			right: 4,
			bottom: 6,
			left: 1,
		});
		expect(adapter.findByDataId(root, "node")).toBe(target);
		expect(adapter.getRect({})).toBe(null);
	});
});

describe("MotionDirector", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("dispatches handoff:settled after reduced-motion fast timeout", async () => {
		const store = { dispatch: vi.fn() };
		const reducedMotion = vi.fn(() => ({ matches: true }));
		globalThis.matchMedia = vi.fn(() => reducedMotion());

		const motion = new MotionDirector({ store });
		const promise = motion.runHandoff();

		expect(store.dispatch).not.toHaveBeenCalled();
		vi.advanceTimersByTime(80);
		await promise;
		expect(store.dispatch).toHaveBeenCalledWith({ type: "handoff:settled" });
	});

	it("uses longer timeout without reduced-motion", async () => {
		const store = { dispatch: vi.fn() };
		globalThis.matchMedia = vi.fn(() => ({ matches: false }));

		const motion = new MotionDirector({ store });
		const promise = motion.runHandoff();
		vi.advanceTimersByTime(559);
		expect(store.dispatch).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		await promise;
		expect(store.dispatch).toHaveBeenCalledWith({ type: "handoff:settled" });
	});

	it("cancels timers when aborted through init signal", async () => {
		const store = { dispatch: vi.fn() };
		const controller = new AbortController();
		const motion = new MotionDirector({ store });
		const cancelSpy = vi.spyOn(motion, "cancelAll");

		await motion.init(controller.signal);
		controller.abort();

		expect(cancelSpy).toHaveBeenCalled();
		cancelSpy.mockRestore();
	});

	it("settles pending handoff promises with AbortError when cancelled", async () => {
		const store = { dispatch: vi.fn() };
		globalThis.matchMedia = vi.fn(() => ({ matches: false }));
		const motion = new MotionDirector({ store });

		const promise = motion.runHandoff();
		motion.cancelAll();

		await expect(promise).rejects.toMatchObject({
			name: "AbortError",
			message: "Handoff motion cancelled",
		});
		vi.runOnlyPendingTimers();
		expect(store.dispatch).not.toHaveBeenCalled();
	});
});
