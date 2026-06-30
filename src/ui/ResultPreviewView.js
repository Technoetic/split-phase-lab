// @MX:NOTE: Result preview view reinforces behavior preservation after the split.
import { resultPreviewComponent } from "./htmlComponents.js";

export class ResultPreviewView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(resultModel) {
		this.#root.innerHTML = resultPreviewComponent(resultModel);
	}

	showPreservedResult() {}
}
