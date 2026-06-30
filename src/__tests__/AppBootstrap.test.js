import { beforeEach, describe, expect, it, vi } from "vitest";

const fixture = {
	lessonRepository: {
		init: vi.fn(),
		getLesson: vi.fn(),
	},
	store: null,
	bus: null,
	shellView: null,
	renderer: null,
	scheduler: null,
	interaction: null,
	layout: null,
	motion: null,
};

vi.mock("../data/runtimeLesson.js", () => ({
	RuntimeLessonRepository: vi.fn(
		class {
			constructor() {
				this.init = fixture.lessonRepository.init;
				this.getLesson = fixture.lessonRepository.getLesson;
			}
		},
	),
}));

vi.mock("../core/RuntimeStateStore.js", () => ({
	RuntimeStateStore: vi.fn(function ({ reducer }) {
		this.reducer = reducer;
		this.init = vi.fn(async () => undefined);
		this.dispatch = vi.fn();
		fixture.store = this;
	}),
}));

vi.mock("../core/RuntimeEventBus.js", () => ({
	RuntimeEventBus: vi.fn(function () {
		const handlers = new Map();
		this.init = vi.fn(async () => undefined);
		this.clear = vi.fn();
		this.on = vi.fn((type, handler) => {
			handlers.set(type, handler);
			const unsubscribe = vi.fn(() => {
				handlers.delete(type);
			});
			return unsubscribe;
		});
		this.__handlers = handlers;
		this.__unsubscribeCount = 0;
		this.emit = vi.fn(async () => undefined);
		fixture.bus = this;
	}),
}));

vi.mock("../core/RendererBoundary.js", () => ({
	RendererBoundary: vi.fn(function ({ shellView, lesson }) {
		this.shellView = shellView;
		this.lesson = lesson;
		this.render = vi.fn();
		fixture.renderer = this;
	}),
}));

vi.mock("../core/RenderScheduler.js", () => ({
	RenderScheduler: vi.fn(function () {
		this.init = vi.fn(async () => undefined);
		this.flushNow = vi.fn();
		this.destroy = vi.fn();
		fixture.scheduler = this;
	}),
}));

vi.mock("../core/runtimeState.js", () => ({
	createRuntimeReducer: vi.fn(() => ({})),
}));

vi.mock("../interaction/TokenInteractionController.js", () => ({
	TokenInteractionController: vi.fn(function ({ eventBus }) {
		this.eventBus = eventBus;
		this.init = vi.fn(async () => undefined);
		this.bind = vi.fn();
		this.unbind = vi.fn();
		fixture.interaction = this;
	}),
}));

vi.mock("../interaction/LayoutController.js", () => ({
	LayoutController: vi.fn(function ({ window, store }) {
		this.window = window;
		this.store = store;
		this.init = vi.fn(async () => undefined);
		this.destroy = vi.fn();
		fixture.layout = this;
	}),
}));

vi.mock("../motion/MotionDirector.js", () => ({
	MotionDirector: vi.fn(function ({ store }) {
		this.store = store;
		this.init = vi.fn(async () => undefined);
		this.runHandoff = vi.fn(async () => undefined);
		this.cancelAll = vi.fn();
		fixture.motion = this;
	}),
}));

vi.mock("../ui/AppShellView.js", () => ({
	AppShellView: vi.fn(function () {
		this.init = vi.fn(async () => undefined);
		this.render = vi.fn();
		this.destroy = vi.fn();
		fixture.shellView = this;
	}),
}));

import { AppBootstrap } from "../core/AppBootstrap.js";

