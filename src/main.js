// @MX:NOTE: Entry point starts the tutorial and records bootstrap errors on the page shell.
import { AppBootstrap } from "./core/AppBootstrap.js";

const DEFAULT_ROOT_SELECTOR = "#app";

export const resolveBootstrapRoot = (
	documentRef,
	rootSelector = DEFAULT_ROOT_SELECTOR,
) => {
	return documentRef.querySelector(rootSelector) ?? documentRef.body;
};

export const extractBootErrorMessage = (error) => {
	return error instanceof Error ? error.message : String(error);
};

export const buildBootstrapContext = ({
	document: documentRef,
	window: windowRef,
	AppBootstrapImpl = AppBootstrap,
	rootSelector = DEFAULT_ROOT_SELECTOR,
	abortControllerFactory = () => new AbortController(),
}) => {
	const controller = abortControllerFactory();
	const app = new AppBootstrapImpl({
		document: documentRef,
		window: windowRef,
		root: resolveBootstrapRoot(documentRef, rootSelector),
	});
	const beforeUnloadHandler = () => {
		controller.abort();
		app.destroy();
	};

	windowRef.addEventListener("beforeunload", beforeUnloadHandler);

	return { app, controller, beforeUnloadHandler };
};

export const bootstrapApp = async ({
	document: documentRef = document,
	window: windowRef = window,
	AppBootstrapImpl = AppBootstrap,
	rootSelector = DEFAULT_ROOT_SELECTOR,
	abortControllerFactory,
} = {}) => {
	const { app, controller } = buildBootstrapContext({
		document: documentRef,
		window: windowRef,
		AppBootstrapImpl,
		rootSelector,
		abortControllerFactory,
	});

	try {
		await app.init(controller.signal);
		await app.start();
	} catch (error) {
		controller.abort();
		app.destroy();
		throw error;
	}
};

export const setBootstrapFailure = (documentRef, error) => {
	documentRef.body.dataset.bootError = extractBootErrorMessage(error);
};

bootstrapApp().catch((error) => {
	console.error("[bootstrap]", error);
	setBootstrapFailure(document, error);
});
