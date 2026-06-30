// @MX:NOTE: Mission engine applies pure role-placement rules before UI feedback is rendered.
import { PhaseRuleSet } from "./PhaseRuleSet.js";

export class MissionEngine {
	#registry;
	#validationCatalog;
	#phaseRuleSet;

	constructor({
		registry,
		validationCatalog,
		hiddenValidationCatalog,
		phaseRuleSet,
	} = {}) {
		this.#registry = registry;
		this.#validationCatalog = validationCatalog ?? hiddenValidationCatalog;
		this.#phaseRuleSet = phaseRuleSet;
	}

	#normalizeMovePayload(event) {
		const payload = event?.payload ?? event ?? {};
		return {
			...payload,
			tokenId: payload.tokenId ?? payload.cardId,
			toZoneId: payload.toZoneId ?? payload.targetZoneId ?? payload.zone,
		};
	}

	evaluateMove(state, event) {
		const payload = this.#normalizeMovePayload(event);
		const { tokenId, toZoneId } = payload;
		const mission = this.#resolveMission(state, payload.missionId);
		const token = mission.tokens.find((candidate) => candidate.id === tokenId);
		const ruleSet = this.#phaseRuleSet ?? new PhaseRuleSet({ mission });
		const zone = ruleSet.getZone?.(toZoneId) ?? toZoneId;
		const passed = ruleSet.canAccept(token, zone);

		return {
			passed,
			messageKey: passed
				? "feedback.move.accepted"
				: "feedback.invalidRoleForZone.prepare",
			affectedIds: [tokenId, toZoneId].filter(Boolean),
			scoreDelta: passed ? 1 : 0,
		};
	}

	evaluateCompletion(state) {
		const mission = this.#resolveMission(state);
		const results = this.#validationCatalog.runChecks(
			state,
			mission.validationCategories,
			mission,
		);
		const passed = results.every((result) => result.passed);
		return {
			passed,
			messageKey: passed
				? "feedback.unit.complete"
				: "feedback.unit.incomplete",
			affectedIds: results.flatMap((result) => result.affectedIds),
			scoreDelta: results.reduce((sum, result) => sum + result.scoreDelta, 0),
			results,
		};
	}

	createHandoff(state) {
		const mission = this.#resolveMission(state);
		const placements = state.placements ?? {};
		const requiredTokenIds = this.#getRequiredTokenIds(mission);
		const fieldTokenIds = requiredTokenIds.filter((tokenId) =>
			Boolean(placements[tokenId]),
		);
		const fields = fieldTokenIds.map((tokenId) => {
			const token = mission.tokens.find(
				(candidate) => candidate.id === tokenId,
			);
			return token?.id ?? tokenId;
		});

		return {
			id: `${mission.id}-handoff`,
			fields,
			completeness:
				requiredTokenIds.length === 0
					? 1
					: fieldTokenIds.length / requiredTokenIds.length,
			sourcePhaseId: "prepare",
			targetPhaseId: "apply",
		};
	}

	applyEvent(state, event) {
		const next = JSON.parse(JSON.stringify(state));
		if (event.type === "card:move") {
			const payload = this.#normalizeMovePayload(event);
			const result = this.evaluateMove(state, { ...event, payload });
			next.checks[payload.tokenId] = result;
			if (result.passed) {
				next.placements[payload.tokenId] = payload.toZoneId;
			}
		}
		if (event.type === "handoff:create") {
			next.handoff = this.createHandoff(state);
			next.intermediatePayload = next.handoff;
			next.handoffPathState = "ready";
		}
		return next;
	}

	#resolveMission(state, missionId = null) {
		const id = missionId ?? state.currentMissionId;
		if (this.#registry && id) {
			return this.#registry.getMission(id);
		}
		if (this.#registry) {
			return this.#registry.getDefaultMission();
		}
		const cards = state.cards ?? [];
		return {
			id: id ?? state.lessonId ?? "inline-mission",
			tokens: state.tokens ? Object.values(state.tokens) : cards,
			cards,
			phases: state.phases ?? [],
			zones:
				state.zones ??
				(state.phases ?? []).map((phase) => ({
					id: phase.id,
					kind: phase.id,
					label: phase.name ?? phase.id,
				})),
		};
	}

	#getRequiredTokenIds(mission) {
		if (mission.requiredTokenIds) {
			return mission.requiredTokenIds;
		}
		return (mission.cards ?? mission.tokens ?? [])
			.filter((card) => card.role === "prepare")
			.map((card) => card.id);
	}
}
