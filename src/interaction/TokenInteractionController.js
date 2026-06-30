// @MX:NOTE: Token interaction controller maps button and input intents to semantic events.
import { emitSafely } from "./emitSafely.js";

const CONTROL_PAYLOAD_FACTORIES = {
	"card:select": (dataset) => ({ tokenId: dataset.tokenId }),
	"card:move": (dataset) => ({ zone: dataset.zone }),
	"lesson:select": (dataset) => ({ index: Number(dataset.index) }),
	"handoff:send": () => ({}),
	"unit:replay": () => ({}),
	"hint:toggle": () => ({}),
	"glossary:toggle": () => ({}),
};

const emitTokenControl = (eventBus, intent, payload = {}) => {
	emitSafely(eventBus, intent, payload, "token-control");
};

export class TokenInteractionController {
	#eventBus;
	#root = null;
	#abort = null;

	constructor({ eventBus }) {
		this.#eventBus = eventBus;
	}

	async init() {}

	bind(root) {
		this.unbind();
		this.#root = root;
		this.#abort = new AbortController();
		root.addEventListener("click", this.#handleClick, {
			signal: this.#abort.signal,
		});
		root.addEventListener("keydown", this.#handleKeydown, {
			signal: this.#abort.signal,
		});
		root.addEventListener("input", this.#handleInput, {
			signal: this.#abort.signal,
		});
		root.addEventListener("change", this.#handleInput, {
			signal: this.#abort.signal,
		});
	}

	unbind() {
		this.#abort?.abort();
		this.#abort = null;
		this.#root = null;
	}

	focusToken(id) {
		this.#root?.querySelector(`[data-token-id="${CSS.escape(id)}"]`)?.focus();
	}

	#handleClick = (event) => {
		const control = event.target.closest("[data-intent]");
		if (!control) return;
		this.#emitControl(control);
	};

	#handleKeydown = (event) => {
		const control = event.target.closest("[data-intent]");
		if (!control) return;
		if (event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		this.#emitControl(control);
	};

	#handleInput = (event) => {
		const input = event.target.closest("[data-input-intent]");
		if (!input) return;
		emitSafely(
			this.#eventBus,
			input.dataset.inputIntent,
			{ value: input.value },
			"token-input",
		);
	};

	#emitControl(control) {
		const intent = control.dataset.intent;
		const payloadFactory = CONTROL_PAYLOAD_FACTORIES[intent];
		if (!payloadFactory) return;

		emitTokenControl(this.#eventBus, intent, payloadFactory(control.dataset));
	}
}
