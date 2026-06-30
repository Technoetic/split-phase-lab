// @MX:NOTE: App shell view owns the top-level DOM slots for the tutorial surface.
import { HintDrawerView } from "./HintDrawerView.js";
import { appShellComponent } from "./htmlComponents.js";
import { MissionNavView } from "./MissionNavView.js";
import { PhaseWorkspaceView } from "./PhaseWorkspaceView.js";
import { ProgressRailView } from "./ProgressRailView.js";

export class AppShellView {
	#document;
	#root = null;
	#progressView;
	#navView;
	#workspaceView;
	#hintView;

	constructor({ document }) {
		this.#document = document;
		this.#progressView = new ProgressRailView({ document });
		this.#navView = new MissionNavView({ document });
		this.#workspaceView = new PhaseWorkspaceView({ document });
		this.#hintView = new HintDrawerView({ document });
	}

	async init(root) {
		this.#root = root;
		this.#root.classList.add("split-lab");
		this.#root.replaceChildren(this.#createShell());
	}

	render(viewModel) {
		this.#root.dataset.mode = viewModel.mode;
		this.#root.dataset.phase = viewModel.progress.phase;
		this.#progressView.render(viewModel.progress);
		this.#navView.render(viewModel.nav);
		this.#workspaceView.render(viewModel.workspace);
		this.#hintView.render(viewModel.feedback);
	}

	destroy() {
		this.#root?.replaceChildren();
	}

	#createShell() {
		const shell = this.#document.createElement("main");
		shell.className = "app-shell";
		shell.setAttribute("aria-labelledby", "app-title");
		shell.innerHTML = appShellComponent();
		this.#progressView.mount(shell.querySelector(".progress-host"));
		this.#navView.mount(shell.querySelector(".mission-host"));
		this.#workspaceView.mount(shell.querySelector(".workspace-host"));
		this.#hintView.mount(shell.querySelector(".drawer-host"));
		return shell;
	}
}
