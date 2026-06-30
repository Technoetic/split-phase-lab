// @MX:NOTE Plain config object avoids requiring a local Vite package during shell-only setup.
export default {
	base: process.env.GITHUB_PAGES === "true" ? "/split-phase-lab/" : "/",
	build: {
		target: "es2022",
	},
	test: {
		include: ["src/**/*.test.js"],
		exclude: ["node_modules/**", "dist/**", "step_archive/**"],
		environment: "node",
	},
	server: {
		host: "0.0.0.0",
	},
	preview: {
		host: "0.0.0.0",
	},
};
