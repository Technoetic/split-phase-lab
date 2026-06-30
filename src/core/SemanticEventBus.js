// @MX:NOTE: Semantic event bus isolates learner intents from downstream runtime handlers.
import { reportDebug, reportError } from "./errorReporting.js";

export class SemanticEventBus {
	#allowedTypes;
	#listeners = new Map();
	#history = [];
	#logger;

	constructor({ allowedTypes = DEFAULT_EVENT_TYPES, logger = null } = {}) {
		this.#allowedTypes = new Set(allowedTypes);
		this.#logger = logger;
	}

	async init() {
		for (const type of this.#allowedTypes) {
			this.#listeners.set(type, new Set());
		}
		return this;
	}

	async emit(type, payload = {}) {
		this.#assertKnown(type);
		this.#assertSerializablePayload(payload);
		const event = Object.freeze({
			type,
			payload: Object.freeze({ ...payload }),
			createdAt: Date.now(),
		});
		this.#history = [...this.#history.slice(-19), event];
		reportDebug(this.#logger, "semantic-event", event);

		const results = await Promise.allSettled(
			[...(this.#listeners.get(type) ?? [])].map((handler) =>
				Promise.resolve().then(() => handler(event)),
			),
		);
		for (const result of results) {
			if (result.status === "rejected") {
				reportError(this.#logger, "semantic-event-error", result.reason);
			}
		}
		return event;
	}

	on(type, handler) {
		this.#assertKnown(type);
		this.#listeners.get(type).add(handler);
		return () => this.#listeners.get(type)?.delete(handler);
	}

	clear() {
		for (const listeners of this.#listeners.values()) {
			listeners.clear();
		}
		this.#history = [];
	}

	getHistory() {
		return [...this.#history];
	}

	#assertKnown(type) {
		if (!this.#allowedTypes.has(type)) {
			throw new Error(`Unknown semantic event type: ${type}`);
		}
	}

	#assertSerializablePayload(payload) {
		for (const [key, value] of Object.entries(payload)) {
			if (typeof value === "function" || isElement(value)) {
				throw new Error(
					`Semantic event payload "${key}" must be serializable.`,
				);
			}
		}
		JSON.stringify(payload);
	}
}

const DEFAULT_EVENT_TYPES = [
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
	"analogy:select",
];

function isElement(value) {
	return typeof Element !== "undefined" && value instanceof Element;
}
