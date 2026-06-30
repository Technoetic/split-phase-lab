export class RenderScheduler {
	#store;
	#renderer;
	#unsubscribe = null;
	#frame = 0;
	#pendingReason = "init";

	constructor({ store, renderer }) {
		this.#store = store;
		this.#renderer = renderer;
	}

	async init() {
		this.#unsubscribe = this.#store.subscribe((_snapshot, event) => {
			this.requestRender(event?.type ?? "state");
		});
	}

	requestRender(reason = "state") {
		this.#pendingReason = reason;
		if (this.#frame) return;
		this.#frame = requestAnimationFrame(() => {
			this.#frame = 0;
			this.flushNow(this.#pendingReason);
		});
	}

	flushNow(reason = "manual") {
		if (this.#frame) {
			cancelAnimationFrame(this.#frame);
			this.#frame = 0;
		}
		// @MX:NOTE Rendering crosses the serializable state boundary here; views only receive view models.
		this.#renderer.render(this.#store.getSnapshot(), reason);
	}

	destroy() {
		if (this.#frame) cancelAnimationFrame(this.#frame);
		this.#unsubscribe?.();
	}
}
