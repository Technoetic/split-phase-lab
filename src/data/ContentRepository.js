// @MX:NOTE: Content repository validates catalog access before runtime state consumes it.
import { analogies } from "./content/analogies.js";
import { lessonManifest, lessonUnits } from "./content/lessonManifest.js";
import { missions } from "./content/missions.js";

export class ContentRepository {
	#safetyGuard;
	#decisionCatalog;
	#content = null;
	#missionIndex = new Map();
	#unitIndex = new Map();
	#analogyIndex = new Map();

	constructor({ safetyGuard, decisionCatalog, contentModules } = {}) {
		this.#safetyGuard = safetyGuard;
		this.#decisionCatalog = decisionCatalog;
		this.#content = contentModules ?? null;
	}

	async init(signal) {
		this.#throwIfAborted(signal);
		const content = this.#content ?? {
			lessonManifest,
			lessonUnits,
			missions,
			analogies,
		};
		this.#safetyGuard?.assertSafeContent(content);

		this.#content = deepFreeze(cloneSerializable(content));
		this.#missionIndex = new Map(
			this.#content.missions.map((mission) => [mission.id, mission]),
		);
		this.#unitIndex = new Map(
			this.#content.lessonUnits.map((unit) => [unit.id, unit]),
		);
		this.#analogyIndex = new Map(
			this.#content.analogies.map((analogy) => [analogy.id, analogy]),
		);
		return this;
	}

	getManifest() {
		this.#assertReady();
		return this.#content.lessonManifest;
	}

	getUnits() {
		this.#assertReady();
		return this.#content.lessonUnits;
	}

	getUnit(id) {
		this.#assertReady();
		return this.#unitIndex.get(id) ?? null;
	}

	getMissions() {
		this.#assertReady();
		return this.#content.missions;
	}

	getMission(id) {
		this.#assertReady();
		return this.#missionIndex.get(id) ?? null;
	}

	getCopySlots(missionId) {
		const mission = this.getMission(missionId);
		return mission?.copy ?? null;
	}

	getAnalogy(id) {
		this.#assertReady();
		return this.#analogyIndex.get(id) ?? null;
	}

	getDesignDecisions() {
		return this.#decisionCatalog?.listAxes() ?? [];
	}

	#assertReady() {
		if (!this.#content) {
			throw new Error(
				"ContentRepository.init() must be awaited before reading content.",
			);
		}
	}

	#throwIfAborted(signal) {
		if (signal?.aborted) {
			throw new DOMException(
				"Content repository initialization aborted",
				"AbortError",
			);
		}
	}
}

function cloneSerializable(value) {
	return JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
	if (!value || typeof value !== "object") {
		return value;
	}

	Object.freeze(value);
	for (const child of Object.values(value)) {
		deepFreeze(child);
	}
	return value;
}
