import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClickPlacementAdapter } from "../interaction/ClickPlacementAdapter.js";
import { DragInteractionAdapter } from "../interaction/DragInteractionAdapter.js";
import { KeyboardInteractionAdapter } from "../interaction/KeyboardInteractionAdapter.js";
import { PointerInteractionAdapter } from "../interaction/PointerInteractionAdapter.js";
import { TokenInteractionController } from "../interaction/TokenInteractionController.js";

vi.mock("../interaction/emitSafely.js", () => ({
	emitSafely: vi.fn(),
}));

import { emitSafely } from "../interaction/emitSafely.js";
import { LayoutController } from "../interaction/LayoutController.js";

const createEventRoot = () => {
	const listeners = new Map();
	return {
		addEventListener: (type, handler, options = {}) => {
			const entries = listeners.get(type) || [];
			const entry = { handler, signal: options.signal ?? null };
			listeners.set(type, [...entries, entry]);

			options.signal?.addEventListener("abort", () => {
				const nextEntries = (listeners.get(type) || []).filter(
					(item) => item.handler !== handler,
				);
				listeners.set(type, nextEntries);
			});
		},
		removeEventListener: (type, handler) => {
			const nextEntries = (listeners.get(type) || []).filter(
				(item) => item.handler !== handler,
			);
			listeners.set(type, nextEntries);
		},
		dispatch: (type, event) => {
			for (const { handler } of listeners.get(type) || []) {
				handler(event);
			}
		},
		listeners,
	};
};

const createWindowStub = (initialWidth) => {
	const store = { dispatch: vi.fn() };
	const listeners = new Map();
	return {
		store,
		innerWidth: initialWidth,
		addEventListener: vi.fn((type, handler, options = {}) => {
			if (type !== "resize") return;
			listeners.set(handler, { handler, active: true });
			options.signal?.addEventListener("abort", () => {
				const entry = listeners.get(handler);
				if (entry) entry.active = false;
			});
		}),
		dispatchResize() {
			for (const { handler, active } of listeners.values()) {
				if (active) {
					handler();
				}
			}
		},
	};
};

const createClosestTarget = (node) => ({
	closest: vi.fn(() => node),
});

const createDatasetTarget = (dataset) => createClosestTarget({ dataset });

