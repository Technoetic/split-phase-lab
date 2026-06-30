import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({
	apps: [],
	AppBootstrap: vi.fn(function (args) {
		this.args = args;
		this.init = vi.fn((signal) => fixture.initImplementation(signal));
		this.start = vi.fn(() => fixture.startImplementation());
		this.destroy = vi.fn();
		fixture.apps.push(this);
	}),
	initImplementation: vi.fn(async () => undefined),
	startImplementation: vi.fn(async () => undefined),
}));

vi.mock("../core/AppBootstrap.js", () => ({
	AppBootstrap: fixture.AppBootstrap,
}));

let consoleError;

const flushPromises = async () => {
	await Promise.resolve();
	await Promise.resolve();
};

const importMain = async () => {
	return import("../main.js");
};

const installBrowserGlobals = ({ appRoot = { id: "app-root" } } = {}) => {
	const listeners = new Map();
	const body = { dataset: {} };
	const document = {
		body,
		querySelector: vi.fn(() => appRoot),
	};
	const window = {
		addEventListener: vi.fn((type, handler) => {
			listeners.set(type, handler);
		}),
	};

	globalThis.document = document;
	globalThis.window = window;

	return { body, document, listeners, root: appRoot, window };
};

describe("main bootstrap entrypoint", () => {
	beforeEach(() => {
		vi.resetModules();
		fixture.apps.length = 0;
		fixture.AppBootstrap.mockClear();
		fixture.initImplementation = vi.fn(async () => undefined);
		fixture.startImplementation = vi.fn(async () => undefined);
		consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		consoleError.mockRestore();
		delete globalThis.document;
		delete globalThis.window;
	});

	it("boots the app, starts it, and destroys it before unload", async () => {
		const globals = installBrowserGlobals();

		await importMain();
		await flushPromises();

		const app = fixture.apps[0];
		const signal = app.init.mock.calls[0][0];

		expect(fixture.AppBootstrap).toHaveBeenCalledWith({
			document: globals.document,
			window: globals.window,
			root: globals.root,
		});
		expect(app.init).toHaveBeenCalledWith(signal);
		expect(app.start).toHaveBeenCalledTimes(1);
		expect(globals.window.addEventListener).toHaveBeenCalledWith(
			"beforeunload",
			expect.any(Function),
		);

		expect(signal.aborted).toBe(false);
		globals.listeners.get("beforeunload")();

		expect(signal.aborted).toBe(true);
		expect(app.destroy).toHaveBeenCalledTimes(1);
	});

	it("falls back to body root and records boot failures", async () => {
		const globals = installBrowserGlobals({ appRoot: null });
		fixture.initImplementation = vi.fn(async () => {
			throw new Error("init failed");
		});

		await importMain();
		await flushPromises();

		expect(fixture.AppBootstrap).toHaveBeenCalledWith({
			document: globals.document,
			window: globals.window,
			root: globals.body,
		});
		const app = fixture.apps[0];
		const signal = app.init.mock.calls[0][0];
		expect(signal.aborted).toBe(true);
		expect(app.destroy).toHaveBeenCalledTimes(1);
		expect(globals.body.dataset.bootError).toBe("init failed");
		expect(consoleError).toHaveBeenCalledWith("[bootstrap]", expect.any(Error));
	});

	it("cleans up partial boot when start fails", async () => {
		const globals = installBrowserGlobals();
		fixture.startImplementation = vi.fn(async () => {
			throw new Error("start failed");
		});

		await importMain();
		await flushPromises();

		const app = fixture.apps[0];
		const signal = app.init.mock.calls[0][0];
		expect(signal.aborted).toBe(true);
		expect(app.destroy).toHaveBeenCalledTimes(1);
		expect(globals.body.dataset.bootError).toBe("start failed");
		expect(consoleError).toHaveBeenCalledWith("[bootstrap]", expect.any(Error));
	});
});
