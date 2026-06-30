// @MX:NOTE: Content guard enforces the tutorial rule that learner screens never show code.
const DEFAULT_LEARNER_FIELDS = new Set([
	"title",
	"label",
	"name",
	"responsibility",
	"outputLabel",
	"missionTitle",
	"promptLine",
	"feedbackLine",
	"hintTitle",
	"glossaryUnlockLabel",
	"resultCaption",
	"sourceLabel",
	"bundleLabel",
	"resultLabel",
	"conceptFocus",
]);

const DEFAULT_REJECT_PATTERNS = [
	/```/,
	/<\/?[a-z][\s\S]*>/i,
	/\b(const|let|var|function|class|return|import|export|await|async|new)\b/,
	/\b(console|document|window|querySelector|addEventListener|npm|git|test|expect|gsap|timeline)\b/i,
	/[{};]|=>|===|!==|\.\w+\(/,
	/^\s*[+-]\s+\S+/,
];

export class ContentSafetyGuard {
	#learnerFieldSource;
	#rejectPatternSource;
	#learnerFields = null;
	#rejectPatterns = null;

	constructor({
		learnerFields = DEFAULT_LEARNER_FIELDS,
		rejectPatterns = DEFAULT_REJECT_PATTERNS,
	} = {}) {
		this.#learnerFieldSource = learnerFields;
		this.#rejectPatternSource = rejectPatterns;
	}

	async init(signal) {
		if (signal?.aborted) {
			throw new DOMException("Content safety init aborted", "AbortError");
		}
		this.#initialize();
		return this;
	}

	validateAll(content) {
		this.#ensureReady();
		const violations = [];
		this.#walk(content, [], violations);

		return {
			passed: violations.length === 0,
			ok: violations.length === 0,
			violations,
		};
	}

	assertSafeText(value, field = "unknown") {
		this.#ensureReady();
		if (!this.isLearnerField(field) || typeof value !== "string") {
			return;
		}

		for (const pattern of this.#rejectPatterns) {
			if (pattern.test(value)) {
				throw new Error(`Unsafe learner-facing content in "${field}"`);
			}
		}
	}

	isLearnerField(field) {
		this.#ensureReady();
		return this.#learnerFields.has(field);
	}

	assertSafeContent(content) {
		this.#ensureReady();
		const report = this.validateAll(content);
		if (!report.ok) {
			const [first] = report.violations;
			throw new Error(
				`Unsafe learner-facing content at ${first.path}: ${first.reason}`,
			);
		}
		return report;
	}

	#ensureReady() {
		if (!this.#learnerFields || !this.#rejectPatterns) {
			this.#initialize();
		}
	}

	#initialize() {
		this.#learnerFields = new Set(this.#learnerFieldSource);
		this.#rejectPatterns = [...this.#rejectPatternSource];
	}

	#walk(value, path, violations) {
		if (Array.isArray(value)) {
			value.forEach((item, index) => {
				this.#walk(item, [...path, index], violations);
			});
			return;
		}

		if (!value || typeof value !== "object") {
			return;
		}

		for (const [key, child] of Object.entries(value)) {
			const nextPath = [...path, key];
			if (this.isLearnerField(key) && typeof child === "string") {
				try {
					this.assertSafeText(child, key);
				} catch (error) {
					violations.push({
						path: nextPath.join("."),
						reason: error.message,
					});
				}
			}
			this.#walk(child, nextPath, violations);
		}
	}
}
