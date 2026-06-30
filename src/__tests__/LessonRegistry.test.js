import { describe, expect, it, vi } from "vitest";
import { LessonRegistry } from "../data/LessonRegistry.js";

const manifest = {
	routeKey: "default-route",
	defaultUnitId: "unit-1",
};

const missions = [
	{ id: "mission-1", routeKey: "route-1", title: "준비 단계" },
	{ id: "mission-2", routeKey: "route-2", title: "적용 단계" },
];

const units = [
	{ id: "unit-1", missionId: "mission-1" },
	{ id: "unit-2", missionId: "mission-2" },
];

const createRepository = () => ({
	getManifest: vi.fn(() => manifest),
	getMissions: vi.fn(() => missions),
	getUnits: vi.fn(() => units),
});

describe("LessonRegistry", () => {
	it("requires initialization for all public reads", () => {
		const registry = new LessonRegistry({ repository: createRepository() });
		expect(() => registry.getManifest()).toThrow(
			"LessonRegistry.init() must be awaited before resolving lessons.",
		);
		expect(() => registry.getMission("mission-1")).toThrow(
			"LessonRegistry.init() must be awaited before resolving lessons.",
		);
	});

	it("builds indexes, resolves default route and mission/unit lookups", async () => {
		const repository = createRepository();
		const registry = new LessonRegistry({ repository });
		await registry.init();

		expect(registry.getManifest()).toEqual(manifest);
		expect(repository.getManifest).toHaveBeenCalledTimes(1);
		expect(registry.getMissions()).toEqual(missions);
		expect(registry.getMission("mission-2")).toEqual(missions[1]);
		expect(registry.getUnit("unit-2")).toEqual(units[1]);
		expect(registry.getDefaultMission()).toEqual(missions[0]);
		expect(registry.resolveRoute("route-2")).toEqual({
			routeKey: "route-2",
			missionId: "mission-2",
			unitId: "unit-2",
		});
		expect(registry.resolveRoute("missing-route")).toEqual({
			routeKey: "default-route",
			missionId: "mission-1",
			unitId: "unit-1",
		});
	});

	it("throws on unknown mission and unit ids", async () => {
		const registry = new LessonRegistry({ repository: createRepository() });
		await registry.init();

		expect(() => registry.getMission("unknown")).toThrow(
			"Unknown mission: unknown",
		);
		expect(() => registry.getUnit("unknown")).toThrow(
			"Unknown lesson unit: unknown",
		);
	});

	it("returns a copy of missions list for stable call contract", async () => {
		const registry = new LessonRegistry({ repository: createRepository() });
		await registry.init();

		const first = registry.getMissions();
		const second = registry.getMissions();
		expect(first).not.toBe(second);
		expect(first).toEqual(second);
	});

	it("rejects aborted initialization", async () => {
		const registry = new LessonRegistry({ repository: createRepository() });
		await expect(registry.init({ aborted: true })).rejects.toMatchObject({
			name: "AbortError",
			message: "Lesson registry initialization aborted",
		});
	});
});
