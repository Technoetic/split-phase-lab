// @MX:NOTE: Motion director coordinates handoff feedback while preserving deterministic state.
export class MotionDirector {
	#store;
	#timer = 0;
	#rejectHandoff = null;

	constructor({ store }) {
		this.#store = store;
	}

	async init(signal) {
		signal?.addEventListener("abort", () => this.cancelAll(), { once: true });
	}

	async snapToken() {
		return Promise.resolve();
	}

	async runHandoff() {
		this.cancelAll();
		await new Promise((resolve, reject) => {
			this.#rejectHandoff = reject;
			this.#timer = setTimeout(
				() => {
					this.#timer = 0;
					this.#rejectHandoff = null;
					resolve();
				},
				this.#prefersReducedMotion() ? 80 : 560,
			);
		});
		this.#store.dispatch({ type: "handoff:settled" });
	}

	async settleResult() {
		return Promise.resolve();
	}

	cancelAll() {
		if (this.#timer) clearTimeout(this.#timer);
		this.#timer = 0;
		const rejectHandoff = this.#rejectHandoff;
		this.#rejectHandoff = null;
		rejectHandoff?.(new DOMException("Handoff motion cancelled", "AbortError"));
	}

	#prefersReducedMotion() {
		return (
			globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
			false
		);
	}
}
