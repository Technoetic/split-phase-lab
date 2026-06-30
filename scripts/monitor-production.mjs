// @MX:NOTE: Production monitor checks static app-shell availability, latency, and asset budgets without external services.
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

const target = new URL(
	process.env.MONITOR_URL ?? "http://localhost:4173/index.html",
);
const outputPath = path.resolve(
	process.env.MONITOR_OUTPUT ??
		"step_archive/outputs/production-monitoring-report.json",
);
const samples = Number.parseInt(process.env.MONITOR_SAMPLES ?? "3", 10);
const thresholds = {
	status: 200,
	maxIndexMs: Number.parseFloat(process.env.MONITOR_MAX_INDEX_MS ?? "800"),
	maxAssetMs: Number.parseFloat(process.env.MONITOR_MAX_ASSET_MS ?? "800"),
	maxTotalBytes: Number.parseInt(
		process.env.MONITOR_MAX_TOTAL_BYTES ?? "184320",
		10,
	),
	minIndexBytes: Number.parseInt(
		process.env.MONITOR_MIN_INDEX_BYTES ?? "500",
		10,
	),
};

function percentile(values, percentileRank) {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((left, right) => left - right);
	const index = Math.min(
		sorted.length - 1,
		Math.ceil((percentileRank / 100) * sorted.length) - 1,
	);
	return sorted[index];
}

function resourceUrl(assetPath) {
	return new URL(assetPath, target).toString();
}

function extractAssets(html) {
	const srcs = [
		...html.matchAll(/<(?:script|link)\b[^>]+(?:src|href)="([^"]+)"/g),
	]
		.map((match) => match[1])
		.filter((value) => value.startsWith("/") || value.startsWith("./"));
	return [...new Set([...srcs, "/favicon.svg"])];
}

async function fetchResource(url) {
	const started = performance.now();
	const response = await fetch(url, {
		headers: { "cache-control": "no-cache" },
		redirect: "follow",
	});
	const body = Buffer.from(await response.arrayBuffer());
	return {
		url,
		status: response.status,
		contentType: response.headers.get("content-type") ?? "",
		bytes: body.length,
		durationMs: performance.now() - started,
		text: body.toString("utf8"),
	};
}

async function sampleResource(url, expectedMaxMs) {
	const runs = [];
	for (let index = 0; index < samples; index += 1) {
		runs.push(await fetchResource(url));
	}
	const durations = runs.map((run) => run.durationMs);
	const statuses = runs.map((run) => run.status);
	return {
		url,
		statuses,
		bytes: runs.at(-1)?.bytes ?? 0,
		contentType: runs.at(-1)?.contentType ?? "",
		minMs: Math.min(...durations),
		maxMs: Math.max(...durations),
		meanMs: durations.reduce((sum, value) => sum + value, 0) / durations.length,
		p95Ms: percentile(durations, 95),
		pass:
			statuses.every((status) => status === thresholds.status) &&
			Math.max(...durations) <= expectedMaxMs,
	};
}

const startedAt = new Date().toISOString();
const indexRun = await fetchResource(target.toString());
const assets = extractAssets(indexRun.text).map(resourceUrl);
const resourceSummaries = [
	await sampleResource(target.toString(), thresholds.maxIndexMs),
];
for (const asset of assets) {
	resourceSummaries.push(await sampleResource(asset, thresholds.maxAssetMs));
}

const totalBytes = resourceSummaries.reduce((sum, item) => sum + item.bytes, 0);
const shellMarkers = {
	hasAppRoot: indexRun.text.includes('id="app"'),
	hasKoreanTitle: indexRun.text.includes("한 덩어리 흐름을 두 단계로 나누기"),
	hasModuleScript: /<script\b[^>]+type="module"/.test(indexRun.text),
};
const report = {
	startedAt,
	finishedAt: new Date().toISOString(),
	target: target.toString(),
	samples,
	thresholds,
	shellMarkers,
	totalBytes,
	resources: resourceSummaries,
	pass:
		indexRun.status === thresholds.status &&
		indexRun.bytes >= thresholds.minIndexBytes &&
		totalBytes <= thresholds.maxTotalBytes &&
		Object.values(shellMarkers).every(Boolean) &&
		resourceSummaries.every((resource) => resource.pass),
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(
	JSON.stringify(
		{
			pass: report.pass,
			target: report.target,
			resources: report.resources.length,
			totalBytes: report.totalBytes,
			maxMs: Math.max(...report.resources.map((resource) => resource.maxMs)),
		},
		null,
		2,
	),
);

if (!report.pass) {
	process.exitCode = 1;
}
