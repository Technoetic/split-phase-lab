// @MX:NOTE: Runtime state store guards initialized access and snapshots state defensively.
import { createInitialRuntimeState } from "./runtimeState.js";

export class RuntimeStateStore {
	#initialState;
	#snapshot = null;
	#listeners = new Set();
	#reducer;
	#initialized = false;

	constructor({
		initialState = createInitialRuntimeState(),
		reducer = (state) => state,
	} = {}) {
		this.#initialState = initialState;
		this.#reducer = reducer;
	}

	async init(snapshot = {}) {
		this.#snapshot = {
			...structuredClone(this.#initialState),
			...structuredClone(snapshot),
		};
		this.#initialized = true;
		return this;
	}

	subscribe(listener) {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}

	getSnapshot() {
		this.#assertReady();
		return structuredClone(this.#snapshot);
	}

	dispatch(event) {
		this.#assertReady();
		this.#snapshot = this.#reducer(this.#snapshot, event);
		for (const listener of this.#listeners) {
			listener(this.getSnapshot(), event);
		}
	}

	#assertReady() {
		if (!this.#initialized) {
			throw new Error("RuntimeStateStore.init() must be awaited.");
		}
	}
}
