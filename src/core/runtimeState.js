// @MX:NOTE: Runtime reducer preserves visible results while splitting prepare/apply phases.
export const createInitialRuntimeState = () => ({
	missionIndex: 0,
	phase: "prepare",
	selectedTokenId: null,
	placements: {},
	bundleName: "오늘의 묶음",
	readiness: 50,
	hintOpen: false,
	glossaryOpen: false,
	feedback: "먼저 섞인 할 일을 하나 고르세요.",
	motion: "idle",
	layoutMode: "desktop",
	completedRuns: 0,
	analogyIndex: 0,
});

export const createRuntimeReducer = (lesson) => (state, event) => {
	const next = structuredClone(state);
	const missionCount = lesson.missions.length;
	const currentMissionIndex = normalizeMissionIndex(
		next.missionIndex,
		missionCount,
	);
	next.missionIndex = currentMissionIndex ?? 0;
	const mission = lesson.missions[next.missionIndex] ?? { tokens: [] };

	if (event.type === "layout:change") next.layoutMode = event.mode;
	if (event.type === "card:select") {
		next.selectedTokenId = event.tokenId;
		next.feedback = "이제 이 일을 어느 단계에 둘지 고르세요.";
	}
	if (event.type === "card:move" && next.selectedTokenId) {
		const token = mission.tokens.find(
			(item) => item.id === next.selectedTokenId,
		);
		const isCorrect = token?.role === event.zone;
		next.placements[next.selectedTokenId] = event.zone;
		next.feedback = isCorrect
			? "좋아요. 준비할 일과 사용할 일이 더 선명해졌습니다."
			: "아직 어색해요. 이 일이 결과를 만들기 전에 준비되어야 하는지 다시 살펴보세요.";
		next.selectedTokenId = null;
		next.phase = isRuntimeReady(next, mission) ? "bundle" : "prepare";
	}
	if (event.type === "bundle:rename") {
		next.bundleName = event.value.slice(0, 24) || "오늘의 묶음";
		next.feedback = "이름을 붙이면 다음 단계가 무엇을 받는지 더 또렷해집니다.";
	}
	if (event.type === "bundle:readiness") {
		next.readiness = Number(event.value);
		next.feedback =
			next.readiness >= 80
				? "묶음이 충분히 또렷합니다. 이제 보낼 수 있어요."
				: "조금 더 또렷한 묶음으로 맞춰 보세요.";
	}
	if (
		event.type === "handoff:send" &&
		isRuntimeReady(next, mission) &&
		next.readiness >= 80
	) {
		next.phase = "apply";
		next.motion = "handoff";
		next.feedback = "준비된 묶음이 결과 단계로 이동합니다.";
	}
	if (event.type === "handoff:settled") {
		next.phase = "result";
		next.motion = "settled";
		next.completedRuns += 1;
		next.feedback =
			"겉보기 결과는 유지하면서, 안쪽 흐름은 두 단계로 읽기 쉬워졌습니다.";
	}
	if (event.type === "unit:replay") {
		return {
			...createInitialRuntimeState(),
			missionIndex: next.missionIndex,
			layoutMode: next.layoutMode,
		};
	}
	if (event.type === "lesson:select") {
		const missionIndex = normalizeMissionIndex(event.index, missionCount);
		if (missionIndex === null) {
			next.feedback = "사례를 찾을 수 없어 현재 사례를 계속 진행합니다.";
			return next;
		}
		return {
			...createInitialRuntimeState(),
			missionIndex,
			layoutMode: next.layoutMode,
		};
	}
	if (event.type === "hint:toggle") next.hintOpen = !next.hintOpen;
	if (event.type === "glossary:toggle") next.glossaryOpen = !next.glossaryOpen;
	return next;
};

const isRuntimeReady = (state, mission) =>
	mission.tokens.every((token) => state.placements[token.id] === token.role);

function normalizeMissionIndex(value, missionCount) {
	const index = Number(value);
	if (!Number.isInteger(index) || index < 0 || index >= missionCount) {
		return null;
	}
	return index;
}
