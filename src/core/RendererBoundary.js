// @MX:NOTE: Renderer boundary shapes state into the no-code learner-facing view model.
export class RendererBoundary {
	#shellView;
	#lesson;

	constructor({ shellView, lesson }) {
		this.#shellView = shellView;
		this.#lesson = lesson;
	}

	render(snapshot, reason = "state") {
		const mission = this.#lesson.missions[snapshot.missionIndex];
		const tokens = mission.tokens.map((token) => ({
			...token,
			selected: token.id === snapshot.selectedTokenId,
			placement: snapshot.placements[token.id] ?? "mixed",
		}));
		const placedPrepare = tokens.filter(
			(token) => token.placement === "prepare",
		);
		const placedApply = tokens.filter((token) => token.placement === "apply");
		const complete = tokens.every((token) => token.placement === token.role);

		this.#shellView.render({
			reason,
			mode: snapshot.layoutMode,
			progress: {
				missionIndex: snapshot.missionIndex,
				missionCount: this.#lesson.missions.length,
				phase: snapshot.phase,
				completedRuns: snapshot.completedRuns,
			},
			nav: {
				missions: this.#lesson.missions.map((item, index) => ({
					id: item.id,
					label: item.appLabel,
					active: index === snapshot.missionIndex,
					index,
				})),
			},
			workspace: {
				mission,
				tokens,
				placedPrepare,
				placedApply,
				selectedTokenId: snapshot.selectedTokenId,
				complete,
				bundleName: snapshot.bundleName,
				readiness: snapshot.readiness,
				canSend: complete && snapshot.readiness >= 80,
				motion: snapshot.motion,
			},
			feedback: {
				message: snapshot.feedback,
				hintOpen: snapshot.hintOpen,
				glossaryOpen: snapshot.glossaryOpen,
				glossary: this.#lesson.glossary,
			},
		});
	}
}
