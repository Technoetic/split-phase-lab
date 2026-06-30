// @MX:NOTE: Safe emitter keeps interaction adapters fail-soft during async event dispatch.
import { reportError } from "../core/errorReporting.js";

export function emitSafely(
	eventBus,
	type,
	payload = {},
	context = "interaction",
) {
	try {
		const result = eventBus.emit(type, payload);
		result?.catch?.((error) => {
			reportError(console, `[${context}]`, error);
		});
	} catch (error) {
		reportError(console, `[${context}]`, error);
	}
}
