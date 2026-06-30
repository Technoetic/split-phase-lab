// @MX:NOTE: Token tray view keeps mixed work items selectable through accessible buttons.
import { tokenTrayComponent } from "./htmlComponents.js";

export class TokenTrayView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(model) {
		this.#root.innerHTML = tokenTrayComponent(model);
	}

	setSelected() {}
}
