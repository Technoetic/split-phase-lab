import { beforeEach, describe, expect, it, vi } from "vitest";
import { PhaseWorkspaceView } from "../ui/PhaseWorkspaceView.js";

const tokenTrayMounts = [];
const intermediateMounts = [];
const handoffMounts = [];
const resultMounts = [];

vi.mock("../ui/TokenTrayView.js", () => ({
	TokenTrayView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				tokenTrayMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/IntermediateBoardView.js", () => ({
	IntermediateBoardView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				this.renderBundle = vi.fn();
				intermediateMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/HandoffRailView.js", () => ({
	HandoffRailView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				handoffMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/ResultMachineView.js", () => ({
	ResultMachineView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				resultMounts.push(this);
			}
		},
	),
}));

vi.mock("../ui/htmlComponents.js", () => ({
	phaseWorkspaceComponent: vi.fn(() => "<div class='workspace-board' />"),
}));

const createWorkspaceRoot = () => {
	const workspaceBoard = {
		className: "workspace-board",
		dataset: {},
		querySelector: vi.fn(() => null),
	};

	const hosts = {
		".workspace-board": workspaceBoard,
		".token-tray-host": { id: "token-tray-host" },
		".intermediate-host": { id: "intermediate-host" },
		".handoff-host": { id: "handoff-host" },
		".mobile-handoff-host": { id: "mobile-handoff-host" },
		".result-host": { id: "result-host" },
	};

	workspaceBoard.querySelector.mockImplementation(
		(selector) => hosts[selector],
	);

	return workspaceBoard;
};

describe("PhaseWorkspaceView", () => {
	beforeEach(() => {
		tokenTrayMounts.length = 0;
		intermediateMounts.length = 0;
		handoffMounts.length = 0;
		resultMounts.length = 0;
	});

	it("initializes board structure and mounts child views", () => {
		const workspace = new PhaseWorkspaceView({
			document: { createElement: null },
		});
		const root = createWorkspaceRoot();
		workspace.mount(root);

		expect(root.innerHTML).toBe("<div class='workspace-board' />");
		expect(tokenTrayMounts).toHaveLength(1);
		expect(intermediateMounts).toHaveLength(1);
		expect(handoffMounts).toHaveLength(2);
		expect(resultMounts).toHaveLength(1);
		expect(tokenTrayMounts[0].mount).toHaveBeenCalledWith({
			id: "token-tray-host",
		});
	});

	it("renders layout state into each child view and sets active mode", () => {
		const workspace = new PhaseWorkspaceView({
			document: { createElement: null },
		});
		const root = createWorkspaceRoot();
		workspace.mount(root);

		workspace.render({ motion: "ready", tokens: [] });
		expect(tokenTrayMounts[0].render).toHaveBeenCalledWith({
			motion: "ready",
			tokens: [],
		});
		expect(intermediateMounts[0].render).toHaveBeenCalledWith({
			motion: "ready",
			tokens: [],
		});
		expect(handoffMounts[0].render).toHaveBeenCalledWith({
			motion: "ready",
			tokens: [],
		});
		expect(handoffMounts[1].render).toHaveBeenCalledWith({
			motion: "ready",
			tokens: [],
		});
		expect(resultMounts[0].render).toHaveBeenCalledWith({
			motion: "ready",
			tokens: [],
		});

		workspace.setMode("tablet");
		expect(root.dataset.mode).toBe("tablet");
	});
});
