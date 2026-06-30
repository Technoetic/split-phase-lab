// @MX:NOTE StorageAdapter persists only serializable progress ids; play continues if storage is unavailable.

export class StorageAdapter {
	#key;
	#storage;
	#available = false;

	constructor({
		key = "split-phase-progress",
		storage = globalThis.localStorage,
	} = {}) {
		this.#key = key;
		this.#storage = storage;
	}

	async init() {
		try {
			const probe = `${this.#key}:probe`;
			this.#storage?.setItem(probe, "1");
			this.#storage?.removeItem(probe);
			this.#available = true;
		} catch {
			this.#available = false;
		}
	}

	load() {
		if (!this.#available) {
			return null;
		}

		try {
			const raw = this.#storage.getItem(this.#key);
			return raw ? JSON.parse(raw) : null;
		} catch {
			return null;
		}
	}

	save(snapshot) {
		if (!this.#available) {
			return;
		}

		const progressOnly = {
			currentMissionId: snapshot.currentMissionId,
			currentUnitId: snapshot.currentUnitId,
			progress: snapshot.progress,
			glossary: snapshot.glossary,
			unitHistory: snapshot.unitHistory,
		};

		try {
			this.#storage.setItem(this.#key, JSON.stringify(progressOnly));
		} catch {
			this.#available = false;
		}
	}

	clear() {
		try {
			this.#storage?.removeItem(this.#key);
		} catch {
			this.#available = false;
		}
	}

	get available() {
		return this.#available;
	}
}
