// @MX:NOTE: Lesson registry resolves manifest units into immutable runtime lesson data.
export class LessonRegistry {
	#repository;
	#missionIndex = new Map();
	#unitIndex = new Map();
	#routeIndex = new Map();
	#manifest = null;

	constructor({ repository } = {}) {
		this.#repository = repository;
	}

	async init(signal) {
		if (signal?.aborted) {
			throw new DOMException(
				"Lesson registry initialization aborted",
				"AbortError",
			);
		}

		this.#manifest = this.#repository.getManifest();
		this.#missionIndex = new Map(
			this.#repository.getMissions().map((mission) => [mission.id, mission]),
		);
		this.#unitIndex = new Map(
			this.#repository.getUnits().map((unit) => [unit.id, unit]),
		);
		this.#routeIndex = new Map(
			this.#repository.getMissions().map((mission) => [
				mission.routeKey,
				{
					routeKey: mission.routeKey,
					missionId: mission.id,
					unitId: this.#findUnitIdForMission(mission.id),
				},
			]),
		);
		this.#routeIndex.set(this.#manifest.routeKey, {
			routeKey: this.#manifest.routeKey,
			missionId: this.getDefaultMission().id,
			unitId: this.#manifest.defaultUnitId,
		});
		return this;
	}

	getManifest() {
		this.#assertReady();
		return this.#manifest;
	}

	getMissions() {
		this.#assertReady();
		return [...this.#missionIndex.values()];
	}

	getMission(id) {
		this.#assertReady();
		const mission = this.#missionIndex.get(id);
		if (!mission) {
			throw new Error(`Unknown mission: ${id}`);
		}
		return mission;
	}

	getUnit(id) {
		this.#assertReady();
		const unit = this.#unitIndex.get(id);
		if (!unit) {
			throw new Error(`Unknown lesson unit: ${id}`);
		}
		return unit;
	}

	getDefaultMission() {
		this.#assertReady();
		const defaultUnit = this.getUnit(this.#manifest.defaultUnitId);
		return this.getMission(defaultUnit.missionId);
	}

	resolveRoute(routeKey) {
		this.#assertReady();
		return (
			this.#routeIndex.get(routeKey) ??
			this.#routeIndex.get(this.#manifest.routeKey)
		);
	}

	#findUnitIdForMission(missionId) {
		return (
			[...this.#unitIndex.values()].find((unit) => unit.missionId === missionId)
				?.id ?? null
		);
	}

	#assertReady() {
		if (!this.#manifest) {
			throw new Error(
				"LessonRegistry.init() must be awaited before resolving lessons.",
			);
		}
	}
}
