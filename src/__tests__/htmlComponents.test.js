import { describe, expect, it } from "vitest";

const plannedModulePath = "../ui/htmlComponents.js";

const loadComponents = async () => import(plannedModulePath);

describe("htmlComponents", () => {
	it("escapes text for safe HTML rendering", async () => {
		const { missionNavComponent } = await loadComponents();

		const html = missionNavComponent({
			missions: [
				{
					active: false,
					index: 0,
					label: '<button type="x">Go & Learn</button>',
				},
				{ active: false, index: undefined, label: undefined },
			],
		});

		expect(html).toContain(
			"&lt;button type=&quot;x&quot;&gt;Go &amp; Learn&lt;/button&gt;",
		);
		expect(html).toContain('data-index=""');
	});

	it("renders the app shell with semantic sections and labels", async () => {
		const { appShellComponent } = await loadComponents();
		const html = appShellComponent();

		expect(html).toContain('<header class="progress-host"');
		expect(html).toContain('aria-label="진행 상태"');
		expect(html).toContain('class="top-rail"');
		expect(html).toContain('aria-label="앱 사례 선택"');
		expect(html).toContain('class="workspace-host"');
	});

	it("maps known and unknown phases in the progress rail", async () => {
		const { progressRailComponent } = await loadComponents();

		const knownPhase = progressRailComponent({
			missionIndex: 1,
			missionCount: 4,
			phase: "apply",
			completedRuns: 2,
		});
		expect(knownPhase).toContain("사례 2/4");
		expect(knownPhase).toContain("현재 단계: 결과에 사용");

		const fallbackPhase = progressRailComponent({
			missionIndex: 0,
			missionCount: 1,
			phase: "unknown-phase",
			completedRuns: 0,
		});
		expect(fallbackPhase).toContain("현재 단계: 준비하기");
	});

	it("renders mission tabs with active state and escaped data", async () => {
		const { missionNavComponent } = await loadComponents();

		const html = missionNavComponent({
			missions: [
				{ active: true, index: 0, label: "사진 앱" },
				{ active: false, index: 1, label: "지도 앱" },
				{ active: false, index: 2, label: "<script>" },
			],
		});

		expect(html).toContain('class="mission-tab is-active"');
		expect(html).toContain('aria-pressed="true"');
		expect(html).toContain('data-index="2"');
		expect(html).toContain("&lt;script&gt;");
		expect(html).not.toContain("<script>");
	});

	it("renders phase workspace regions for every lane", async () => {
		const { phaseWorkspaceComponent } = await loadComponents();
		const html = phaseWorkspaceComponent();

		expect(html).toContain('class="lane lane-source"');
		expect(html).toContain('class="lane lane-bundle"');
		expect(html).toContain('class="mobile-handoff-host"');
		expect(html).toContain('class="lane lane-result"');
	});

	it("renders a token tray with disabled controls for no selection", async () => {
		const { tokenTrayComponent } = await loadComponents();
		const html = tokenTrayComponent({
			mission: { prompt: "한 번에 몰려 있던 일을 나눠 보세요." },
			tokens: [],
			selectedTokenId: null,
		});

		expect(html).not.toContain('<ul class="token-list"');
		expect(html).toContain('<p class="token-list-empty">');
		expect(html).toContain("모든 일이 제자리를 찾았습니다.");
		expect(html).not.toContain('role="list"');
		expect(html).toContain(
			'data-intent="card:move" data-zone="prepare" disabled',
		);
		expect(html).toContain(
			'data-intent="card:move" data-zone="apply" disabled',
		);
		expect(html).toContain(
			'<button type="button" class="confirm-control" disabled>',
		);
	});

	it("renders mixed tokens safely and enables controls when a card is selected", async () => {
		const { tokenTrayComponent } = await loadComponents();
		const html = tokenTrayComponent({
			mission: { prompt: '실수로 "<이상한>" 텍스트가 섞였을 때' },
			tokens: [
				{
					id: "picked-photo",
					selected: true,
					placement: "mixed",
					icon: "<",
					label: "사진 <섬네일>",
				},
			],
			selectedTokenId: "picked-photo",
		});

		expect(html).toMatch(
			/<ul class="token-list" aria-label="섞인 할 일">\s*<li class="token-list-item">\s*<button/s,
		);
		expect(html).toMatch(
			/<li class="token-list-item">\s*<button[\s\S]*data-intent="card:select"[\s\S]*data-token-id="picked-photo"[\s\S]*aria-pressed="true"/,
		);
		expect(html).toContain("&lt;이상한&gt;");
		expect(html).toContain('aria-pressed="true"');
		expect(html).toContain('data-token-id="picked-photo"');
		expect(html).toContain("is-selected");
		expect(html).not.toContain("<span><</span>");
		expect(html).toContain('data-intent="card:move" data-zone="prepare">');
		expect(html).toContain('data-intent="card:move" data-zone="apply">');
	});

	it("renders bundle board state and editable bundle metadata", async () => {
		const { bundleObjectComponent } = await loadComponents();

		const complete = bundleObjectComponent({
			bundleName: "<완성> 묶음",
			readiness: 100,
			complete: true,
		});
		const incomplete = bundleObjectComponent({
			bundleName: "초기 상태",
			readiness: 20,
			complete: false,
		});

		expect(complete).toContain("bundle-object is-ready");
		expect(complete).toContain('value="&lt;완성&gt; 묶음"');
		expect(complete).toContain("필요한 일이 모두 모였습니다.");

		expect(incomplete).toContain('class="bundle-object"');
		expect(incomplete).not.toContain("bundle-object is-ready");
		expect(incomplete).toContain("아직 빠진 일이 있습니다.");
	});

	it("renders placed groups with empty-slot placeholders when required", async () => {
		const { dropZoneComponent } = await loadComponents();
		const html = dropZoneComponent({
			placedPrepare: [],
			placedApply: [{ icon: "→", label: "공유 결과" }],
		});

		expect(html).toContain("아직 비어 있습니다.");
		expect(html).toContain("<ul><li>→ 공유 결과</li></ul>");
	});

	it("renders handoff rail action state and motion attribute", async () => {
		const { handoffRailComponent } = await loadComponents();

		const disabled = handoffRailComponent({ motion: "moving", canSend: false });
		const enabled = handoffRailComponent({ motion: "ready", canSend: true });

		expect(disabled).toContain('data-state="moving"');
		expect(disabled).toContain('data-intent="handoff:send" disabled');
		expect(enabled).toContain('data-state="ready"');
		expect(enabled).not.toContain("disabled");
	});

	it("renders result previews for settled and unsettled states", async () => {
		const { resultPreviewComponent } = await loadComponents();
		const settled = resultPreviewComponent({
			motion: "settled",
			mission: { appLabel: "사진 앱", result: "정리된 앨범" },
		});
		const unsettled = resultPreviewComponent({
			motion: "moving",
			mission: { appLabel: "지도 앱", result: "최적 경로" },
		});

		expect(settled).toContain('class="result-preview is-settled"');
		expect(settled).toContain("결과는 그대로 보이고");
		expect(unsettled).toContain('class="result-preview"');
		expect(unsettled).not.toContain("result-preview is-settled");
	});

	it("toggles hint and glossary rendering from model state", async () => {
		const { hintPanelComponent, glossaryComponent } = await loadComponents();

		expect(hintPanelComponent({ hintOpen: false })).toBe("");
		expect(hintPanelComponent({ hintOpen: true })).toContain(
			"먼저 정보를 모으는 일은 준비 단계",
		);

		expect(glossaryComponent({ glossaryOpen: false })).toBe("");
		expect(glossaryComponent({ glossaryOpen: true, glossary: [] })).toContain(
			'<dl class="glossary-list">',
		);
	});

	it("renders glossary items with escaped terms and details", async () => {
		const { glossaryComponent } = await loadComponents();
		const html = glossaryComponent({
			glossaryOpen: true,
			glossary: [{ term: "<term>", detail: 'detail & "safe"' }],
		});

		expect(html).toContain("&lt;term&gt;");
		expect(html).toContain("detail &amp; &quot;safe&quot;");
		expect(html).not.toContain("<term>");
	});
});
