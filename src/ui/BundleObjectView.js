// @MX:NOTE: Bundle object view renders the intermediate handoff object without code text.
import { bundleObjectComponent } from "./htmlComponents.js";

export class BundleObjectView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(bundleModel) {
		this.#root.innerHTML = bundleObjectComponent(bundleModel);
	}

	setReady() {}
}
