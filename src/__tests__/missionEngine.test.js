import { describe, expect, it, vi } from "vitest";

const plannedModulePath = "../domain/MissionEngine.js";

const loadEngine = async () => {
	const module = await import(plannedModulePath);
	return module.MissionEngine ?? module.default;
};

const createEngine = async ({
	phaseRuleSet,
	registry,
	hiddenValidationCatalog,
} = {}) => {
	const MissionEngine = await loadEngine();

	return new MissionEngine({
		registry,
		phaseRuleSet: phaseRuleSet ?? {
			canAccept: (card, zoneId) => card.role === zoneId,
			getAllowedRoles: (phaseId) =>
				phaseId === "prepare" ? ["prepare"] : ["apply"],
			getNextPhase: (phaseId) =>
				phaseId === "prepare"
					? { id: "apply", name: "결과 적용" }
					: { id: "done", name: "완료" },
		},
		hiddenValidationCatalog: hiddenValidationCatalog ?? {
			runChecks: (state, categories) =>
				categories.map((category) => ({
					passed: Boolean(
						state.placements.photoPicks && state.placements.albumName,
					),
					messageKey: `${category}:checked`,
					affectedIds: ["photoPicks", "albumName"],
					scoreDelta: 1,
				})),
		},
	});
};

const baseState = () => ({
	lessonId: "split-phase-photo-album",
	selectedCardIds: [],
	placements: {},
	progress: { completedPhaseIds: [] },
	attempts: 0,
	cards: [
		{
			id: "photoPicks",
			label: "사진 고르기",
			role: "prepare",
			phase: "mixed",
			appAnalogy: "Google Photos album input",
		},
		{
			id: "albumName",
			label: "앨범 이름",
			role: "prepare",
			phase: "mixed",
			appAnalogy: "Google Photos album input",
		},
		{
			id: "shareResult",
			label: "공유 화면",
			role: "apply",
			phase: "mixed",
			appAnalogy: "Google Photos album result",
		},
	],
	phases: [
		{ id: "prepare", acceptsRoles: ["prepare"], outputLabel: "정리 묶음" },
		{ id: "apply", acceptsRoles: ["apply"], outputLabel: "결과 적용" },
	],
});

