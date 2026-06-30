// @MX:NOTE Error reporting is best-effort; logging failures must never break learner interactions.
export function reportError(logger, context, error) {
	return report(logger, "error", context, error);
}

export function reportDebug(logger, context, detail) {
	return report(logger, "debug", context, detail);
}

function report(logger, method, context, detail) {
	try {
		const log = logger?.[method];
		if (typeof log !== "function") return false;
		log.call(logger, context, detail);
		return true;
	} catch {
		return false;
	}
}
