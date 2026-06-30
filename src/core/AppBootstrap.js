// @MX:NOTE: Runtime bootstrap owns wiring between state, rendering, motion, and DOM adapters.
import { RuntimeLessonRepository } from "../data/runtimeLesson.js";
import { LayoutController } from "../interaction/LayoutController.js";
import { TokenInteractionController } from "../interaction/TokenInteractionController.js";
import { MotionDirector } from "../motion/MotionDirector.js";
import { AppShellView } from "../ui/AppShellView.js";
import { RendererBoundary } from "./RendererBoundary.js";
import { RenderScheduler } from "./RenderScheduler.js";
import { RuntimeEventBus } from "./RuntimeEventBus.js";
import { RuntimeStateStore } from "./RuntimeStateStore.js";
import { createRuntimeReducer } from "./runtimeState.js";

export class AppBootstrap {
	#deps;
	#lessonRepository;
	#logger;
	#lesson = null;
	#store = null;
	#bus = null;
	#shellView = null;
	#renderer = null;
	#scheduler = null;
	#interaction = null;
	#layout = null;
	#motion = null;
	#unsubscribers = [];

	constructor({
		document,
		window,
		root,
		lessonRepository = new RuntimeLessonRepository(),
		logger = console,
	} = {}) {
		this.#deps = { document, window, root };
		this.#lessonRepository = lessonRepository;
		this.#logger = logger;
	}

	async init(signal) {
		await this.#lessonRepository.init(signal);
		this.#lesson = this.#lessonRepository.getLesson();

		this.#store = new RuntimeStateStore({
			reducer: createRuntimeReducer(this.#lesson),
		});
		this.#bus = new RuntimeEventBus({ logger: this.#logger });
		await Promise.all([this.#store.init(), this.#bus.init(signal)]);

		this.#shellView = new AppShellView({ document: this.#deps.document });
		await this.#shellView.init(this.#deps.root);

		this.#renderer = new RendererBoundary({
			shellView: this.#shellView,
			lesson: this.#lesson,
		});
		this.#scheduler = new RenderScheduler({
			store: this.#store,
			renderer: this.#renderer,
		});
		this.#interaction = new TokenInteractionController({ eventBus: this.#bus });
		this.#layout = new LayoutController({
			window: this.#deps.window,
			store: this.#store,
		});
		this.#motion = new MotionDirector({ store: this.#store });

		await Promise.all([
			this.#scheduler.init(signal),
			this.#interaction.init(signal),
			this.#layout.init(signal),
			this.#motion.init(signal),
		]);

		this.#wireEvents();
		this.#interaction.bind(this.#deps.root);
	}

	async start() {
		this.#scheduler.flushNow("start");
	}

	destroy() {
		for (const unsubscribe of this.#unsubscribers) unsubscribe();
		this.#unsubscribers = [];
		this.#interaction?.unbind();
		this.#layout?.destroy();
		this.#motion?.cancelAll();
		this.#scheduler?.destroy();
		this.#shellView?.destroy();
		this.#bus?.clear();
	}

	#wireEvents() {
		const forward = (type) => {
			this.#unsubscribers.push(
				this.#bus.on(type, (payload) =>
					this.#store.dispatch({ type, ...payload }),
				),
			);
		};
		["card:select", "card:move", "bundle:rename", "bundle:readiness"].forEach(
			forward,
		);
		const resetWithMotionCancel = (type) => {
			this.#unsubscribers.push(
				this.#bus.on(type, (payload) => {
					this.#motion.cancelAll();
					this.#store.dispatch({ type, ...payload });
				}),
			);
		};
		["lesson:select", "unit:replay"].forEach(resetWithMotionCancel);
		["hint:toggle", "glossary:toggle"].forEach(forward);
		this.#unsubscribers.push(
			this.#bus.on("handoff:send", async () => {
				this.#store.dispatch({ type: "handoff:send" });
				try {
					await this.#motion.runHandoff();
				} catch (error) {
					if (isAbortError(error)) return;
					throw error;
				}
			}),
		);
	}
}

function isAbortError(error) {
	return error?.name === "AbortError";
}
