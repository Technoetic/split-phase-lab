import { describe, expect, it, vi } from "vitest";
import { BundleObjectView } from "../ui/BundleObjectView.js";
import { DropZoneView } from "../ui/DropZoneView.js";
import { GlossaryPopoverView } from "../ui/GlossaryPopoverView.js";
import { HandoffRailView } from "../ui/HandoffRailView.js";
import { LinkedPaneView } from "../ui/LinkedPaneView.js";
import { MissionNavView } from "../ui/MissionNavView.js";
import { PhaseLaneView } from "../ui/PhaseLaneView.js";
import { ProgressRailView } from "../ui/ProgressRailView.js";
import { ResultPreviewView } from "../ui/ResultPreviewView.js";
import { TokenTrayView } from "../ui/TokenTrayView.js";

vi.mock("../ui/htmlComponents.js", () => ({
	bundleObjectComponent: vi.fn(() => "<bundle/>"),
	dropZoneComponent: vi.fn(() => "<drop-zone/>"),
	glossaryComponent: vi.fn(() => "<glossary/>"),
	handoffRailComponent: vi.fn(() => "<handoff-rail/>"),
	missionNavComponent: vi.fn(() => "<mission-nav/>"),
	progressRailComponent: vi.fn(() => "<progress-rail/>"),
	resultPreviewComponent: vi.fn(() => "<result-preview/>"),
	tokenTrayComponent: vi.fn(() => "<token-tray/>"),
}));

const createRoot = () => ({
	innerHTML: "",
	textContent: "",
	setAttribute: vi.fn(),
	classList: { toggle: vi.fn() },
	querySelector: vi.fn(() => ({ innerHTML: "", textContent: "" })),
});

describe("simple ui view wrappers", () => {
	it("renders progress rail model into host markup", () => {
		const root = createRoot();
		const view = new ProgressRailView();
		view.mount(root);
		view.render({ progress: 1 });

		expect(root.innerHTML).toBe("<progress-rail/>");
	});

	it("renders mission nav model into host markup", () => {
		const root = createRoot();
		const view = new MissionNavView();
		view.mount(root);
		view.render({ missions: [] });
		expect(root.innerHTML).toBe("<mission-nav/>");
	});

	it("renders token tray model into host markup", () => {
		const root = createRoot();
		const view = new TokenTrayView();
		view.mount(root);
		view.render({ tokens: [] });
		expect(root.innerHTML).toBe("<token-tray/>");
	});

	it("renders drop zone model into host markup", () => {
		const root = createRoot();
		const view = new DropZoneView();
		view.mount(root);
		view.render({ placedApply: [] });
		expect(root.innerHTML).toBe("<drop-zone/>");
	});

	it("renders bundle object model into host markup", () => {
		const root = createRoot();
		const view = new BundleObjectView();
		view.mount(root);
		view.render({ readiness: 0 });
		expect(root.innerHTML).toBe("<bundle/>");
	});

	it("renders handoff rail state into host markup", () => {
		const root = createRoot();
		const view = new HandoffRailView();
		view.mount(root);
		view.render({ motion: "ready" });
		expect(root.innerHTML).toBe("<handoff-rail/>");
	});

	it("renders result preview model into host markup", () => {
		const root = createRoot();
		const view = new ResultPreviewView();
		view.mount(root);
		view.render({ mission: { appLabel: "X" } });
		expect(root.innerHTML).toBe("<result-preview/>");
	});

	it("renders glossary popover model into host markup", () => {
		const root = createRoot();
		const view = new GlossaryPopoverView();
		view.mount(root);
		view.render({ terms: [] });
		expect(root.innerHTML).toBe("<glossary/>");
	});

	it("renders linked pane feedback text and phase lane attributes", () => {
		const linkedRoot = createRoot();
		const linked = new LinkedPaneView();
		linked.mount(linkedRoot);
		linked.render({ message: "도움말" });
		expect(linkedRoot.textContent).toBe("도움말");

		const laneRoot = createRoot();
		const lane = new PhaseLaneView();
		lane.mount(laneRoot);
		lane.render({ label: "기준" });
		lane.setActive(true);
		expect(laneRoot.setAttribute).toHaveBeenCalledWith("aria-label", "기준");
		expect(laneRoot.classList.toggle).toHaveBeenCalledWith("is-active", true);
	});
});
