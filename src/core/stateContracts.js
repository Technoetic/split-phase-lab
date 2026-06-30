// @MX:NOTE State contracts are data-only so replay, persistence, and tests never depend on DOM objects.

export const SEMANTIC_EVENT_TYPES = Object.freeze([
	"lesson:select",
	"card:select",
	"card:move",
	"check:run",
	"phase:complete",
	"unit:replay",
	"handoff:create",
	"handoff:send",
	"handoff:settled",
	"layout:change",
	"glossary:unlock",
]);

export const EVENT_TYPES = SEMANTIC_EVENT_TYPES;

const ALLOWED_EVENT_PAYLOAD_KEYS = new Set([
	"lessonId",
	"missionId",
	"unitId",
	"cardId",
	"tokenId",
	"role",
	"phaseId",
	"sourcePhaseId",
	"targetPhaseId",
	"sourceZoneId",
	"targetZoneId",
	"fromZoneId",
	"toZoneId",
	"zoneId",
	"checkId",
	"layoutMode",
	"termId",
	"analogyId",
	"index",
	"value",
]);

export function createInitialTutorialState({
	lessonId = "split-phase-lab",
	defaultUnitId = "crowded-workflow",
} = {}) {
	return {
		lessonId,
		currentUnitId: defaultUnitId,
		selectedCardIds: [],
		placements: {},
		progress: {
			completedPhaseIds: [],
			completedMissionIds: [],
			confidenceScore: 0,
		},
		attempts: 0,
		hints: {
			openedHintIds: [],
			glossaryUnlocks: [],
		},
		checks: {},
		handoff: null,
	};
}

export const createTutorialState = createInitialTutorialState;

export function assertSerializableState(state) {
	assertPlainSerializable(state, "state");
	return true;
}

export const validateSerializableState = assertSerializableState;

export function assertSerializableEvent(event) {
	if (!event || typeof event !== "object") {
		throw new Error("Semantic event must be an object.");
	}
	if (!SEMANTIC_EVENT_TYPES.includes(event.type)) {
		throw new Error(`Unknown semantic event type: ${event.type}`);
	}
	const payload = event.payload ?? {};
	for (const key of Object.keys(payload)) {
		if (!ALLOWED_EVENT_PAYLOAD_KEYS.has(key)) {
			throw new Error(`Semantic event payload key is not allowed: ${key}`);
		}
	}
	assertPlainSerializable(payload, "event payload");
	return true;
}

export const validateSerializableEvent = assertSerializableEvent;

function assertPlainSerializable(value, label, seen = new Set()) {
	if (typeof value === "function") {
		throw new Error(`${label} must not include functions.`);
	}
	if (value && typeof value === "object") {
		if (seen.has(value)) {
			throw new Error(`${label} must not include circular references.`);
		}
		seen.add(value);
		if (looksLikeDomNode(value)) {
			throw new Error(`${label} must not include DOM nodes.`);
		}
		for (const [key, child] of Object.entries(value)) {
			if (key === "renderedText" || key === "html" || key === "rootElement") {
				throw new Error(`${label} must not include rendered UI blobs.`);
			}
			assertPlainSerializable(child, `${label}.${key}`, seen);
		}
		seen.delete(value);
	}
	JSON.stringify(value);
}

function looksLikeDomNode(value) {
	return (
		typeof value.nodeType === "number" ||
		typeof value.nodeName === "string" ||
		typeof value.getBoundingClientRect === "function"
	);
}
