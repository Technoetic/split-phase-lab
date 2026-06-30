import { describe, expect, it, vi } from "vitest";
import { RuntimeStateStore } from "../core/RuntimeStateStore.js";
import { createInitialRuntimeState } from "../core/runtimeState.js";

describe("RuntimeStateStore", () => {
	it("requires initialization before reading or dispatching", async () => {
		const store = new RuntimeStateStore();

		expect(() => store.getSnapshot()).toThrow(
			"RuntimeStateStore.init() must be awaited.",
		);
		expect(() => store.dispatch({ type: "noop" })).toThrow(
			"RuntimeStateStore.init() must be awaited.",
		);

		await store.init();
		expect(store.getSnapshot()).toMatchObject(createInitialRuntimeState());
	});

	it("initializes by cloning initial and injected snapshot", async () => {
		const initial = createInitialRuntimeState();
		const injected = {
			missionIndex: 4,
			placements: { seed: "value" },
			feedback: "snapshot",
		};
		const store = new RuntimeStateStore({ initialState: initial });
		await store.init(injected);

		const snapshot = store.getSnapshot();
		expect(snapshot).toMatchObject({
			missionIndex: 4,
			placements: { seed: "value" },
			feedback: "snapshot",
		});
		expect(snapshot.completedRuns).toBeTypeOf("number");
		injected.feedback = "mutated";
		expect(store.getSnapshot().feedback).toBe("snapshot");
	});

	it("supports dispatch-driven updates and notifies listeners with fresh snapshots", async () => {
		const reducer = (state, event) =>
			event.type === "inc" ? { ...state, phase: "bundle" } : state;
		const store = new RuntimeStateStore({
			initialState: { ...createInitialRuntimeState(), phase: "prepare" },
			reducer,
		});
		await store.init();

		const listener = vi.fn();
		const unsubscribe = store.subscribe(listener);

		store.dispatch({ type: "inc" });
		const snapshot = store.getSnapshot();

		expect(snapshot.phase).toBe("bundle");
		expect(listener).toHaveBeenCalledTimes(1);
		const [snapshotArg, eventArg] = listener.mock.calls[0];
		expect(snapshotArg).toEqual(snapshot);
		expect(snapshotArg).not.toBe(store.getSnapshot());
		expect(eventArg).toEqual({ type: "inc" });

		unsubscribe();
		store.dispatch({ type: "inc" });
		expect(listener).toHaveBeenCalledTimes(1);
	});

	it("notifies all active listeners", async () => {
		const store = new RuntimeStateStore({
			initialState: createInitialRuntimeState(),
		});
		await store.init();

		const first = vi.fn();
		const second = vi.fn();
		store.subscribe(first);
		store.subscribe(second);

		store.dispatch({ type: "noop" });
		expect(first).toHaveBeenCalledTimes(1);
		expect(second).toHaveBeenCalledTimes(1);

		const [firstPayload] = first.mock.calls[0];
		const [secondPayload] = second.mock.calls[0];
		expect(firstPayload).toEqual(secondPayload);
	});
});
