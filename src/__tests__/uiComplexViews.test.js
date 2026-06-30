import { describe, expect, it, vi } from "vitest";
import { HintDrawerView } from "../ui/HintDrawerView.js";
import { IntermediateBoardView } from "../ui/IntermediateBoardView.js";
import { ResultMachineView } from "../ui/ResultMachineView.js";

const glossarySpies = [];
const dropZoneSpies = [];
const bundleObjectSpies = [];
const previewSpies = [];

vi.mock("../ui/GlossaryPopoverView.js", () => ({
	GlossaryPopoverView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				glossarySpies.push(this);
			}
		},
	),
}));

vi.mock("../ui/DropZoneView.js", () => ({
	DropZoneView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				dropZoneSpies.push(this);
			}
		},
	),
}));

vi.mock("../ui/BundleObjectView.js", () => ({
	BundleObjectView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				bundleObjectSpies.push(this);
			}
		},
	),
}));

vi.mock("../ui/ResultPreviewView.js", () => ({
	ResultPreviewView: vi.fn(
		class {
			constructor() {
				this.mount = vi.fn();
				this.render = vi.fn();
				previewSpies.push(this);
			}
		},
	),
}));

vi.mock("../ui/htmlComponents.js", () => ({
	hintDrawerComponent: vi.fn(
		() =>
			'<div class="feedback-line"></div><div class="hint-panel"></div><div class="glossary-host"></div>',
	),
	hintPanelComponent: vi.fn(() => "<hint-panel/>"),
	glossaryComponent: vi.fn(() => "<glossary/>"),
	intermediateBoardComponent: vi.fn(() => "<intermediate/>"),
	resultMachineComponent: vi.fn(() => "<result-machine/>"),
}));

const createNode = () => ({ textContent: "", innerHTML: "" });

describe("complex ui wrapper views", () => {
	it("mounts and renders hint drawer sections", () => {
		const feedbackLine = createNode();
		const hintPanel = createNode();
		const root = {
			innerHTML: "",
			querySelector: vi.fn((selector) => {
				if (selector === ".feedback-line") return feedbackLine;
				if (selector === ".hint-panel") return hintPanel;
				if (selector === ".glossary-host") return {};
				return null;
			}),
		};

		const view = new HintDrawerView({ document: {} });
		view.mount(root);
		view.render({ message: "안내문", hintOpen: true });

		expect(root.innerHTML).toContain("feedback-line");
		expect(feedbackLine.textContent).toBe("안내문");
		expect(hintPanel.innerHTML).toBe("<hint-panel/>");
		expect(glossarySpies[0].mount).toHaveBeenCalledWith({});
	});

	it("mounts/interactions delegate through intermediate board children", () => {
		const root = {
			querySelector: vi.fn((selector) => {
				if (selector === ".drop-zone-host") return { id: "zone" };
				if (selector === ".bundle-object-host") return { id: "bundle" };
				return null;
			}),
			innerHTML: "",
		};

		const board = new IntermediateBoardView({ document: {} });
		board.mount(root);

		expect(dropZoneSpies).toHaveLength(1);
		expect(bundleObjectSpies).toHaveLength(1);
		expect(dropZoneSpies[0].mount).toHaveBeenCalledWith({ id: "zone" });

		const boardModel = { placedApply: [] };
		board.render(boardModel);
		board.renderBundle({ readiness: 1 });

		expect(dropZoneSpies[0].render).toHaveBeenCalledWith(boardModel);
		expect(bundleObjectSpies[0].render).toHaveBeenCalledTimes(2);
		expect(bundleObjectSpies[0].render).toHaveBeenNthCalledWith(1, boardModel);
		expect(bundleObjectSpies[0].render).toHaveBeenNthCalledWith(2, {
			readiness: 1,
		});
	});

	it("mounts and delegates result preview render", () => {
		const root = {
			querySelector: vi.fn(() => ({ id: "preview-host" })),
			innerHTML: "",
		};

		const machine = new ResultMachineView({ document: {} });
		machine.mount(root);

		machine.render({ mission: { result: "outcome" } });
		expect(previewSpies).toHaveLength(1);
		expect(previewSpies[0].mount).toHaveBeenCalledWith({ id: "preview-host" });
		expect(previewSpies[0].render).toHaveBeenCalledWith({
			mission: { result: "outcome" },
		});
		expect(root.innerHTML).toBe("<result-machine/>");
	});
});
