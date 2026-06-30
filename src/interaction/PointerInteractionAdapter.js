// @MX:NOTE PointerInteractionAdapter provides a small shared layer for pointer-based enhancements.

import { emitSafely } from "./emitSafely.js";

export class PointerInteractionAdapter {
	constructor({ root, interpreter, eventBus }) {
		this.root = root;
		this.interpreter = interpreter;
		this.eventBus = eventBus;
	}

	bind() {
		this.root.addEventListener("pointerdown", this.#handlePointerDown, {
			passive: true,
		});
	}

	unbind() {
		this.root.removeEventListener("pointerdown", this.#handlePointerDown);
	}

	#handlePointerDown = (event) => {
		const target = event.target.closest?.("[data-card-id]");
		if (!target) {
			return;
		}

		const interpreted = this.interpreter.interpretPointer({
			type: "pointer:select",
			cardId: target.dataset.cardId,
		});

		if (interpreted) {
			emitSafely(
				this.eventBus,
				interpreted.type,
				interpreted.payload,
				"pointer-interaction",
			);
		}
	};
}
