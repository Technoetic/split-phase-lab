// @MX:NOTE: Runtime event bus keeps async UI events observable without coupling handlers.
import { reportError } from "./errorReporting.js";

export class RuntimeEventBus {
	#handlers = new Map();
	#logger;

	constructor({ logger = console } = {}) {
		this.#logger = logger;
	}

	async init(signal) {
		if (signal?.aborted) {
			throw new DOMException("Runtime event bus init aborted", "AbortError");
		}
		return this;
	}

	async emit(type, payload = {}) {
		const handlers = [...(this.#handlers.get(type) ?? [])];
		const results = await Promise.allSettled(
			handlers.map((handler) => Promise.resolve().then(() => handler(payload))),
		);
		for (const result of results) {
			if (result.status === "rejected") {
				reportError(this.#logger, "[runtime-event]", result.reason);
			}
		}
	}

	on(type, handler) {
		const handlers = this.#handlers.get(type) ?? new Set();
		handlers.add(handler);
		this.#handlers.set(type, handlers);
		return () => handlers.delete(handler);
	}

	clear() {
		this.#handlers.clear();
	}
}
