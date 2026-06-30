import { describe, expect, it, vi } from "vitest";
import { emitSafely } from "../interaction/emitSafely.js";

const wait = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("emitSafely", () => {
	it("calls eventBus.emit with provided event details", () => {
		const eventBus = { emit: vi.fn() };
		emitSafely(eventBus, "card:select", { tokenId: "t1" }, "interaction");

		expect(eventBus.emit).toHaveBeenCalledWith("card:select", {
			tokenId: "t1",
		});
	});

	it("logs thrown errors from eventBus.emit synchronously", () => {
		const error = new Error("sync fail");
		const eventBus = {
			emit: vi.fn(() => {
				throw error;
			}),
		};
		const consoleSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => undefined);

		emitSafely(eventBus, "layout:change", { mode: "mobile" }, "layout");

		expect(consoleSpy).toHaveBeenCalledWith("[layout]", error);
		consoleSpy.mockRestore();
	});

	it("logs asynchronous rejections without throwing", async () => {
		const error = new Error("async fail");
		const eventBus = {
			emit: vi.fn(() => Promise.reject(error)),
		};
		const consoleSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => undefined);

		emitSafely(eventBus, "bundle:send", {}, "handoff");
		await wait();

		expect(consoleSpy).toHaveBeenCalledWith("[handoff]", error);
		consoleSpy.mockRestore();
	});

	it("uses default context when omitted", async () => {
		const eventBus = {
			emit: vi.fn(() => Promise.reject(new Error("fallback"))),
		};
		const consoleSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => undefined);

		emitSafely(eventBus, "ready:state", {});
		await wait();

		expect(consoleSpy).toHaveBeenCalledWith("[interaction]", expect.any(Error));
		consoleSpy.mockRestore();
	});

	it("does not throw when the error reporter itself fails", () => {
		const eventBus = {
			emit: vi.fn(() => {
				throw new Error("sync fail");
			}),
		};
		const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {
			throw new Error("logger failed");
		});

		expect(() => emitSafely(eventBus, "card:select", {})).not.toThrow();
		consoleSpy.mockRestore();
	});
});
