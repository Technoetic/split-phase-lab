// @MX:NOTE KeyboardInteractionAdapter lets keyboard users perform the same semantic moves as click users.

import { emitSafely } from "./emitSafely.js";

export class KeyboardInteractionAdapter {
	constructor({ root, interpreter, eventBus }) {
		this.root = root;
		this.interpreter = interpreter;
		this.eventBus = eventBus;
	}

	bind() {
		this.root.addEventListener("keydown", this.#handleKeyDown);
	}

	unbind() {
		this.root.removeEventListener("keydown", this.#handleKeyDown);
	}

	#handleKeyDown = (event) => {
		const target = event.target.closest?.("[data-action]");
		if (!target || (event.key !== "Enter" && event.key !== " ")) {
			return;
		}

		const interpreted = this.interpreter.interpretControl({
			action: target.dataset.action,
			cardId: target.dataset.cardId,
			zoneId: target.dataset.zoneId,
			missionId: target.dataset.missionId,
		});

		if (interpreted) {
			event.preventDefault();
			emitSafely(
				this.eventBus,
				interpreted.type,
				interpreted.payload,
				"keyboard-interaction",
			);
		}
	};
}
