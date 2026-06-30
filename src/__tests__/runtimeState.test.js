import { describe, expect, it } from "vitest";
import {
	createInitialRuntimeState,
	createRuntimeReducer,
} from "../core/runtimeState.js";

const createLesson = () => ({
	missions: [
		{
			tokens: [
				{ id: "prepare-1", role: "prepare" },
				{ id: "apply-1", role: "apply" },
			],
		},
		{
			tokens: [{ id: "second-prepare", role: "prepare" }],
		},
	],
});

describe("runtime state reducer", () => {
	it("creates a stable baseline runtime state", () => {
		const state = createInitialRuntimeState();

		expect(state).toMatchObject({
			missionIndex: 0,
			phase: "prepare",
			selectedTokenId: null,
			placements: {},
			layoutMode: "desktop",
			completedRuns: 0,
			hintOpen: false,
			glossaryOpen: false,
			readiness: 50,
			motion: "idle",
			analogyIndex: 0,
		});
		expect(state.feedback).toEqual(expect.any(String));
	});

	it("tracks selection, placement, and phase transitions", () => {
		const reducer = createRuntimeReducer(createLesson());
		let state = createInitialRuntimeState();

		state = reducer(state, {
			type: "card:select",
			tokenId: "prepare-1",
		});
		expect(state.selectedTokenId).toBe("prepare-1");
		expect(state.feedback).toContain("이제 이 일을");

		state = reducer(state, {
			type: "card:move",
			zone: "prepare",
		});
		expect(state.selectedTokenId).toBeNull();
		expect(state.placements).toMatchObject({ "prepare-1": "prepare" });
		expect(state.phase).toBe("prepare");
		expect(state.feedback).toContain("좋아요");
	});

	it("does not move cards when nothing is selected", () => {
		const reducer = createRuntimeReducer(createLesson());
		const state = createInitialRuntimeState();

		const next = reducer(state, {
			type: "card:move",
			zone: "prepare",
		});

		expect(next).toEqual(state);
	});

	it("updates feedback and readiness from runtime readiness checks", () => {
		const reducer = createRuntimeReducer(createLesson());
		const withLayout = reducer(createInitialRuntimeState(), {
			type: "layout:change",
			mode: "mobile",
		});

		expect(withLayout.layoutMode).toBe("mobile");

		let readyState = reducer(withLayout, {
			type: "card:select",
			tokenId: "prepare-1",
		});
		readyState = reducer(readyState, {
			type: "card:move",
			zone: "prepare",
		});

		let bundleReady = reducer(readyState, {
			type: "card:select",
			tokenId: "apply-1",
		});
		bundleReady = reducer(bundleReady, {
			type: "card:move",
			zone: "apply",
		});
		expect(bundleReady.phase).toBe("bundle");
		expect(bundleReady.feedback).toContain("좋아요");
		expect(bundleReady.placements).toEqual({
			"prepare-1": "prepare",
			"apply-1": "apply",
		});
	});

	it("handles handoff and readiness thresholds", () => {
		const reducer = createRuntimeReducer(createLesson());
		const prepared = {
			...createInitialRuntimeState(),
			placements: { "prepare-1": "prepare", "apply-1": "apply" },
		};

		const tooLowReadiness = reducer(prepared, {
			type: "bundle:readiness",
			value: "60",
		});
		const blocked = reducer(tooLowReadiness, { type: "handoff:send" });
		expect(blocked.phase).toBe("prepare");
		expect(blocked.motion).toBe("idle");

		const ready = reducer(tooLowReadiness, {
			type: "bundle:readiness",
			value: 90,
		});
		const sent = reducer(ready, { type: "handoff:send" });
		expect(sent.phase).toBe("apply");
		expect(sent.motion).toBe("handoff");

		const settled = reducer(
			{ ...sent, completedRuns: 1 },
			{ type: "handoff:settled" },
		);
		expect(settled.phase).toBe("result");
		expect(settled.motion).toBe("settled");
		expect(settled.completedRuns).toBe(2);
	});

	it("resets mutable fields on replay while preserving layout mode", () => {
		const reducer = createRuntimeReducer(createLesson());
		const state = {
			...createInitialRuntimeState(),
			layoutMode: "mobile",
			missionIndex: 1,
			completedRuns: 3,
			feedback: "custom",
		};

		const replayed = reducer(state, { type: "unit:replay" });
		expect(replayed).toMatchObject({
			missionIndex: 1,
			layoutMode: "mobile",
			completedRuns: 0,
		});
		expect(replayed.feedback).toMatchInlineSnapshot(
			'"먼저 섞인 할 일을 하나 고르세요."',
		);
	});

	it("renames lesson bundles with max-length normalization", () => {
		const reducer = createRuntimeReducer(createLesson());
		const state = reducer(createInitialRuntimeState(), {
			type: "bundle:rename",
			value: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
		});

		expect(state.bundleName).toHaveLength(24);
		expect(state.bundleName).toBe("ABCDEFGHIJKLMNOPQRSTUVWX");
	});

	it("ignores invalid mission indexes instead of committing unsafe render state", () => {
		const reducer = createRuntimeReducer(createLesson());
		const state = {
			...createInitialRuntimeState(),
			layoutMode: "mobile",
			missionIndex: 1,
			feedback: "stable",
		};

		const malformed = reducer(state, {
			type: "lesson:select",
			index: Number.NaN,
		});
		const outOfRange = reducer(state, { type: "lesson:select", index: 99 });

		expect(malformed).toMatchObject({
			missionIndex: 1,
			layoutMode: "mobile",
		});
		expect(malformed.feedback).toContain("사례를 찾을 수 없어");
		expect(outOfRange.missionIndex).toBe(1);
	});

	it("normalizes corrupted current mission indexes before handling events", () => {
		const reducer = createRuntimeReducer(createLesson());
		const state = {
			...createInitialRuntimeState(),
			missionIndex: Number.NaN,
		};

		const next = reducer(state, { type: "hint:toggle" });

		expect(next.missionIndex).toBe(0);
		expect(next.hintOpen).toBe(true);
	});
});
