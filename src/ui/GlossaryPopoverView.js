// @MX:NOTE: Glossary view keeps concept support close to the current mission feedback.
import { glossaryComponent } from "./htmlComponents.js";

export class GlossaryPopoverView {
	#root = null;

	mount(root) {
		this.#root = root;
	}

	render(glossaryModel) {
		this.#root.innerHTML = glossaryComponent(glossaryModel);
	}

	unlock() {}
}
