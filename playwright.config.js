import { defineConfig } from "playwright/test";

export default defineConfig({
	testDir: "./tests/playwright",
	// @MX:NOTE The preflight E2E specs use isolated pages and client-only state, so file-internal parallelism safely removes serial wait time.
	fullyParallel: true,
	timeout: 30_000,
	expect: {
		timeout: 5_000,
	},
	// @MX:NOTE Playwright tests use Vite preview so production asset paths match the built app.
	webServer: {
		command: "npm.cmd run build && npm.cmd run preview -- --port 4176",
		url: "http://127.0.0.1:4176/",
		reuseExistingServer: false,
		timeout: 30_000,
	},
	use: {
		baseURL: "http://127.0.0.1:4176/",
		screenshot: "only-on-failure",
		trace: "retain-on-failure",
	},
});
