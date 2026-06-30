// @MX:NOTE DragInteractionAdapter is progressive enhancement; click placement remains complete without it.

import { emitSafely } from "./emitSafely.js";

export class DragInteractionAdapter {
	constructor({ root, interpreter, eventBus }) {
		this.root = root;
		this.interpreter = interpreter;
		this.eventBus = eventBus;
		this.draggedCardId = null;
	}

	bind() {
		this.root.addEventListener("dragstart", this.#handleDragStart);
		this.root.addEventListener("dragover", this.#handleDragOver);
		this.root.addEventListener("drop", this.#handleDrop);
	}

	unbind() {
		this.root.removeEventListener("dragstart", this.#handleDragStart);
		this.root.removeEventListener("dragover", this.#handleDragOver);
		this.root.removeEventListener("drop", this.#handleDrop);
	}

	#handleDragStart = (event) => {
		const token = event.target.closest?.("[data-card-id]");
		this.draggedCardId = token?.dataset.cardId ?? null;
		event.dataTransfer?.setData("text/plain", this.draggedCardId ?? "");
	};

	#handleDragOver = (event) => {
		if (event.target.closest?.("[data-zone-id]")) {
			event.preventDefault();
		}
	};

	#handleDrop = (event) => {
		const zone = event.target.closest?.("[data-zone-id]");
		const cardId =
			this.draggedCardId || event.dataTransfer?.getData("text/plain");
		if (!zone || !cardId) {
			return;
		}

		event.preventDefault();
		const interpreted = this.interpreter.interpretControl({
			action: "move-card",
			cardId,
			zoneId: zone.dataset.zoneId,
		});

		if (interpreted) {
			emitSafely(
				this.eventBus,
				interpreted.type,
				interpreted.payload,
				"drag-interaction",
			);
		}
		this.draggedCardId = null;
	};
}
