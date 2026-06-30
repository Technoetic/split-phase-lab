// @MX:NOTE: Linked pane view keeps paired learner controls and visual state in one slot.
export class LinkedPaneView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(feedbackModel) {
		if (this.#root) this.#root.textContent = feedbackModel.message;
	}

	highlight() {}
}
