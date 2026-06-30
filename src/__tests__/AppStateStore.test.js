import { describe, expect, it, vi } from "vitest";
import { AppStateStore } from "../core/AppStateStore.js";

const createBaseState = () => ({
	currentMissionId: "mission-1",
	selectedCardIds: [],
	placements: {},
	tokens: {},
	layoutMode: "desktop",
	feedback: "ready",
});

describe("AppStateStore", () => {
	it("requires initialization before reading or dispatching", () => {
		const store = new AppStateStore();

		expect(() => store.getSnapshot()).toThrow(
			"AppStateStore.init() must be awaited before dispatching events.",
		);
		expect(() => store.dispatch({ type: "card:select" })).toThrow(
			"AppStateStore.init() must be awaited before dispatching events.",
		);
	});

	it("clones injected snapshot and notifies listeners on init", async () => {
		const store = new AppStateStore({
			initialState: createBaseState(),
		});
		const listener = vi.fn();
		await store.init();

		store.subscribe(listener);
		await store.init({ currentMissionId: "mission-2" });
		const snapshot = store.getSnapshot();

		expect(listener).toHaveBeenCalledTimes(1);
		expect(listener.mock.calls[0][0]).toMatchObject({
			currentMissionId: "mission-2",
		});
		expect(listener.mock.calls[0][1]).toEqual({
			type: "store:init",
			payload: {},
		});
		expect(snapshot.currentMissionId).toBe("mission-2");

		snapshot.currentMissionId = "mutated";
		expect(store.getSnapshot().currentMissionId).toBe("mission-2");
	});

	it("updates snapshot and clones outputs for move/select events", async () => {
		const store = new AppStateStore();
		await store.init();

		store.dispatch({ type: "card:select", payload: { tokenId: "token-1" } });
		expect(store.getSnapshot().selectedCardIds).toEqual(["token-1"]);

		store.dispatch({
			type: "card:move",
			payload: { tokenId: "token-1", toZoneId: "prepare" },
		});
		const afterMove = store.getSnapshot();
		expect(afterMove.placements).toEqual({ "token-1": "prepare" });
		expect(afterMove.tokens).toMatchObject({
			"token-1": { currentZone: "prepare", status: "placed" },
		});
		expect(afterMove.linkedHighlights).toEqual(["token-1", "prepare"]);

		const listenerState = store.getSnapshot();
		listenerState.placements.tokenN = "apply";
		expect(store.getSnapshot().placements.tokenN).toBeUndefined();
	});

	it("supports listener unsubscribe and keeps event log bounded", async () => {
		const store = new AppStateStore();
		await store.init();
		const listener = vi.fn();
		const stop = store.subscribe(listener);

		store.dispatch({ type: "card:select", payload: { tokenId: "a" } });
		stop();
		store.dispatch({ type: "card:select", payload: { tokenId: "b" } });
		expect(listener).toHaveBeenCalledTimes(1);

		for (let i = 0; i < 35; i += 1) {
			store.dispatch({ type: `loop:${i}`, payload: { index: i } });
		}

		const snapshot = store.getSnapshot();
		expect(snapshot.eventLog).toHaveLength(30);
		expect(snapshot.eventLog.at(-1).type).toBe("loop:34");
		expect(snapshot.eventLog[0].type).toBe("loop:5");
	});
});
