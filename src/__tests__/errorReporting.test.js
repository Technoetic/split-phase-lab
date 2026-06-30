import { describe, expect, it, vi } from "vitest";
import { reportDebug, reportError } from "../core/errorReporting.js";

describe("errorReporting", () => {
	it("reports errors and debug details through injected loggers", () => {
		const logger = {
			debug: vi.fn(),
			error: vi.fn(),
		};
		const error = new Error("boom");

		expect(reportError(logger, "context", error)).toBe(true);
		expect(reportDebug(logger, "trace", { ok: true })).toBe(true);

		expect(logger.error).toHaveBeenCalledWith("context", error);
		expect(logger.debug).toHaveBeenCalledWith("trace", { ok: true });
	});

	it("treats missing or failing loggers as handled no-ops", () => {
		const logger = {
			error: vi.fn(() => {
				throw new Error("logger failed");
			}),
		};

		expect(reportError(null, "context", new Error("boom"))).toBe(false);
		expect(reportError(logger, "context", new Error("boom"))).toBe(false);
		expect(logger.error).toHaveBeenCalledTimes(1);
	});
});
