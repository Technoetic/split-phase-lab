// @MX:NOTE ClockAdapter centralizes timers so motion can be cancelled and tested.

export class ClockAdapter {
	wait(durationMs, { signal } = {}) {
		if (signal?.aborted) {
			return Promise.reject(new DOMException("Aborted", "AbortError"));
		}

		return new Promise((resolve, reject) => {
			const timeoutId = globalThis.setTimeout(resolve, durationMs);
			signal?.addEventListener(
				"abort",
				() => {
					globalThis.clearTimeout(timeoutId);
					reject(new DOMException("Aborted", "AbortError"));
				},
				{ once: true },
			);
		});
	}

	nextFrame() {
		return new Promise((resolve) => {
			if (typeof globalThis.requestAnimationFrame === "function") {
				globalThis.requestAnimationFrame(() => resolve());
			} else {
				globalThis.setTimeout(resolve, 16);
			}
		});
	}

	now() {
		return typeof performance !== "undefined" ? performance.now() : Date.now();
	}
}
