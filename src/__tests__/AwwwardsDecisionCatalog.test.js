import { describe, expect, it } from "vitest";

const plannedModulePath = "../data/AwwwardsDecisionCatalog.js";

const loadCatalog = async () => {
	const module = await import(plannedModulePath);
	return {
		AwwwardsDecisionCatalog: module.AwwwardsDecisionCatalog ?? module.default,
		defaultAwwwardsDecisions: module.defaultAwwwardsDecisions,
	};
};

describe("AwwwardsDecisionCatalog", () => {
	it("initializes and lists default axes in declared order", async () => {
		const { AwwwardsDecisionCatalog, defaultAwwwardsDecisions } =
			await loadCatalog();
		const catalog = await new AwwwardsDecisionCatalog().init();
		const axes = catalog.listAxes();

		expect(axes).toHaveLength(defaultAwwwardsDecisions.length);
		expect(axes.map((item) => item.axis)).toEqual(
			defaultAwwwardsDecisions.map((item) => item.axis),
		);
	});

	it("returns frozen decision snapshots by axis", async () => {
		const { AwwwardsDecisionCatalog } = await loadCatalog();
		const catalog = await new AwwwardsDecisionCatalog().init();
		const decision = catalog.getDecision("mixed-flow-contrast");

		expect(Object.isFrozen(decision)).toBe(true);
		expect(() => {
			decision.selectedAlternative = "수정 시도";
		}).toThrow();
	});

	it("throws for unknown axes and validates through assertKnownAxis", async () => {
		const { AwwwardsDecisionCatalog } = await loadCatalog();
		const catalog = await new AwwwardsDecisionCatalog().init();

		expect(() => catalog.getDecision("not-an-axis")).toThrow(
			"Unknown Awwwards decision axis: not-an-axis",
		);
		expect(() => catalog.assertKnownAxis("not-an-axis")).toThrow();
		expect(() => catalog.assertKnownAxis("gesture-grammar")).not.toThrow();
	});

	it("rejects aborted initialization signals", async () => {
		const { AwwwardsDecisionCatalog, defaultAwwwardsDecisions } =
			await loadCatalog();
		const controller = new AbortController();
		controller.abort();
		const catalog = new AwwwardsDecisionCatalog(defaultAwwwardsDecisions);

		await expect(catalog.init(controller.signal)).rejects.toThrow(
			"Decision catalog initialization aborted",
		);
	});

	it("keeps catalog data frozen from source mutations after init", async () => {
		const { AwwwardsDecisionCatalog } = await loadCatalog();
		const source = [
			{
				axis: "decision-copy",
				selectedAlternative: "A",
				supportingAlternative: "B",
				rejectedRisk: "x",
				rationale: "baseline",
			},
		];

		const catalog = await new AwwwardsDecisionCatalog(source).init();
		source[0].selectedAlternative = "C";

		const decision = catalog.getDecision("decision-copy");
		expect(decision.selectedAlternative).toBe("A");
		expect(decision).toEqual({
			axis: "decision-copy",
			selectedAlternative: "A",
			supportingAlternative: "B",
			rejectedRisk: "x",
			rationale: "baseline",
		});
	});

	it("allows duplicate axes and keeps the latest entry", async () => {
		const { AwwwardsDecisionCatalog } = await loadCatalog();
		const source = [
			{
				axis: "duplicated-axis",
				selectedAlternative: "first",
				rationale: "first",
			},
			{
				axis: "duplicated-axis",
				selectedAlternative: "second",
				rationale: "second",
			},
		];

		const catalog = await new AwwwardsDecisionCatalog(source).init();
		const decision = catalog.getDecision("duplicated-axis");

		expect(decision.selectedAlternative).toBe("second");
		expect(catalog.listAxes()).toHaveLength(1);
	});
});
