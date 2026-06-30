// @MX:NOTE: Drop zone view renders learner placements as visual tokens, not source code.
import { dropZoneComponent } from "./htmlComponents.js";

export class DropZoneView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(model) {
		this.#root.innerHTML = dropZoneComponent(model);
	}

	showEligibility() {}

	showInvalid() {}
}
