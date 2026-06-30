import { describe, expect, it, vi } from "vitest";
import { RendererBoundary } from "../core/RendererBoundary.js";

const lesson = {
	glossary: { terms: [] },
	missions: [
		{
			id: "mission-1",
			appLabel: "정리 미션",
			tokens: [
				{ id: "prepare-1", role: "prepare", label: "준비 토큰" },
				{ id: "apply-1", role: "apply", label: "적용 토큰" },
			],
		},
	],
};

describe("RendererBoundary", () => {
	it("renders mixed state into workspace and feedback view model", () => {
		const shellView = { render: vi.fn() };
		const boundary = new RendererBoundary({ shellView, lesson });
		const snapshot = {
			missionIndex: 0,
			layoutMode: "desktop",
			placements: { "prepare-1": "prepare" },
			selectedTokenId: "apply-1",
			readiness: 42,
			completedRuns: 3,
			bundleName: "초안",
			phase: "prepare",
			motion: { intent: "handoff" },
			feedback: "도움말",
			hintOpen: false,
			glossaryOpen: false,
		};

		boundary.render(snapshot, "manual");
		const model = shellView.render.mock.calls[0][0];

		expect(model.reason).toBe("manual");
		expect(model.mode).toBe("desktop");
		expect(model.progress).toEqual({
			missionIndex: 0,
			missionCount: 1,
			phase: "prepare",
			completedRuns: 3,
		});
		expect(model.nav.missions).toEqual([
			{ id: "mission-1", label: "정리 미션", active: true, index: 0 },
		]);
		expect(model.workspace.tokens).toEqual([
			{
				id: "prepare-1",
				role: "prepare",
				label: "준비 토큰",
				selected: false,
				placement: "prepare",
			},
			{
				id: "apply-1",
				role: "apply",
				label: "적용 토큰",
				selected: true,
				placement: "mixed",
			},
		]);
		expect(model.workspace.placedPrepare).toEqual([
			{
				id: "prepare-1",
				role: "prepare",
				label: "준비 토큰",
				selected: false,
				placement: "prepare",
			},
		]);
		expect(model.workspace.placedApply).toEqual([]);
		expect(model.workspace.complete).toBe(false);
		expect(model.workspace.canSend).toBe(false);
		expect(model.feedback).toEqual({
			message: "도움말",
			hintOpen: false,
			glossaryOpen: false,
			glossary: { terms: [] },
		});
	});

	it("computes canSend when readiness and placements are complete", () => {
		const shellView = { render: vi.fn() };
		const boundary = new RendererBoundary({ shellView, lesson });
		const snapshot = {
			missionIndex: 0,
			layoutMode: "desktop",
			placements: { "prepare-1": "prepare", "apply-1": "apply" },
			selectedTokenId: null,
			readiness: 82,
			completedRuns: 1,
			bundleName: "최종",
			phase: "apply",
			motion: { intent: null },
			feedback: "완료",
			hintOpen: true,
			glossaryOpen: true,
		};

		boundary.render(snapshot, "phase");
		const model = shellView.render.mock.calls[0][0];

		expect(model.workspace.complete).toBe(true);
		expect(model.workspace.canSend).toBe(true);
	});
});
