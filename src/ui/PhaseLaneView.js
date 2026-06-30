// @MX:NOTE: Phase lane view maintains the three-lane metaphor across responsive layouts.
export class PhaseLaneView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(laneModel) {
		if (!this.#root) return;
		this.#root.setAttribute("aria-label", laneModel.label);
	}

	setActive(isActive) {
		this.#root?.classList.toggle("is-active", isActive);
	}
}
