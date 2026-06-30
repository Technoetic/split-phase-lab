import { describe, expect, it } from "vitest";
import { analogies } from "../data/content/analogies.js";
import { lessonManifest, lessonUnits } from "../data/content/lessonManifest.js";
import { missions } from "../data/content/missions.js";

describe("runtime content data: missions/units/analogies", () => {
	const requiredCopyKeys = [
		"missionTitle",
		"promptLine",
		"feedbackLine",
		"hintTitle",
		"glossaryUnlockLabel",
		"resultCaption",
	];

	const requiredUnitCompletionTypes = new Set([
		"selected-count",
		"zone-filled",
		"handoff-ready",
		"result-complete",
		"all-required-valid",
		"analogy-complete",
	]);

	it("contains a complete and unique mission catalog", () => {
		const missionIds = missions.map((mission) => mission.id);
		const uniqueMissionIds = new Set(missionIds);

		expect(missions).toHaveLength(6);
		expect(uniqueMissionIds.size).toBe(missionIds.length);
		expect(missionIds).toEqual([...uniqueMissionIds]);
	});

	it("ensures each mission has required structure and valid token/zone references", () => {
		for (const mission of missions) {
			const tokenIds = new Set((mission.tokens ?? []).map((token) => token.id));

			expect(mission).toMatchObject({
				id: expect.any(String),
				title: expect.any(String),
				routeKey: expect.any(String),
				axis: expect.any(String),
				analogyId: expect.any(String),
				phases: expect.arrayContaining([
					expect.objectContaining({ id: "mixed" }),
					expect.objectContaining({ id: "prepare" }),
					expect.objectContaining({ id: "apply" }),
				]),
				zones: expect.arrayContaining([expect.any(Object)]),
				tokens: expect.arrayContaining([]),
				copy: expect.objectContaining({
					missionTitle: expect.any(String),
					promptLine: expect.any(String),
					feedbackLine: expect.any(String),
					hintTitle: expect.any(String),
					glossaryUnlockLabel: expect.any(String),
					resultCaption: expect.any(String),
				}),
			});

			expect(mission.copy).toMatchObject(
				Object.fromEntries(
					requiredCopyKeys.map((key) => [key, expect.any(String)]),
				),
			);

			expect(new Set(mission.zones.map((zone) => zone.id)).size).toBe(
				mission.zones.length,
			);
			expect(
				(mission.requiredTokenIds ?? []).every((tokenId) =>
					tokenIds.has(tokenId),
				),
			).toBe(true);
			expect(
				analogies.some((analogy) => analogy.id === mission.analogyId),
			).toBe(true);
		}
	});

	it("aligns lesson manifest default and unit entries with mission IDs", () => {
		const missionIds = new Set(missions.map((mission) => mission.id));

		expect(lessonManifest).toMatchObject({
			id: expect.any(String),
			title: expect.any(String),
			defaultUnitId: expect.any(String),
			unitIds: expect.any(Array),
			replayPolicy: expect.objectContaining({
				scope: "unit",
				preserveProgress: true,
			}),
		});
		expect(lessonManifest.unitIds.length).toBe(lessonUnits.length);
		expect(new Set(lessonManifest.unitIds).size).toBe(
			lessonManifest.unitIds.length,
		);
		expect(lessonManifest.unitIds[0]).toBe("mission-crowded-workflow");

		const unitIds = lessonManifest.unitIds;
		const missionUnitIds = lessonUnits.map((unit) => unit.missionId);

		expect(unitIds.every((id) => id.startsWith("mission-"))).toBe(true);
		expect(new Set(missionUnitIds).size).toBe(missionUnitIds.length);
		expect(lessonUnits[0]).toMatchObject({
			id: expect.stringMatching(/^mission-/),
			missionId: "crowded-workflow",
			completionCondition: expect.objectContaining({
				type: expect.any(String),
			}),
			replayLoop: true,
		});

		for (const unit of lessonUnits) {
			const lessonMissionId = unit.missionId;

			expect(unit).toMatchObject({
				id: expect.stringMatching(/^mission-/),
				missionId: lessonMissionId,
				conceptFocus: expect.any(String),
				primaryAction: expect.any(String),
				completionCondition: expect.objectContaining({
					type: expect.stringMatching(/.+/),
				}),
				replayLoop: true,
			});

			expect(
				requiredUnitCompletionTypes.has(unit.completionCondition.type),
			).toBe(true);
			expect(missionIds.has(lessonMissionId)).toBe(true);
			expect(unitIds.includes(unit.id)).toBe(true);
		}
	});

	it("keeps analogy references resolvable and token-aligned where specified", () => {
		expect(new Set(analogies.map((analogy) => analogy.id)).size).toBe(
			analogies.length,
		);

		for (const analogy of analogies) {
			const linkedMissions = missions.filter(
				(mission) => mission.analogyId === analogy.id,
			);

			expect(linkedMissions.length).toBeGreaterThan(0);
			expect(analogy.tokens).toEqual(expect.any(Array));
			expect(analogy.tokens.length).toBeGreaterThan(0);

			for (const tokenId of analogy.tokens) {
				expect(
					linkedMissions.some((mission) =>
						(mission.tokens ?? []).some((token) => token.id === tokenId),
					),
				).toBe(true);
			}
		}
	});

	it("links mission ids to unit ids with consistent naming", () => {
		const missionIds = missions.map((mission) => mission.id);
		const manifestMissionIds = lessonManifest.unitIds.map((unitId) =>
			unitId.replace(/^mission-/, ""),
		);
		const expected = [...missionIds].sort().toString();
		const actual = [...manifestMissionIds].sort().toString();

		expect(actual).toBe(expected);
	});

	it("ensures every mission's required tokens are actually declared", () => {
		for (const mission of missions) {
			const requiredTokenIds = mission.requiredTokenIds ?? [];
			const tokenIds = new Set((mission.tokens ?? []).map((token) => token.id));

			for (const tokenId of requiredTokenIds) {
				expect(tokenIds.has(tokenId)).toBe(true);
			}
		}
	});

	it("maps analogy ids referenced by missions", () => {
		const referencedAnalogyIds = new Set(
			missions.map((mission) => mission.analogyId),
		);
		const knownAnalogyIds = new Set(analogies.map((analogy) => analogy.id));

		for (const id of referencedAnalogyIds) {
			expect(knownAnalogyIds.has(id)).toBe(true);
		}
	});
});
