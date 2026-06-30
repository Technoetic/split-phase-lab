// @MX:NOTE: HTML helpers preserve the no-code-snippet tutorial contract in rendered markup.
const phaseLabels = {
	prepare: "준비하기",
	bundle: "중간 묶음 확인",
	apply: "결과에 사용",
	result: "결과 확인",
};

const escapeHtml = (value) =>
	String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");

const booleanAttribute = (name, condition) => (condition ? ` ${name}` : "");

export function appShellComponent() {
	return `
      <header class="progress-host" aria-label="진행 상태"></header>
      <section class="top-rail" aria-label="학습 소개">
        <div>
          <p class="eyebrow">Split Phase Lab</p>
          <h1 id="app-title">한 덩어리 흐름을 두 단계로 나누기</h1>
          <p class="lede">단계 쪼개기는 일을 먼저 정리하고, 그 정리된 묶음을 결과 만들기에 사용하는 방법입니다.</p>
        </div>
      </section>
      <nav class="mission-host" aria-label="앱 사례 선택"></nav>
      <section class="workspace-host" aria-live="polite"></section>
      <section class="drawer-host" aria-label="힌트와 용어"></section>
    `;
}

export function progressRailComponent(progressModel) {
	return `
      <div class="progress-rail">
        <span>사례 ${progressModel.missionIndex + 1}/${progressModel.missionCount}</span>
        <span>현재 단계: ${phaseLabel(progressModel.phase)}</span>
        <span>완성 ${progressModel.completedRuns}회</span>
        <button type="button" data-intent="unit:replay">다시보기</button>
      </div>
    `;
}

export function missionNavComponent(navModel) {
	return navModel.missions.map(missionTabComponent).join("");
}

export function phaseWorkspaceComponent() {
	return `
      <div class="workspace-board">
        <section class="lane lane-source" aria-labelledby="source-title">
          <h2 id="source-title">섞인 흐름</h2>
          <p>한 화면에 몰려 있던 일을 하나씩 집어 듭니다.</p>
          <div class="token-tray-host"></div>
        </section>
        <section class="lane lane-bundle" aria-labelledby="bundle-title">
          <h2 id="bundle-title">중간 묶음</h2>
          <p>중간 묶음은 다음 단계로 넘길 안정된 바구니입니다.</p>
          <div class="intermediate-host"></div>
          <div class="mobile-handoff-host"></div>
        </section>
        <section class="lane lane-result" aria-labelledby="result-title">
          <h2 id="result-title">결과 기계</h2>
          <p>준비된 묶음을 받아 겉보기 결과를 만듭니다.</p>
          <div class="handoff-host"></div>
          <div class="result-host"></div>
        </section>
      </div>
    `;
}

export function tokenTrayComponent(model) {
	const mixedTokens = model.tokens.filter(
		(token) => token.placement === "mixed",
	);
	const tokenListHtml = mixedTokens.length
		? `
      <ul class="token-list" aria-label="섞인 할 일">
        ${mixedTokens.map(workTokenListItemComponent).join("")}
      </ul>`
		: '<p class="token-list-empty">모든 일이 제자리를 찾았습니다.</p>';

	return `
      <p class="mission-prompt">${escapeHtml(model.mission.prompt)}</p>
      ${tokenListHtml}
      <div class="destination-controls" aria-label="선택한 일 놓기">
        <button type="button" data-intent="card:move" data-zone="prepare"${booleanAttribute("disabled", !model.selectedTokenId)}>준비 단계에 놓기</button>
        <button type="button" data-intent="card:move" data-zone="apply"${booleanAttribute("disabled", !model.selectedTokenId)}>결과 단계에 놓기</button>
      </div>
      <div class="decision-controls" aria-label="선택 확정과 되돌리기">
        <button type="button" class="confirm-control" disabled>선택 확정</button>
        <button type="button" class="undo-control" disabled>되돌리기</button>
      </div>
    `;
}

export function intermediateBoardComponent() {
	return `
      <div class="drop-zone-host"></div>
      <div class="bundle-object-host"></div>
    `;
}

export function dropZoneComponent(model) {
	return `
      ${placedGroupComponent(
				"준비 단계",
				"결과를 만들기 전에 모아 둘 일입니다.",
				model.placedPrepare,
			)}
      ${placedGroupComponent(
				"결과 단계",
				"준비된 묶음을 보고 실행할 일입니다.",
				model.placedApply,
			)}
    `;
}

