import { describe, expect, it } from "vitest";

const plannedModulePath = "../data/ContentSafetyGuard.js";

const loadGuard = async () => {
	const module = await import(plannedModulePath);
	return module.ContentSafetyGuard ?? module.default;
};

const buildSafeSplitPhaseContent = () => ({
	missions: [
		{
			id: "photo-album-split",
			copySlots: {
				missionTitle: "사진 앨범 만들기 흐름 나누기",
				promptLine:
					"Split Phase는 섞인 일을 먼저 정리하는 단계와 결과에 쓰는 단계로 나누는 방법입니다.",
				feedbackLine:
					"리팩토링은 보이는 결과를 그대로 두고 안쪽 흐름을 더 다루기 쉽게 바꾸는 일입니다.",
				hintTitle: "먼저 모을 것과 나중에 적용할 것을 나눠 보세요.",
				glossaryUnlockLabel:
					"중간 데이터 구조는 다음 단계가 믿고 쓰는 정리 상자입니다.",
				resultCaption:
					"사진 앱처럼 사진 선택과 앨범 이름을 먼저 모은 뒤 앨범 화면에 적용합니다.",
			},
			analogy: {
				id: "google-photos-album",
				label: "Google Photos에서 앨범을 만들 때처럼 먼저 재료를 모읍니다.",
			},
			tokens: [
				{ id: "photo-picks", label: "사진 고르기", role: "prepare" },
				{ id: "album-name", label: "앨범 이름", role: "prepare" },
				{ id: "share-result", label: "공유 화면", role: "apply" },
			],
		},
	],
});

describe("ContentSafetyGuard learner-facing content contract", () => {
	it("accepts beginner Split Phase copy with an interactive app analogy and no visible code", async () => {
		const Guard = await loadGuard();
		const guard = new Guard();
		const content = buildSafeSplitPhaseContent();

		const report = guard.validateAll(content);

		expect(report.passed).toBe(true);
		expect(report.violations ?? []).toEqual([]);
		expect(JSON.stringify(content)).toContain("Google Photos");
		expect(JSON.stringify(content)).toContain("Split Phase");
	});

	it("rejects snippets, command wording, and implementation terms from learner copy", async () => {
		const Guard = await loadGuard();
		const guard = new Guard();
		const unsafeValues = [
			"```js\nconst order = split(order);\n```",
			"npm run build를 실행하세요.",
			"function applyPhase() { return true; }",
			"diff --git a/src/main.js b/src/main.js",
			"GSAP timeline으로 애니메이션을 구현합니다.",
		];

		for (const value of unsafeValues) {
			expect(() => guard.assertSafeText(value, "promptLine")).toThrow();
		}
	});

	it("limits validation to learner-facing fields so hidden ids can stay machine-readable", async () => {
		const Guard = await loadGuard();
		const guard = new Guard();

		expect(guard.isLearnerField("promptLine")).toBe(true);
		expect(guard.isLearnerField("resultCaption")).toBe(true);
		expect(guard.isLearnerField("internalCheckId")).toBe(false);
		expect(guard.isLearnerField("routeKey")).toBe(false);
	});
});
