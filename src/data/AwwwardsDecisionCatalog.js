export class AwwwardsDecisionCatalog {
	#decisions;
	#index = new Map();

	constructor(decisions = defaultAwwwardsDecisions) {
		this.#decisions = decisions;
	}

	async init(signal) {
		this.#throwIfAborted(signal);
		this.#index = new Map(
			this.#decisions.map((decision) => [
				decision.axis,
				Object.freeze({ ...decision }),
			]),
		);
		return this;
	}

	listAxes() {
		return [...this.#index.values()];
	}

	getDecision(axis) {
		this.assertKnownAxis(axis);
		return this.#index.get(axis);
	}

	assertKnownAxis(axis) {
		if (!this.#index.has(axis)) {
			throw new Error(`Unknown Awwwards decision axis: ${axis}`);
		}
	}

	#throwIfAborted(signal) {
		if (signal?.aborted) {
			throw new DOMException(
				"Decision catalog initialization aborted",
				"AbortError",
			);
		}
	}
}

// @MX:NOTE These axes are the Step023/029-selected UX constraints stored as data so implementation workers do not invent new visual rules.
export const defaultAwwwardsDecisions = [
	{
		axis: "mixed-flow-contrast",
		selectedAlternative: "A/B stage view",
		supportingAlternative: "compact split lanes",
		rejectedRisk: "long scrollytelling would hide the active workspace",
		rationale: "초보자가 섞인 흐름과 나뉜 흐름을 동시에 비교할 수 있다.",
	},
	{
		axis: "intermediate-legibility",
		selectedAlternative: "token tray and stable slots",
		supportingAlternative: "payload-like bundle",
		rejectedRisk: "document-heavy panels would feel like code reading",
		rationale: "중간 묶음을 손으로 만든 물건처럼 느끼게 한다.",
	},
	{
		axis: "gesture-grammar",
		selectedAlternative: "click-to-place controls",
		supportingAlternative: "drag as enhancement",
		rejectedRisk: "drag-only interaction blocks keyboard and touch reliability",
		rationale: "모든 핵심 개념은 누르기 기반 조작으로 완료할 수 있다.",
	},
	{
		axis: "handoff-motion",
		selectedAlternative: "linear conveyor motion",
		supportingAlternative: "reduced-motion state jump",
		rejectedRisk: "decorative motion could obscure cause and effect",
		rationale: "앞 단계에서 뒤 단계로 전달된다는 감각을 짧게 보여 준다.",
	},
	{
		axis: "beginner-disclosure",
		selectedAlternative: "mission-first explanation",
		supportingAlternative: "optional glossary after success",
		rejectedRisk: "early jargon would overload beginners",
		rationale: "전문 용어는 조작 성공 뒤 쉬운 설명과 함께 열린다.",
	},
	{
		axis: "responsive-workspace",
		selectedAlternative: "desktop 3-zone and mobile phase stepper",
		supportingAlternative: "sticky progress strip",
		rejectedRisk: "shrunk desktop board would make controls unreadable",
		rationale: "화면 크기가 달라도 같은 세 단계 모델을 유지한다.",
	},
];