export function bundleObjectComponent(bundleModel) {
	return `
      <div class="bundle-object${bundleModel.complete ? " is-ready" : ""}">
        <label>
          묶음 이름
          <input
            type="text"
            value="${escapeHtml(bundleModel.bundleName)}"
            maxlength="24"
            data-input-intent="bundle:rename"
            aria-describedby="bundle-help"
          />
        </label>
        <p id="bundle-help">이름은 다음 단계가 무엇을 받는지 알려 주는 표지입니다.</p>
        <label>
          묶음 또렷함
          <input
            type="range"
            min="0"
            max="100"
            step="10"
            value="${escapeHtml(bundleModel.readiness)}"
            data-input-intent="bundle:readiness"
          />
        </label>
        <strong>${bundleModel.complete ? "필요한 일이 모두 모였습니다." : "아직 빠진 일이 있습니다."}</strong>
      </div>
    `;
}

export function handoffRailComponent(pathModel) {
	return `
      <div class="handoff-rail" data-state="${escapeHtml(pathModel.motion)}">
        <span>중간 묶음</span>
        <span aria-hidden="true">→</span>
        <span>결과</span>
      </div>
      <button type="button" data-intent="handoff:send"${booleanAttribute("disabled", !pathModel.canSend)}>
        결과 기계로 보내기
      </button>
    `;
}

export function resultMachineComponent() {
	return '<div class="result-preview-host"></div>';
}

export function resultPreviewComponent(resultModel) {
	const settled = resultModel.motion === "settled";
	const body = settled
		? "결과는 그대로 보이고, 안쪽 흐름은 준비와 사용으로 나뉘었습니다."
		: "묶음을 보내면 결과가 여기에 안정됩니다.";

	return `
      <article class="result-preview${settled ? " is-settled" : ""}">
        <p>${escapeHtml(resultModel.mission.appLabel)} 사례</p>
        <h3>${escapeHtml(resultModel.mission.result)}</h3>
        <p>${body}</p>
      </article>
    `;
}

export function hintDrawerComponent() {
	return `
      <div class="feedback-line" role="status"></div>
      <div class="drawer-actions">
        <button type="button" data-intent="hint:toggle">힌트</button>
        <button type="button" data-intent="glossary:toggle">용어</button>
      </div>
      <div class="hint-panel"></div>
      <div class="glossary-host"></div>
    `;
}

export function hintPanelComponent(hintModel) {
	return hintModel.hintOpen
		? "<p>먼저 정보를 모으는 일은 준비 단계로, 준비된 묶음을 사용해 결과를 만드는 일은 결과 단계로 보내세요.</p>"
		: "";
}

export function glossaryComponent(glossaryModel) {
	if (!glossaryModel.glossaryOpen) return "";

	return `
        <dl class="glossary-list">
          ${glossaryModel.glossary.map(glossaryItemComponent).join("")}
        </dl>
      `;
}

function phaseLabel(phase) {
	return phaseLabels[phase] ?? phaseLabels.prepare;
}

function missionTabComponent(mission) {
	return `
          <button
            type="button"
            class="mission-tab${mission.active ? " is-active" : ""}"
            data-intent="lesson:select"
            data-index="${escapeHtml(mission.index)}"
            aria-pressed="${mission.active}"
          >
            ${escapeHtml(mission.label)}
          </button>
        `;
}

function workTokenComponent(token) {
	return `
      <button
        type="button"
        class="work-token${token.selected ? " is-selected" : ""}"
        data-intent="card:select"
        data-token-id="${escapeHtml(token.id)}"
        aria-pressed="${token.selected}"
      >
        <span aria-hidden="true">${escapeHtml(token.icon)}</span>
        <span>${escapeHtml(token.label)}</span>
      </button>
    `;
}

function workTokenListItemComponent(token) {
	return `<li class="token-list-item">${workTokenComponent(token)}</li>`;
}

function placedGroupComponent(title, description, items) {
	return `
      <div class="placed-group">
        <h3>${title}</h3>
        <p>${description}</p>
        ${placedItemsComponent(items)}
      </div>
    `;
}

function placedItemsComponent(items) {
	if (!items.length) return '<p class="empty-slot">아직 비어 있습니다.</p>';

	return `<ul>${items.map(placedItemComponent).join("")}</ul>`;
}

function placedItemComponent(item) {
	return `<li>${escapeHtml(item.icon)} ${escapeHtml(item.label)}</li>`;
}

function glossaryItemComponent(item) {
	return `<dt>${escapeHtml(item.term)}</dt><dd>${escapeHtml(item.detail)}</dd>`;
}
