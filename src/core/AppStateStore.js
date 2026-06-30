// @MX:NOTE: Legacy app state store keeps semantic event reducers isolated from UI rendering.
export class AppStateStore {
	#reducer;
	#initialState;
	#state;
	#listeners = new Set();
	#initialized = false;

	constructor({
		reducer = defaultReducer,
		initialState = createInitialState(),
	} = {}) {
		this.#reducer = reducer;
		this.#initialState = initialState;
		this.#state = null;
	}

	async init(snapshot = null) {
		this.#state = clone(snapshot ?? this.#initialState);
		this.#initialized = true;
		this.#notify({ type: "store:init", payload: {} });
		return this;
	}

	dispatch(event) {
		this.#assertReady();
		const nextState = this.#reducer(this.#state, event);
		this.#state = clone(nextState);
		this.#notify(event);
	}

	subscribe(listener) {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}

	getSnapshot() {
		this.#assertReady();
		return clone(this.#state);
	}

	#notify(event) {
		const snapshot = clone(this.#state);
		for (const listener of this.#listeners) {
			listener(snapshot, event);
		}
	}

	#assertReady() {
		if (!this.#initialized) {
			throw new Error(
				"AppStateStore.init() must be awaited before dispatching events.",
			);
		}
	}
}

function createInitialState(overrides = {}) {
	return {
		currentMissionId: null,
		currentUnitId: null,
		currentStepId: "inspect",
		layoutMode: "desktop",
		tokens: {},
		zones: {},
		placements: {},
		selectedCardIds: [],
		intermediatePayload: null,
		resultState: "idle",
		progress: {
			completedMissionIds: [],
			unlockedMissionIds: [],
			confidenceScore: 0,
		},
		hints: {
			openedHintIds: [],
			glossaryUnlocks: [],
		},
		motion: {
			intent: null,
			reducedMotion: false,
		},
		activeLane: "mixed",
		sourceTargetRelation: null,
		handoffPathState: "idle",
		linkedHighlightIntensity: "none",
		disclosureLevel: "action-only",
		responsivePhaseVisibility: {
			visibleLaneIds: ["mixed", "prepare", "apply"],
			activePhaseId: "mixed",
		},
		unitHistory: {},
		linkedHighlights: [],
		checks: {},
		handoff: null,
		lessonRoute: null,
		validationCategories: [],
		designAxisDecisions: [],
		eventLog: [],
		...overrides,
	};
}

function defaultReducer(state, event) {
	const next = clone(state);
	next.eventLog = [
		...(next.eventLog ?? []).slice(-29),
		{ type: event.type, payload: event.payload ?? {} },
	];

	switch (event.type) {
		case "lesson:select":
			next.currentMissionId = event.payload.missionId ?? next.currentMissionId;
			next.currentUnitId = event.payload.unitId ?? next.currentUnitId;
			next.resultState = "idle";
			next.handoffPathState = "idle";
			break;
		case "card:select":
			next.selectedCardIds = [event.payload.tokenId].filter(Boolean);
			break;
		case "card:move":
			if (event.payload.tokenId && event.payload.toZoneId) {
				next.placements[event.payload.tokenId] = event.payload.toZoneId;
				next.tokens[event.payload.tokenId] = {
					...(next.tokens[event.payload.tokenId] ?? {}),
					currentZone: event.payload.toZoneId,
					status: "placed",
				};
				next.linkedHighlights = [event.payload.tokenId, event.payload.toZoneId];
			}
			break;
		case "handoff:create":
			next.handoff = event.payload.handoff ?? null;
			next.intermediatePayload =
				event.payload.handoff ?? next.intermediatePayload;
			next.handoffPathState = "ready";
			break;
		case "handoff:send":
			next.handoffPathState = "traveling";
			next.motion.intent = "handoff";
			break;
		case "handoff:settled":
			next.handoffPathState = next.motion.reducedMotion
				? "reduced-motion-settled"
				: "settled";
			next.resultState = "complete";
			next.motion.intent = null;
			break;
		case "layout:change":
			next.layoutMode = event.payload.layoutMode ?? next.layoutMode;
			next.responsivePhaseVisibility =
				event.payload.responsivePhaseVisibility ??
				next.responsivePhaseVisibility;
			break;
		case "glossary:unlock":
			next.hints.glossaryUnlocks = unique(
				[...next.hints.glossaryUnlocks, event.payload.termId].filter(Boolean),
			);
			break;
		case "unit:replay":
			next.resultState = "idle";
			next.handoffPathState = "idle";
			next.selectedCardIds = [];
			next.unitHistory[event.payload.unitId] = {
				...(next.unitHistory[event.payload.unitId] ?? {}),
				replayCount:
					(next.unitHistory[event.payload.unitId]?.replayCount ?? 0) + 1,
			};
			break;
		default:
			break;
	}

	return next;
}

function clone(value) {
	return JSON.parse(JSON.stringify(value));
}

function unique(values) {
	return [...new Set(values)];
}