describe("interaction adapters", () => {
	beforeEach(() => {
		emitSafely.mockReset();
		globalThis.CSS = { escape: vi.fn((value) => `${value}`) };
	});

	afterEach(() => {
		delete globalThis.CSS;
	});

	it("registers token listeners and routes click/keyboard/input events", () => {
		const root = createEventRoot();
		const eventBus = { emit: vi.fn() };
		const controller = new TokenInteractionController({ eventBus });

		controller.bind(root);
		const clickTarget = createDatasetTarget({
			intent: "card:select",
			tokenId: "card-a",
		});
		root.dispatch("click", { target: clickTarget });

		const enterKeyTarget = createDatasetTarget({ intent: "unit:replay" });
		const enterEvent = {
			target: enterKeyTarget,
			key: "Enter",
			preventDefault: vi.fn(),
		};
		root.dispatch("keydown", enterEvent);
		const spaceEvent = {
			target: createDatasetTarget({ intent: "hint:toggle" }),
			key: " ",
			preventDefault: vi.fn(),
		};
		root.dispatch("keydown", spaceEvent);

		const ignoredKeyTarget = createDatasetTarget({ intent: "hint:toggle" });
		root.dispatch("keydown", { target: ignoredKeyTarget, key: "Escape" });

		const inputTarget = createClosestTarget({
			dataset: { inputIntent: "token-input" },
			value: "v1",
		});
		root.dispatch("input", { target: inputTarget });
		root.dispatch("change", { target: inputTarget });

		expect(emitSafely).toHaveBeenCalledTimes(5);
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"card:select",
			{ tokenId: "card-a" },
			"token-control",
		);
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"unit:replay",
			{},
			"token-control",
		);
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"hint:toggle",
			{},
			"token-control",
		);
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"token-input",
			{ value: "v1" },
			"token-input",
		);
		expect(emitSafely).toHaveBeenNthCalledWith(
			4,
			eventBus,
			"token-input",
			{ value: "v1" },
			"token-input",
		);
		expect(emitSafely).toHaveBeenNthCalledWith(
			5,
			eventBus,
			"token-input",
			{ value: "v1" },
			"token-input",
		);

		const selected = { focus: vi.fn() };
		root.querySelector = vi.fn(() => selected);
		controller.focusToken("abc");
		expect(root.querySelector).toHaveBeenCalledWith('[data-token-id="abc"]');
		expect(selected.focus).toHaveBeenCalled();

		root.querySelector = vi.fn(() => null);
		expect(() => controller.focusToken("abc")).not.toThrow();
		expect(root.querySelector).toHaveBeenCalledWith('[data-token-id="abc"]');

		controller.unbind();
		root.dispatch("click", { target: clickTarget });
		root.dispatch("keydown", enterEvent);
		root.dispatch("input", { target: inputTarget });
		root.dispatch("change", { target: inputTarget });
		expect(emitSafely).toHaveBeenCalledTimes(5);
	});

	it("routes click placement control intents", () => {
		const root = createEventRoot();
		const eventBus = { emit: vi.fn() };
		const interpreter = {
			interpretControl: vi.fn(() => ({
				type: "card:move",
				payload: { ok: true },
			})),
		};
		const adapter = new ClickPlacementAdapter({
			root,
			interpreter,
			eventBus,
		});

		adapter.bind();
		root.dispatch("click", {
			target: createDatasetTarget({ action: "move-card", cardId: "c1" }),
		});

		expect(interpreter.interpretControl).toHaveBeenCalledWith({
			action: "move-card",
			cardId: "c1",
			zoneId: undefined,
			missionId: undefined,
			unitId: undefined,
			phaseId: undefined,
		});
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"card:move",
			{ ok: true },
			"click-placement",
		);

		adapter.unbind();
		root.dispatch("click", {
			target: createDatasetTarget({ action: "move-card", cardId: "c2" }),
		});
		expect(emitSafely).toHaveBeenCalledTimes(1);
	});

	it("routes keyboard control intents with enter/space handling", () => {
		const root = createEventRoot();
		const eventBus = { emit: vi.fn() };
		const interpreter = {
			interpretControl: vi.fn(() => ({
				type: "card:move",
				payload: { ok: true },
			})),
		};
		const adapter = new KeyboardInteractionAdapter({
			root,
			interpreter,
			eventBus,
		});

		const preventDefault = vi.fn();
		adapter.bind();
		root.dispatch("keydown", {
			target: createDatasetTarget({
				action: "card:move",
				cardId: "card-b",
				zoneId: "prepare",
				missionId: "m1",
			}),
			key: " ",
			preventDefault,
		});

		expect(interpreter.interpretControl).toHaveBeenCalledWith({
			action: "card:move",
			cardId: "card-b",
			zoneId: "prepare",
			missionId: "m1",
			unitId: undefined,
		});
		expect(preventDefault).toHaveBeenCalled();
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"card:move",
			{ ok: true },
			"keyboard-interaction",
		);

		adapter.unbind();
		root.dispatch("keydown", {
			target: createDatasetTarget({ action: "card:move" }),
			key: " ",
			preventDefault: vi.fn(),
		});
		expect(emitSafely).toHaveBeenCalledTimes(1);
	});

	it("interprets pointer selection intent", () => {
		const root = createEventRoot();
		const eventBus = { emit: vi.fn() };
		const interpreter = {
			interpretPointer: vi.fn(() => ({
				type: "card:select",
				payload: { id: "card-c" },
			})),
		};
		const adapter = new PointerInteractionAdapter({
			root,
			interpreter,
			eventBus,
		});

		adapter.bind();
		root.dispatch("pointerdown", {
			target: createDatasetTarget({ cardId: "card-c" }),
		});

		expect(interpreter.interpretPointer).toHaveBeenCalledWith({
			type: "pointer:select",
			cardId: "card-c",
		});
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"card:select",
			{ id: "card-c" },
			"pointer-interaction",
		);
	});

	it("supports drag start/over/drop lifecycle", () => {
		const root = createEventRoot();
		const eventBus = { emit: vi.fn() };
		const interpreter = {
			interpretControl: vi.fn(() => ({
				type: "card:move",
				payload: { ok: true },
			})),
		};
		const adapter = new DragInteractionAdapter({
			root,
			interpreter,
			eventBus,
		});

		adapter.bind();

		const transfer = {
			setData: vi.fn(),
			getData: vi.fn(() => "from-data"),
		};
		root.dispatch("dragstart", {
			target: createDatasetTarget({ cardId: "card-drag" }),
			dataTransfer: transfer,
		});
		expect(transfer.setData).toHaveBeenCalledWith("text/plain", "card-drag");

		const overEvent = {
			target: createDatasetTarget({ zoneId: "apply" }),
			preventDefault: vi.fn(),
		};
		root.dispatch("dragover", overEvent);
		expect(overEvent.preventDefault).toHaveBeenCalled();

		const dropEvent = {
			target: createDatasetTarget({ zoneId: "apply" }),
			dataTransfer: transfer,
			preventDefault: vi.fn(),
		};
		root.dispatch("drop", dropEvent);
		expect(interpreter.interpretControl).toHaveBeenCalledWith({
			action: "move-card",
			cardId: "card-drag",
			zoneId: "apply",
		});
		expect(emitSafely).toHaveBeenCalledWith(
			eventBus,
			"card:move",
			{ ok: true },
			"drag-interaction",
		);
	});

	it("wires and drops when zone/drag source are missing by no-op", () => {
		const root = createEventRoot();
		const eventBus = { emit: vi.fn() };
		const adapter = new DragInteractionAdapter({
			root,
			interpreter: { interpretControl: vi.fn() },
			eventBus,
		});
		adapter.bind();

		const noZoneEvent = {
			target: { closest: vi.fn(() => null) },
			dataTransfer: { getData: vi.fn(() => "stored") },
			preventDefault: vi.fn(),
		};
		root.dispatch("drop", noZoneEvent);
		expect(emitSafely).not.toHaveBeenCalled();
	});
});

describe("LayoutController", () => {
	it("dispatches layout mode on init and reacts to resize", () => {
		const window = createWindowStub(500);
		const store = { dispatch: vi.fn() };
		const controller = new LayoutController({ window, store });
		const abortController = new AbortController();

		controller.init(abortController.signal);
		expect(store.dispatch).toHaveBeenCalledWith({
			type: "layout:change",
			mode: "mobile",
		});
		expect(window.innerWidth).toBe(500);
		window.innerWidth = 1000;
		window.dispatchResize();
		expect(store.dispatch).toHaveBeenNthCalledWith(2, {
			type: "layout:change",
			mode: "tablet",
		});

		abortController.abort();
		window.innerWidth = 1600;
		window.dispatchResize();
		expect(store.dispatch).not.toHaveBeenCalledWith({
			type: "layout:change",
			mode: "desktop",
		});
	});

	it("explicit resize handler writes current mode", () => {
		const window = createWindowStub(1400);
		const store = { dispatch: vi.fn() };
		const controller = new LayoutController({ window, store });

		expect(controller.getMode()).toBe("desktop");
		controller.handleResize();
		expect(store.dispatch).toHaveBeenCalledWith({
			type: "layout:change",
			mode: "desktop",
		});
	});
});
