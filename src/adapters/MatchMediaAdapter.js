// @MX:NOTE MatchMediaAdapter isolates responsive detection from app state.

const DEFAULT_QUERIES = Object.freeze({
	mobile: "(max-width: 767px)",
	tablet: "(min-width: 768px) and (max-width: 1199px)",
	desktop: "(min-width: 1200px)",
	reducedMotion: "(prefers-reduced-motion: reduce)",
});

export class MatchMediaAdapter {
	#matchMedia;
	#queries;
	#listeners = new Set();
	#mqls = new Map();

	constructor({
		matchMedia = globalThis.matchMedia,
		queries = DEFAULT_QUERIES,
	} = {}) {
		this.#matchMedia = matchMedia;
		this.#queries = queries;
	}

	async init() {
		if (typeof this.#matchMedia !== "function") {
			return;
		}

		for (const [key, query] of Object.entries(this.#queries)) {
			const mql = this.#matchMedia(query);
			this.#mqls.set(key, mql);
			mql.addEventListener?.("change", this.#handleChange, { passive: true });
		}
	}

	getMode() {
		if (this.#mqls.get("mobile")?.matches) return "mobile";
		if (this.#mqls.get("tablet")?.matches) return "tablet";
		return "desktop";
	}

	isReducedMotion() {
		return Boolean(this.#mqls.get("reducedMotion")?.matches);
	}

	subscribe(listener) {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}

	destroy() {
		for (const mql of this.#mqls.values()) {
			mql.removeEventListener?.("change", this.#handleChange);
		}
		this.#listeners.clear();
		this.#mqls.clear();
	}

	#handleChange = () => {
		const detail = {
			mode: this.getMode(),
			reducedMotion: this.isReducedMotion(),
		};
		for (const listener of this.#listeners) {
			listener(detail);
		}
	};
}
