// @MX:NOTE: Intermediate board view groups preparation output as a stable handoff object.
import { BundleObjectView } from "./BundleObjectView.js";
import { DropZoneView } from "./DropZoneView.js";
import { intermediateBoardComponent } from "./htmlComponents.js";

export class IntermediateBoardView {
	#root = null;
	#dropZoneView;
	#bundleObjectView;

	constructor({ document }) {
		this.#dropZoneView = new DropZoneView({ document });
		this.#bundleObjectView = new BundleObjectView({ document });
	}

	mount(root) {
		this.#root = root;
		this.#root.innerHTML = intermediateBoardComponent();
		this.#dropZoneView.mount(this.#root.querySelector(".drop-zone-host"));
		this.#bundleObjectView.mount(
			this.#root.querySelector(".bundle-object-host"),
		);
	}

	render(boardModel) {
		this.#dropZoneView.render(boardModel);
		this.#bundleObjectView.render(boardModel);
	}

	renderBundle(bundleModel) {
		this.#bundleObjectView.render(bundleModel);
	}
}
