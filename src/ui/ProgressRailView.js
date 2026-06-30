// @MX:NOTE: Progress rail view announces mission progress and replay state consistently.
import { progressRailComponent } from "./htmlComponents.js";

export class ProgressRailView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(progressModel) {
		this.#root.innerHTML = progressRailComponent(progressModel);
	}

	announcePhase() {}
}
