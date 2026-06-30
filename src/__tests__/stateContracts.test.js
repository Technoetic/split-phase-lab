import { describe, expect, it } from "vitest";

const plannedModulePath = "../core/stateContracts.js";

const loadContracts = async () => import(plannedModulePath);

const expectJsonRoundTrip = (value) => {
	const serialized = JSON.stringify(value);
	expect(serialized).toBeTypeOf("string");
	expect(JSON.parse(serialized)).toEqual(value);
};

describe("serializable state and semantic event contracts", () => {
	it("creates a tutorial state that contains ids and progress, not DOM or functions", async () => {
		const contracts = await loadContracts();
		const createInitialTutorialState =
			contracts.createInitialTutorialState ?? contracts.createTutorialState;

		expect(createInitialTutorialState).toBeTypeOf("function");

		const state = createInitialTutorialState({
			lessonId: "split-phase-photo-album",
			defaultUnitId: "crowded-workflow",
		});

		expect(state).toMatchObject({
			lessonId: "split-phase-photo-album",
			selectedCardIds: expect.any(Array),
			placements: expect.any(Object),
			progress: expect.any(Object),
			attempts: expect.any(Number),
		});
		expectJsonRoundTrip(state);
		expect(JSON.stringify(state)).not.toMatch(/HTMLElement|Node|function/i);
	});

	it("accepts the planned semantic events with id-only payloads", async () => {
		const contracts = await loadContracts();
		const assertSerializableEvent =
			contracts.assertSerializableEvent ?? contracts.validateSerializableEvent;
		const eventTypes = contracts.SEMANTIC_EVENT_TYPES ?? contracts.EVENT_TYPES;

		expect(assertSerializableEvent).toBeTypeOf("function");
		expect(eventTypes).toEqual(
			expect.arrayContaining([
				"lesson:select",
				"card:select",
				"card:move",
				"check:run",
				"phase:complete",
				"unit:replay",
				"handoff:create",
				"handoff:send",
				"handoff:settled",
				"layout:change",
				"glossary:unlock",
			]),
		);

		const event = {
			type: "card:move",
			payload: {
				cardId: "photoPicks",
				role: "prepare",
				sourceZoneId: "mixed",
				targetZoneId: "prepare",
				checkId: "responsibilitySplit",
			},
		};

		expect(assertSerializableEvent(event)).toBe(true);
		expectJsonRoundTrip(event);
	});

	it("rejects events and state snapshots that carry DOM nodes, functions, or rendered copy blobs", async () => {
		const contracts = await loadContracts();
		const assertSerializableState =
			contracts.assertSerializableState ?? contracts.validateSerializableState;
		const assertSerializableEvent =
			contracts.assertSerializableEvent ?? contracts.validateSerializableEvent;

		// @MX:NOTE State/event boundaries stay data-only so persistence and replay do not depend on the browser.
		expect(() =>
			assertSerializableState({
				lessonId: "split-phase-photo-album",
				selectedCardIds: [],
				placements: {},
				progress: {},
				attempts: 0,
				rootElement: { nodeType: 1, nodeName: "DIV" },
			}),
		).toThrow();

		expect(() =>
			assertSerializableEvent({
				type: "handoff:send",
				payload: {
					cardId: "photoPicks",
					onDone: () => undefined,
				},
			}),
		).toThrow();

		expect(() =>
			assertSerializableEvent({
				type: "check:run",
				payload: {
					checkId: "handoffCompleteness",
					renderedText:
						"학습 화면에 긴 문장을 그대로 싣는 대신 messageKey를 써야 합니다.",
				},
			}),
		).toThrow();
	});
});
