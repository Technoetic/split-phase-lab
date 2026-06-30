// @MX:NOTE: Intent interpreter is the stable contract between DOM controls and lesson events.
export class IntentInterpreter {
	#eventTypes;

	constructor({ eventTypes = DEFAULT_INTENT_MAP } = {}) {
		this.#eventTypes = eventTypes;
	}

	async init() {
		return this;
	}

	interpretPointer(input) {
		return this.#buildEvent("pointer", input);
	}

	interpretKeyboard(input) {
		return this.#buildEvent("keyboard", input);
	}

	interpretControl(input) {
		return this.#buildEvent("control", input);
	}

	#buildEvent(source, input = {}) {
		const type = input.type ?? this.#eventTypes[input.intent];
		if (!type) {
			throw new Error(`Unknown learner intent: ${input.intent}`);
		}
		return {
			type,
			payload: {
				source,
				tokenId: input.tokenId,
				fromZoneId: input.fromZoneId,
				toZoneId: input.toZoneId,
				missionId: input.missionId,
				unitId: input.unitId,
				phaseId: input.phaseId,
				analogyId: input.analogyId,
			},
		};
	}
}

const DEFAULT_INTENT_MAP = {
	selectCard: "card:select",
	moveCard: "card:move",
	runCheck: "check:run",
	completePhase: "phase:complete",
	replayUnit: "unit:replay",
	selectLesson: "lesson:select",
	sendHandoff: "handoff:send",
	settleHandoff: "handoff:settled",
	changeLayout: "layout:change",
	selectAnalogy: "analogy:select",
};
