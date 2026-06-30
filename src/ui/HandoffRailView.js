// @MX:NOTE: Handoff rail view exposes phase transfer as an accessible visual affordance.
import { handoffRailComponent } from "./htmlComponents.js";

export class HandoffRailView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(pathModel) {
		this.#root.innerHTML = handoffRailComponent(pathModel);
	}

	setState() {}
}
