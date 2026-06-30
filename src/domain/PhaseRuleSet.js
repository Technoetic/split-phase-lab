// @MX:NOTE: Phase rule set keeps acceptable zones and phase metadata queryable by adapters.
export class PhaseRuleSet {
	#mission;
	#phaseIndex = null;
	#zoneIndex = null;

	constructor({ mission } = {}) {
		this.#mission = mission;
	}

	async init(signal) {
		if (signal?.aborted) {
			throw new DOMException("Phase rule init aborted", "AbortError");
		}
		this.#initialize();
		return this;
	}

	canAccept(card, zone) {
		this.#ensureReady();
		const resolvedZone =
			typeof zone === "string" ? this.#zoneIndex.get(zone) : zone;
		if (!card || !resolvedZone) {
			return false;
		}
		if (card.acceptableZones?.includes(resolvedZone.id)) {
			return true;
		}
		if (resolvedZone.kind === "prepare") {
			return card.role === "prepare";
		}
		if (resolvedZone.kind === "apply") {
			return card.role === "apply";
		}
		return resolvedZone.kind === "tray";
	}

	getAllowedRoles(phaseId) {
		this.#ensureReady();
		return [...(this.#phaseIndex.get(phaseId)?.acceptsRoles ?? [])];
	}

	getNextPhase(phaseId) {
		this.#ensureReady();
		const phases = [...this.#phaseIndex.values()];
		const currentIndex = phases.findIndex((phase) => phase.id === phaseId);
		return phases[currentIndex + 1] ?? null;
	}

	getZone(zoneId) {
		this.#ensureReady();
		return this.#zoneIndex.get(zoneId) ?? null;
	}

	#ensureReady() {
		if (!this.#phaseIndex || !this.#zoneIndex) {
			this.#initialize();
		}
	}

	#initialize() {
		this.#phaseIndex = new Map(
			(this.#mission?.phases ?? []).map((phase) => [phase.id, phase]),
		);
		this.#zoneIndex = new Map(
			(this.#mission?.zones ?? []).map((zone) => [zone.id, zone]),
		);
	}
}
