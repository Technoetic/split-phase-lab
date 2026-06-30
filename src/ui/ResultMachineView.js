// @MX:NOTE: Result machine view renders the apply phase output after handoff completion.
import { resultMachineComponent } from "./htmlComponents.js";
import { ResultPreviewView } from "./ResultPreviewView.js";

export class ResultMachineView {
	#root = null;
	#resultPreviewView;

	constructor({ document }) {
		this.#resultPreviewView = new ResultPreviewView({ document });
	}

	mount(root) {
		this.#root = root;
		this.#root.innerHTML = resultMachineComponent();
		this.#resultPreviewView.mount(
			this.#root.querySelector(".result-preview-host"),
		);
	}

	render(machineModel) {
		this.#resultPreviewView.render(machineModel);
	}

	setApplying() {}
}
