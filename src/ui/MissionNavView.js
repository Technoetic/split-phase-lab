// @MX:NOTE: Mission nav view exposes case switching while preserving current lesson order.
import { missionNavComponent } from "./htmlComponents.js";

export class MissionNavView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(navModel) {
		this.#root.innerHTML = missionNavComponent(navModel);
	}

	setReplayEnabled() {}
}
