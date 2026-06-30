import { describe, expect, it } from "vitest";

const plannedModulePath = "../domain/HiddenValidationCatalog.js";

const loadCatalog = async () => {
	const module = await import(plannedModulePath);
	return module.HiddenValidationCatalog ?? module.default;
};

const baseMission = () => ({
	zones: [
		{ id: "prepare-lane", kind: "prepare" },
		{ id: "apply-lane", kind: "apply" },
		{ id: "tray-lane", kind: "tray" },
	],
	tokens: [
		{ id: "condition", acceptableZones: ["prepare-lane"], role: "prepare" },
		{ id: "choice", acceptableZones: ["prepare-lane"], role: "prepare" },
		{ id: "result", acceptableZones: ["apply-lane"], role: "apply" },
	],
	requiredTokenIds: ["condition", "result"],
});

const emptyState = () => ({
	placements: {},
	resultState: "",
});

describe("HiddenValidationCatalog", () => {
	it("initializes categories and lists all known validations", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog();

		await catalog.init();

		const categories = catalog.listCategories();
		const ids = categories.map((category) => category.id);

		expect(ids).toEqual([
			"structure",
			"responsibilitySplit",
			"handoffCompleteness",
			"behaviorPreservation",
		]);
		expect(catalog.getCategory("structure")).toMatchObject({
			id: "structure",
			learnerMessageKey: "feedback.structure",
			scoreDelta: 1,
		});
	});

	it("runs all categories in default order when no filter is supplied", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog({ categories: undefined });
		const mission = baseMission();

		const checks = catalog.runChecks(emptyState(), null, mission);

		expect(checks).toHaveLength(4);
		expect(checks.map((item) => item.categoryId)).toEqual([
			"structure",
			"responsibilitySplit",
			"handoffCompleteness",
			"behaviorPreservation",
		]);
	});

	it("respects explicit category filters and keeps score/affected ids by result", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog();
		const mission = baseMission();
		const state = {
			placements: { condition: "prepare-lane", result: "apply-lane" },
			resultState: "complete",
		};

		const checks = catalog.runChecks(
			state,
			["structure", "responsibilitySplit"],
			mission,
		);
		expect(checks).toHaveLength(2);
		const [structure, responsibility] = checks;

		expect(structure.passed).toBe(true);
		expect(structure.scoreDelta).toBe(1);
		expect(structure.affectedIds).toEqual([]);

		expect(responsibility.passed).toBe(true);
		expect(responsibility.scoreDelta).toBe(2);
		expect(responsibility.affectedIds).toEqual([]);
	});

	it("flags responsibility split false when required tokens are missing or miszoned", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog();
		const mission = baseMission();

		const misplaced = catalog.runChecks(
			{
				placements: {
					condition: "apply-lane",
					result: "apply-lane",
				},
				resultState: "",
			},
			["responsibilitySplit"],
			mission,
		);

		expect(misplaced[0]).toMatchObject({
			categoryId: "responsibilitySplit",
			passed: false,
			scoreDelta: 0,
			affectedIds: ["prepare-slots", "apply-slots"],
		});
	});

	it("checks handoff completeness against required token list", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog();
		const mission = baseMission();

		const incomplete = catalog.runChecks(
			{ placements: { condition: "prepare-lane" }, resultState: "" },
			["handoffCompleteness"],
			mission,
		);
		const complete = catalog.runChecks(
			{
				placements: { condition: "prepare-lane", result: "apply-lane" },
				resultState: "",
			},
			["handoffCompleteness"],
			mission,
		);

		expect(incomplete[0].passed).toBe(false);
		expect(incomplete[0].scoreDelta).toBe(0);
		expect(complete[0].passed).toBe(true);
		expect(complete[0].scoreDelta).toBe(2);
	});

	it("passes behavior preservation when result is complete or invariant exists", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog();
		const invariantMission = {
			...baseMission(),
			resultInvariant: { id: "same-result" },
		};

		const preservedByInvariant = catalog.runChecks(
			emptyState(),
			["behaviorPreservation"],
			invariantMission,
		);
		const preservedByState = catalog.runChecks(
			{ ...emptyState(), resultState: "complete" },
			["behaviorPreservation"],
			baseMission(),
		);

		expect(preservedByInvariant[0].passed).toBe(true);
		expect(preservedByInvariant[0].scoreDelta).toBe(2);
		expect(preservedByState[0].passed).toBe(true);
		expect(preservedByState[0].scoreDelta).toBe(2);
		expect(
			catalog.runChecks(
				emptyState(),
				["behaviorPreservation"],
				baseMission(),
			)[0].passed,
		).toBe(false);
	});

	it("throws on unknown categories regardless of run mode", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog();

		expect(() =>
			catalog.runChecks(
				emptyState(),
				["structure", "ghost-category"],
				baseMission(),
			),
		).toThrowError(/Unknown hidden validation category/);
	});

	it("throws AbortError when init is aborted", async () => {
		const Catalog = await loadCatalog();
		const catalog = new Catalog();
		const controller = new AbortController();
		controller.abort();

		await expect(catalog.init(controller.signal)).rejects.toMatchObject({
			name: "AbortError",
		});
	});
});
