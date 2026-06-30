import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShellView } from "../ui/AppShellView.js";

const progressMounts = [];
const missionMounts = [];
const workspaceMounts = [];
const hintMounts = [];

vi.mock("../ui/ProgressRailView.js", () => ({
	ProgressRailView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				progressMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/MissionNavView.js", () => ({
	MissionNavView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				missionMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/PhaseWorkspaceView.js", () => ({
	PhaseWorkspaceView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				workspaceMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/HintDrawerView.js", () => ({
	HintDrawerView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				hintMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/htmlComponents.js", () => ({
	appShellComponent: vi.fn(() => "<main class='app-shell' />"),
}));

const createShell = () => {
	const hosts = {
		".progress-host": { id: "progress-host" },
		".mission-host": { id: "mission-host" },
		".workspace-host": { id: "workspace-host" },
		".drawer-host": { id: "drawer-host" },
	};

	return {
		classList: { add: vi.fn() },
		dataset: {},
		replaceChildren: vi.fn(),
		className: "",
		setAttribute: vi.fn(),
		querySelector: vi.fn((selector) => hosts[selector]),
	};
};

const createAppShell = () =>
	new AppShellView({
		document: { createElement: createShell },
	});

const createRoot = () => ({
	dataset: {},
	classList: { add: vi.fn() },
	replaceChildren: vi.fn(),
});

describe("AppShellView", () => {
	beforeEach(() => {
		progressMounts.length = 0;
		missionMounts.length = 0;
		workspaceMounts.length = 0;
		hintMounts.length = 0;
	});

	it("initializes root shell and mounts all section hosts", async () => {
		const appShell = createAppShell();
		const root = createRoot();

		await appShell.init(root);

		expect(root.classList.add).toHaveBeenCalledWith("split-lab");
		expect(root.replaceChildren).toHaveBeenCalledTimes(1);
		expect(progressMounts).toHaveLength(1);
		expect(missionMounts).toHaveLength(1);
		expect(workspaceMounts).toHaveLength(1);
		expect(hintMounts).toHaveLength(1);
	});

	it("renders delegated view-model slices and propagates root dataset", () => {
		const appShell = createAppShell();
		const root = createRoot();
		appShell.init(root);

		const model = {
			mode: "desktop",
			nav: { missions: [] },
			workspace: { tokens: [] },
			progress: { phase: "apply", missionCount: 1, missionIndex: 1 },
			feedback: { message: "도움말" },
		};

		appShell.render(model);

		expect(root.dataset).toEqual({
			mode: "desktop",
			phase: "apply",
		});
		expect(progressMounts[0].render).toHaveBeenCalledWith(model.progress);
		expect(missionMounts[0].render).toHaveBeenCalledWith(model.nav);
		expect(workspaceMounts[0].render).toHaveBeenCalledWith(model.workspace);
		expect(hintMounts[0].render).toHaveBeenCalledWith(model.feedback);
	});

	it("destroys by clearing root", async () => {
		const appShell = createAppShell();
		const root = createRoot();
		await appShell.init(root);
		appShell.destroy();
		expect(root.replaceChildren).toHaveBeenCalledWith();
	});
});
