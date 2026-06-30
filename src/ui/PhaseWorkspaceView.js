// @MX:NOTE: Phase workspace view composes token, bundle, handoff, and result regions.
import { HandoffRailView } from "./HandoffRailView.js";
import { phaseWorkspaceComponent } from "./htmlComponents.js";
import { IntermediateBoardView } from "./IntermediateBoardView.js";
import { ResultMachineView } from "./ResultMachineView.js";
import { TokenTrayView } from "./TokenTrayView.js";

export class PhaseWorkspaceView {
	#root = null;
	#tokenTrayView;
	#intermediateBoardView;
	#handoffRailView;
	#mobileHandoffRailView;
	#resultMachineView;

	constructor({ document }) {
		this.#tokenTrayView = new TokenTrayView({ document });
		this.#intermediateBoardView = new IntermediateBoardView({ document });
		this.#handoffRailView = new HandoffRailView({ document });
		this.#mobileHandoffRailView = new HandoffRailView({ document });
		this.#resultMachineView = new ResultMachineView({ document });
	}

	mount(root) {
		this.#root = root;
		this.#root.innerHTML = phaseWorkspaceComponent();
		this.#tokenTrayView.mount(this.#root.querySelector(".token-tray-host"));
		this.#intermediateBoardView.mount(
			this.#root.querySelector(".intermediate-host"),
		);
		this.#handoffRailView.mount(this.#root.querySelector(".handoff-host"));
		this.#mobileHandoffRailView.mount(
			this.#root.querySelector(".mobile-handoff-host"),
		);
		this.#resultMachineView.mount(this.#root.querySelector(".result-host"));
	}

	render(layoutModel) {
		this.#root.querySelector(".workspace-board").dataset.motion =
			layoutModel.motion;
		this.#tokenTrayView.render(layoutModel);
		this.#intermediateBoardView.render(layoutModel);
		this.#handoffRailView.render(layoutModel);
		this.#mobileHandoffRailView.render(layoutModel);
		this.#resultMachineView.render(layoutModel);
	}

	setMode(mode) {
		this.#root.dataset.mode = mode;
	}
}