describe("MissionEngine move and handoff rules", () => {
	it("passes a move when a prepare card lands in the prepare zone", async () => {
		const engine = await createEngine();
		const result = engine.evaluateMove(baseState(), {
			type: "card:move",
			payload: {
				cardId: "photoPicks",
				role: "prepare",
				sourceZoneId: "mixed",
				targetZoneId: "prepare",
			},
		});

		expect(result).toMatchObject({
			passed: true,
			messageKey: expect.any(String),
			affectedIds: expect.arrayContaining(["photoPicks"]),
		});
	});

	it("blocks a move when a result card is placed into the preparation bundle", async () => {
		const engine = await createEngine();
		const result = engine.evaluateMove(baseState(), {
			type: "card:move",
			payload: {
				cardId: "shareResult",
				role: "apply",
				sourceZoneId: "mixed",
				targetZoneId: "prepare",
			},
		});

		expect(result.passed).toBe(false);
		expect(result.affectedIds).toContain("shareResult");
		expect(result.messageKey).toMatch(/invalid|role|zone|prepare/i);
	});

	it("creates a handoff only after the intermediate bundle has every required field", async () => {
		const engine = await createEngine();
		const readyState = {
			...baseState(),
			placements: {
				photoPicks: "prepare",
				albumName: "prepare",
				shareResult: "apply",
			},
		};

		const handoff = engine.createHandoff(readyState);

		expect(handoff).toMatchObject({
			completeness: 1,
			sourcePhaseId: "prepare",
			targetPhaseId: "apply",
		});
		expect(handoff.fields).toEqual(
			expect.arrayContaining(["photoPicks", "albumName"]),
		);
	});

	it("keeps handoff incomplete when a required preparation field is missing", async () => {
		const engine = await createEngine();
		const handoff = engine.createHandoff({
			...baseState(),
			placements: { photoPicks: "prepare" },
		});

		expect(handoff.completeness).toBeLessThan(1);
		expect(handoff.fields).not.toContain("albumName");
	});

	it("normalizes move intent payload variants to token and zone keys", async () => {
		const engine = await createEngine();
		const result = engine.evaluateMove(baseState(), {
			type: "card:move",
			payload: {
				cardId: "albumName",
				targetZoneId: "prepare",
			},
		});

		expect(result.passed).toBe(true);
		expect(result.affectedIds).toEqual(["albumName", "prepare"]);
	});

	it("normalizes move payload variants inside applyEvent", async () => {
		const engine = await createEngine();
		const state = { ...baseState(), checks: {} };

		const next = engine.applyEvent(state, {
			type: "card:move",
			payload: { cardId: "albumName", targetZoneId: "prepare" },
		});

		expect(next.placements.albumName).toBe("prepare");
		expect(next.checks.albumName).toMatchObject({ passed: true });
	});

	it("applies acceptance and rejection paths from move and handoff events", async () => {
		const MissionEngine = await loadEngine();
		const phaseRuleSet = {
			canAccept: vi.fn((card) => card.role === "prepare"),
			getZone: (zone) => zone,
		};
		const engine = new MissionEngine({
			phaseRuleSet,
			hiddenValidationCatalog: { runChecks: () => [] },
		});
		const state = { ...baseState(), checks: {} };

		const accepted = engine.applyEvent(state, {
			type: "card:move",
			payload: { tokenId: "photoPicks", toZoneId: "prepare" },
		});
		const rejected = engine.applyEvent(state, {
			type: "card:move",
			payload: { tokenId: "shareResult", toZoneId: "prepare" },
		});
		const handoffEvent = engine.applyEvent(state, { type: "handoff:create" });

		expect(accepted.placements.photoPicks).toBe("prepare");
		expect(rejected.placements.shareResult).toBeUndefined();
		expect(phaseRuleSet.canAccept).toHaveBeenCalledTimes(2);
		expect(handoffEvent.handoffPathState).toBe("ready");
	});

	it("returns a cloned no-op state for unregistered events", async () => {
		const engine = await createEngine();
		const state = {
			...baseState(),
			checks: { existing: { passed: true } },
			placements: { photoPicks: "prepare" },
		};

		const next = engine.applyEvent(state, {
			type: "unknown:event",
			payload: { tokenId: "shareResult" },
		});

		expect(next).toEqual(state);
		expect(next).not.toBe(state);
		expect(next.placements).not.toBe(state.placements);
		expect(next.checks).not.toBe(state.checks);
	});

	it("evaluates completion and computes aggregate score", async () => {
		const engine = await createEngine({
			registry: {
				getMission: () => ({
					id: "mission-checked",
					tokens: [
						{ id: "photoPicks", role: "prepare" },
						{ id: "albumName", role: "prepare" },
					],
					validationCategories: ["required", "optional"],
				}),
				getDefaultMission: vi.fn(),
			},
			hiddenValidationCatalog: {
				runChecks: (state, categories) =>
					categories.map((category) => {
						const passed = state.progress.completedPhaseIds.includes(category);
						return {
							passed,
							messageKey: `${category}:checked`,
							affectedIds: [`${category}`],
							scoreDelta: passed ? 1 : 0,
						};
					}),
			},
		});

		const completeState = {
			...baseState(),
			currentMissionId: "mission-checked",
			checks: {},
			progress: { completedPhaseIds: ["required"] },
		};
		const result = engine.evaluateCompletion(completeState);

		expect(result).toMatchObject({
			passed: false,
			scoreDelta: 1,
		});
		expect(result.affectedIds).toEqual(["required", "optional"]);
		expect(result.messageKey).toBe("feedback.unit.incomplete");
		expect(result.results).toHaveLength(2);
	});

	it("creates fallback handoff payload from registry default mission", async () => {
		const missionFallback = {
			id: "default-mission",
			requiredTokenIds: ["photoPicks", "shareResult"],
			tokens: [
				{ id: "photoPicks", role: "prepare" },
				{ id: "shareResult", role: "apply" },
			],
		};
		const engine = await createEngine({
			registry: {
				getDefaultMission: () => missionFallback,
				getMission: vi.fn(),
			},
		});

		const handoff = engine.createHandoff({
			...baseState(),
			placements: { photoPicks: "prepare" },
		});

		expect(handoff.id).toBe("default-mission-handoff");
		expect(handoff.completeness).toBe(0.5);
		expect(handoff.fields).toEqual(["photoPicks"]);
	});
});