describe("AppBootstrap", () => {
	beforeEach(() => {
		fixture.lessonRepository.init.mockReset().mockResolvedValue(undefined);
		fixture.lessonRepository.getLesson.mockReset().mockReturnValue({
			missions: [],
		});

		fixture.store = null;
		fixture.bus = null;
		fixture.shellView = null;
		fixture.renderer = null;
		fixture.scheduler = null;
		fixture.interaction = null;
		fixture.layout = null;
		fixture.motion = null;
	});

	it("initializes stack, wire-ups, and start route", async () => {
		const window = {};
		const document = {};
		const root = { id: "app-root" };

		const bootstrap = new AppBootstrap({
			document,
			window,
			root,
		});

		const signal = new AbortController().signal;
		await bootstrap.init(signal);

		expect(fixture.lessonRepository.init).toHaveBeenCalledWith(signal);
		expect(fixture.lessonRepository.getLesson).toHaveBeenCalled();
		expect(fixture.shellView.init).toHaveBeenCalledWith(root);
		expect(fixture.scheduler.init).toHaveBeenCalledWith(signal);
		expect(fixture.interaction.init).toHaveBeenCalledWith(signal);
		expect(fixture.layout.init).toHaveBeenCalledWith(signal);
		expect(fixture.motion.init).toHaveBeenCalledWith(signal);
		expect(fixture.interaction.bind).toHaveBeenCalledWith(root);

		// event wiring
		expect(fixture.bus.on).toHaveBeenCalledTimes(9);
		expect([...fixture.bus.__handlers.keys()]).toEqual([
			"card:select",
			"card:move",
			"bundle:rename",
			"bundle:readiness",
			"lesson:select",
			"unit:replay",
			"hint:toggle",
			"glossary:toggle",
			"handoff:send",
		]);

		fixture.store.dispatch = vi.fn();
		fixture.motion.runHandoff = vi.fn(async () => undefined);

		await fixture.bus.__handlers.get("card:select")({ tokenId: "token-1" });
		await fixture.bus.__handlers.get("handoff:send")({});

		expect(fixture.store.dispatch).toHaveBeenNthCalledWith(1, {
			type: "card:select",
			tokenId: "token-1",
		});
		expect(fixture.store.dispatch).toHaveBeenNthCalledWith(2, {
			type: "handoff:send",
		});
		expect(fixture.motion.runHandoff).toHaveBeenCalledTimes(1);

		bootstrap.start();
		expect(fixture.scheduler.flushNow).toHaveBeenCalledWith("start");
	});

	it("treats aborted handoff motion as cancellation instead of event failure", async () => {
		const bootstrap = new AppBootstrap({
			document: {},
			window: {},
			root: {},
		});
		await bootstrap.init(new AbortController().signal);
		fixture.motion.runHandoff = vi.fn(async () => {
			throw new DOMException("Handoff motion cancelled", "AbortError");
		});

		await expect(fixture.bus.__handlers.get("handoff:send")({})).resolves.toBe(
			undefined,
		);
		expect(fixture.store.dispatch).toHaveBeenCalledWith({
			type: "handoff:send",
		});
		expect(fixture.motion.runHandoff).toHaveBeenCalledTimes(1);
	});

	it("cancels pending handoff motion when resetting through replay or mission selection", async () => {
		const bootstrap = new AppBootstrap({
			document: {},
			window: {},
			root: {},
		});
		await bootstrap.init(new AbortController().signal);

		await fixture.bus.__handlers.get("unit:replay")({});
		await fixture.bus.__handlers.get("lesson:select")({ index: 1 });

		expect(fixture.motion.cancelAll).toHaveBeenCalledTimes(2);
		expect(fixture.store.dispatch).toHaveBeenNthCalledWith(1, {
			type: "unit:replay",
		});
		expect(fixture.store.dispatch).toHaveBeenNthCalledWith(2, {
			type: "lesson:select",
			index: 1,
		});
	});

	it("rethrows non-abort handoff failures for the event bus logger", async () => {
		const bootstrap = new AppBootstrap({
			document: {},
			window: {},
			root: {},
		});
		await bootstrap.init(new AbortController().signal);
		const error = new Error("motion failed");
		fixture.motion.runHandoff = vi.fn(async () => {
			throw error;
		});

		await expect(fixture.bus.__handlers.get("handoff:send")({})).rejects.toBe(
			error,
		);
	});

	it("destroys lifecycle artifacts and unregisters all event forwarding", async () => {
		const bootstrap = new AppBootstrap({
			document: {},
			window: {},
			root: {},
		});

		await bootstrap.init(new AbortController().signal);
		const unsubscribeSpies = fixture.bus.on.mock.results.map(
			(entry) => entry.value,
		);
		bootstrap.destroy();

		expect(fixture.interaction.unbind).toHaveBeenCalledTimes(1);
		expect(fixture.layout.destroy).toHaveBeenCalledTimes(1);
		expect(fixture.motion.cancelAll).toHaveBeenCalledTimes(1);
		expect(fixture.scheduler.destroy).toHaveBeenCalledTimes(1);
		expect(fixture.shellView.destroy).toHaveBeenCalledTimes(1);
		expect(fixture.bus.clear).toHaveBeenCalledTimes(1);
		expect(unsubscribeSpies).toHaveLength(9);
		unsubscribeSpies.forEach((unsubscribe) => {
			expect(unsubscribe).toHaveBeenCalledTimes(1);
		});
	});
});
