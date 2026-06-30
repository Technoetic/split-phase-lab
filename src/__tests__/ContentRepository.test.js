import { describe, expect, it, vi } from "vitest";
import { ContentRepository } from "../data/ContentRepository.js";

const createContent = () => ({
	lessonManifest: {
		routeKey: "route-home",
		defaultUnitId: "unit-1",
		title: "Split photo workflow",
	},
	lessonUnits: [
		{ id: "unit-1", missionId: "mission-1", label: "기본 과업" },
		{ id: "unit-2", missionId: "mission-2", label: "심화 과업" },
	],
	missions: [
		{
			id: "mission-1",
			routeKey: "m1",
			copy: { title: "준비" },
		},
		{
			id: "mission-2",
			routeKey: "m2",
			copy: { title: "결과" },
		},
	],
	analogies: [{ id: "analogy-1", title: "메모리 재정렬" }],
});

describe("ContentRepository", () => {
	it("initializes with indexes and frozen content", async () => {
		const safetyGuard = { assertSafeContent: vi.fn() };
		const decisionCatalog = {
			listAxes: vi.fn(() => [{ id: "axis-1", label: "관계성" }]),
		};
		const content = createContent();
		const repository = new ContentRepository({
			safetyGuard,
			decisionCatalog,
			contentModules: content,
		});

		await repository.init();

		expect(safetyGuard.assertSafeContent).toHaveBeenCalledTimes(1);
		expect(repository.getManifest()).toEqual(content.lessonManifest);
		expect(repository.getUnits()).toHaveLength(2);
		expect(repository.getMission("mission-1")).toEqual(content.missions[0]);
		expect(repository.getUnit("unit-2")).toEqual(content.lessonUnits[1]);
		expect(repository.getAnalogy("analogy-1")).toEqual(content.analogies[0]);
		expect(repository.getCopySlots("mission-1")).toEqual({ title: "준비" });
		expect(repository.getDesignDecisions()).toEqual([
			{ id: "axis-1", label: "관계성" },
		]);
		expect(Object.isFrozen(repository.getManifest())).toBe(true);
		expect(Object.isFrozen(repository.getUnits())).toBe(true);
		expect(Object.isFrozen(repository.getMissions())).toBe(true);
		expect(Object.isFrozen(repository.getMission("mission-1"))).toBe(true);

		content.lessonManifest.defaultUnitId = "mutated";
		expect(repository.getManifest().defaultUnitId).toBe("unit-1");
	});

	it("rejects reads before initialization", () => {
		const repository = new ContentRepository();

		expect(() => repository.getManifest()).toThrow(
			"ContentRepository.init() must be awaited before reading content.",
		);
	});

	it("supports abort-aware initialization", async () => {
		const repository = new ContentRepository({
			contentModules: createContent(),
		});
		await expect(repository.init({ aborted: true })).rejects.toMatchObject({
			name: "AbortError",
			message: "Content repository initialization aborted",
		});
	});

	it("returns null for missing mission/unit/analogy", async () => {
		const repository = new ContentRepository({
			contentModules: createContent(),
		});
		await repository.init();

		expect(repository.getMission("missing")).toBeNull();
		expect(repository.getUnit("missing")).toBeNull();
		expect(repository.getAnalogy("missing")).toBeNull();
	});

	it("returns empty decision list when decision catalog is absent", async () => {
		const repository = new ContentRepository({
			contentModules: createContent(),
		});
		await repository.init();
		expect(repository.getDesignDecisions()).toEqual([]);
	});
});
