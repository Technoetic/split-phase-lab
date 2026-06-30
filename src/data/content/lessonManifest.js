// @MX:NOTE: Lesson manifest is the ordered contract for beginner tutorial progression.
export const lessonManifest = {
	id: "split-phase-lab",
	title: "Split Phase Lab",
	routeKey: "split-phase",
	defaultUnitId: "mission-crowded-workflow",
	unitIds: [
		"mission-crowded-workflow",
		"mission-sort-before-use",
		"mission-build-handoff",
		"mission-apply-bundle",
		"mission-repair-split",
		"mission-app-replay",
	],
	replayPolicy: {
		scope: "unit",
		preserveProgress: true,
	},
};

export const lessonUnits = [
	{
		id: "mission-crowded-workflow",
		missionId: "crowded-workflow",
		conceptFocus: "한 흐름에 여러 일이 섞이면 읽기 어렵다",
		primaryAction: "inspect",
		completionCondition: {
			type: "selected-count",
			tokenIds: ["request", "condition", "result-badge"],
			minimum: 2,
		},
		replayLoop: true,
	},
	{
		id: "mission-sort-before-use",
		missionId: "sort-before-use",
		conceptFocus: "먼저 쓸 재료를 한곳에 모은다",
		primaryAction: "place-prepare",
		completionCondition: {
			type: "zone-filled",
			zoneId: "prepare-slots",
		},
		replayLoop: true,
	},
	{
		id: "mission-build-handoff",
		missionId: "build-handoff",
		conceptFocus: "중간 묶음은 다음 단계로 넘기는 안정된 꾸러미다",
		primaryAction: "create-bundle",
		completionCondition: {
			type: "handoff-ready",
		},
		replayLoop: true,
	},
	{
		id: "mission-apply-bundle",
		missionId: "apply-bundle",
		conceptFocus: "두 번째 단계는 준비된 꾸러미로 결과를 만든다",
		primaryAction: "send-handoff",
		completionCondition: {
			type: "result-complete",
		},
		replayLoop: true,
	},
	{
		id: "mission-repair-split",
		missionId: "repair-split",
		conceptFocus: "잘못 섞인 조각을 제자리로 되돌린다",
		primaryAction: "repair-placement",
		completionCondition: {
			type: "all-required-valid",
		},
		replayLoop: true,
	},
	{
		id: "mission-app-replay",
		missionId: "app-replay",
		conceptFocus: "익숙한 앱 흐름에서도 같은 나눔을 찾는다",
		primaryAction: "analogy-cycle",
		completionCondition: {
			type: "analogy-complete",
			minimum: 1,
		},
		replayLoop: true,
	},
];
