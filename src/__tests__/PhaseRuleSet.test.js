import { describe, expect, it } from "vitest";

const plannedModulePath = "../domain/PhaseRuleSet.js";

const loadRuleSet = async () => {
	const module = await import(plannedModulePath);
	return module.PhaseRuleSet ?? module.default;
};

const createMission = () => ({
	phases: [
		{
			id: "mixed",
			acceptsRoles: ["inspect", "prepare", "apply"],
		},
		{
			id: "prepare",
			acceptsRoles: ["prepare"],
		},
		{
			id: "apply",
			acceptsRoles: ["apply"],
		},
	],
	zones: [
		{ id: "mixed-lane", kind: "tray", label: "흐름" },
		{ id: "prepare-lane", kind: "prepare", label: "준비" },
		{ id: "apply-lane", kind: "apply", label: "적용" },
	],
});

const createRuleSet = async (mission) => {
	const RuleSet = await loadRuleSet();
	return new RuleSet({ mission });
};

describe("PhaseRuleSet", () => {
	it("allows cards through explicit acceptable zone overrides before role checks", async () => {
		const ruleSet = await createRuleSet(createMission());

		const card = {
			id: "result-card",
			role: "apply",
			acceptableZones: ["prepare-lane"],
		};

		expect(ruleSet.canAccept(card, "prepare-lane")).toBe(true);
	});

	it("falls back to role mapping when no explicit zone match exists", async () => {
		const ruleSet = await createRuleSet(createMission());

		const prepareCard = { id: "prepare-card", role: "prepare" };
		const applyCard = { id: "apply-card", role: "apply" };
		const inspectCard = { id: "inspect-card", role: "inspect" };

		expect(ruleSet.canAccept(prepareCard, "prepare-lane")).toBe(true);
		expect(ruleSet.canAccept(applyCard, "apply-lane")).toBe(true);
		expect(ruleSet.canAccept(applyCard, "mixed-lane")).toBe(true);
		expect(ruleSet.canAccept(inspectCard, "apply-lane")).toBe(false);
		expect(ruleSet.canAccept(inspectCard, "mixed-lane")).toBe(true);
	});

	it("rejects unknown or malformed inputs without crashing", async () => {
		const ruleSet = await createRuleSet(createMission());

		expect(ruleSet.canAccept(null, "prepare-lane")).toBe(false);
		expect(ruleSet.canAccept({ id: "c" }, "missing-lane")).toBe(false);
		expect(ruleSet.getAllowedRoles("missing-phase")).toEqual([]);
		expect(ruleSet.getZone("missing-zone")).toBeNull();
	});

	it("returns next phase by position and preserves zone lookup behavior", async () => {
		const ruleSet = await createRuleSet(createMission());

		expect(ruleSet.getNextPhase("mixed")).toMatchObject({
			id: "prepare",
			acceptsRoles: ["prepare"],
		});
		expect(ruleSet.getNextPhase("prepare")).toMatchObject({
			id: "apply",
			acceptsRoles: ["apply"],
		});
		expect(ruleSet.getNextPhase("apply")).toBeNull();
		expect(ruleSet.getZone("prepare-lane")).toMatchObject({
			id: "prepare-lane",
			kind: "prepare",
			label: "준비",
		});
	});

	it("builds a defensive copy when exposing allowed roles", async () => {
		const ruleSet = await createRuleSet(createMission());
		const roles = ruleSet.getAllowedRoles("prepare");

		roles.push("admin");

		expect(ruleSet.getAllowedRoles("prepare")).toEqual(["prepare"]);
	});

	it("throws AbortError when init is aborted", async () => {
		const ruleSet = await createRuleSet(createMission());
		const controller = new AbortController();
		controller.abort();

		await expect(ruleSet.init(controller.signal)).rejects.toMatchObject({
			name: "AbortError",
		});
	});
});
