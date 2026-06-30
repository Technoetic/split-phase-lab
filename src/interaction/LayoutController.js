// @MX:NOTE: Layout controller turns viewport changes into stable tutorial mode updates.
export class LayoutController {
	#window;
	#store;
	#abort = null;

	constructor({ window, store }) {
		this.#window = window;
		this.#store = store;
	}

	async init(signal) {
		this.#abort = new AbortController();
		signal?.addEventListener("abort", () => this.destroy(), { once: true });
		this.#window.addEventListener("resize", this.#handleResize, {
			signal: this.#abort.signal,
			passive: true,
		});
		this.#store.dispatch({ type: "layout:change", mode: this.getMode() });
	}

	getMode() {
		const width = this.#window.innerWidth;
		if (width < 768) return "mobile";
		if (width < 1200) return "tablet";
		return "desktop";
	}

	handleResize() {
		this.#store.dispatch({ type: "layout:change", mode: this.getMode() });
	}

	destroy() {
		this.#abort?.abort();
	}

	#handleResize = () => this.handleResize();
}
