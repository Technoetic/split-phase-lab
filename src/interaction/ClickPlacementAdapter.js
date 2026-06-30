// @MX:NOTE ClickPlacementAdapter is the baseline interaction path for every core concept.

import { emitSafely } from "./emitSafely.js";

export class ClickPlacementAdapter {
	constructor({ root, interpreter, eventBus }) {
		this.root = root;
		this.interpreter = interpreter;
		this.eventBus = eventBus;
	}

	bind() {
		this.root.addEventListener("click", this.#handleClick);
	}

	unbind() {
		this.root.removeEventListener("click", this.#handleClick);
	}

	#handleClick = (event) => {
		const actionElement = event.target.closest?.("[data-action]");
		if (!actionElement) {
			return;
		}

		const interpreted = this.interpreter.interpretControl({
			action: actionElement.dataset.action,
			cardId: actionElement.dataset.cardId,
			zoneId: actionElement.dataset.zoneId,
			missionId: actionElement.dataset.missionId,
			unitId: actionElement.dataset.unitId,
			phaseId: actionElement.dataset.phaseId,
		});

		if (interpreted) {
			emitSafely(
				this.eventBus,
				interpreted.type,
				interpreted.payload,
				"click-placement",
			);
		}
	};
}
