// @MX:NOTE: Hidden validation catalog records behavioral checks without exposing code snippets.
export class HiddenValidationCatalog {
	#categorySource;
	#categories = null;

	constructor({ categories = defaultValidationCategories } = {}) {
		this.#categorySource = categories;
	}

	async init(signal) {
		if (signal?.aborted) {
			throw new DOMException("Hidden validation init aborted", "AbortError");
		}
		this.#initialize();
		return this;
	}

	runChecks(state, categories = null, mission = null) {
		this.#ensureReady();
		const categoryIds = categories ?? [...this.#categories.keys()];
		return categoryIds.map((categoryId) =>
			this.#runCategory(categoryId, state, mission),
		);
	}

	getCategory(id) {
		this.#ensureReady();
		const category = this.#categories.get(id);
		if (!category) {
			throw new Error(`Unknown hidden validation category: ${id}`);
		}
		return category;
	}

	listCategories() {
		this.#ensureReady();
		return [...this.#categories.values()];
	}

	#ensureReady() {
		if (!this.#categories) {
			this.#initialize();
		}
	}

	#initialize() {
		this.#categories = new Map(
			this.#categorySource.map((category) => [category.id, category]),
		);
	}

	#runCategory(categoryId, state, mission) {
		const category = this.getCategory(categoryId);
		const requiredTokenIds = mission?.requiredTokenIds ?? [];
		const placements = state.placements ?? {};
		const placedRequired = requiredTokenIds.filter((tokenId) =>
			Boolean(placements[tokenId]),
		);

		const passed =
			{
				structure: this.#hasPrepareAndApplyZones(mission),
				responsibilitySplit: this.#requiredTokensInAllowedZones(
					mission,
					placements,
				),
				handoffCompleteness:
					requiredTokenIds.length === 0 ||
					placedRequired.length === requiredTokenIds.length,
				behaviorPreservation:
					state.resultState === "complete" || Boolean(mission?.resultInvariant),
			}[categoryId] ?? false;

		return {
			passed,
			categoryId,
			messageKey: category.learnerMessageKey,
			affectedIds: passed ? [] : category.affectedIds,
			scoreDelta: passed ? category.scoreDelta : 0,
		};
	}

	#hasPrepareAndApplyZones(mission) {
		const kinds = new Set((mission?.zones ?? []).map((zone) => zone.kind));
		return kinds.has("prepare") && kinds.has("apply");
	}

	#requiredTokensInAllowedZones(mission, placements) {
		if (!mission) {
			return false;
		}
		const tokenIndex = new Map(
			mission.tokens.map((token) => [token.id, token]),
		);
		return (mission.requiredTokenIds ?? []).every((tokenId) => {
			const token = tokenIndex.get(tokenId);
			return token?.acceptableZones?.includes(placements[tokenId]);
		});
	}
}

export const defaultValidationCategories = [
	{
		id: "structure",
		checkIds: ["prepare-zone", "apply-zone"],
		hiddenKey: "structure",
		learnerMessageKey: "feedback.structure",
		affectedIds: ["prepare-slots", "apply-slots"],
		scoreDelta: 1,
	},
	{
		id: "responsibilitySplit",
		checkIds: ["role-zone-match"],
		hiddenKey: "responsibilitySplit",
		learnerMessageKey: "feedback.responsibility",
		affectedIds: ["prepare-slots", "apply-slots"],
		scoreDelta: 2,
	},
	{
		id: "handoffCompleteness",
		checkIds: ["required-token-count"],
		hiddenKey: "handoffCompleteness",
		learnerMessageKey: "feedback.handoff",
		affectedIds: ["bundle-object"],
		scoreDelta: 2,
	},
	{
		id: "behaviorPreservation",
		checkIds: ["result-stable"],
		hiddenKey: "behaviorPreservation",
		learnerMessageKey: "feedback.preserved",
		affectedIds: ["result-preview"],
		scoreDelta: 2,
	},
];
