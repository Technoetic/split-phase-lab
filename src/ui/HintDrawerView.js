// @MX:NOTE: Hint drawer view renders optional guidance without interrupting the main task.
import { GlossaryPopoverView } from "./GlossaryPopoverView.js";
import { hintDrawerComponent, hintPanelComponent } from "./htmlComponents.js";

export class HintDrawerView {
	#root = null;
	#glossaryView;

	constructor({ document }) {
		this.#glossaryView = new GlossaryPopoverView({ document });
	}

	mount(root) {
		this.#root = root;
		this.#root.innerHTML = hintDrawerComponent();
		this.#glossaryView.mount(this.#root.querySelector(".glossary-host"));
	}

	render(hintModel) {
		this.#root.querySelector(".feedback-line").textContent = hintModel.message;
		this.#root.querySelector(".hint-panel").innerHTML =
			hintPanelComponent(hintModel);
		this.#glossaryView.render(hintModel);
	}

	open() {}

	close() {}
}
