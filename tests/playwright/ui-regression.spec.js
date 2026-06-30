import { expect, test } from "playwright/test";
import { completePhotoMission } from "./helpers/tutorialFlow.js";

const viewports = {
	desktop: { width: 1366, height: 900 },
	tablet: { width: 820, height: 1180 },
	mobile: { width: 390, height: 844 },
};

const screenshotOptions = {
	animations: "disabled",
	caret: "hide",
	fullPage: true,
	maxDiffPixelRatio: 0.002,
	threshold: 0.2,
};

async function openTutorial(page, viewport) {
	await page.setViewportSize(viewport);
	await page.goto("/");
	await expect(
		page.getByRole("heading", { name: "한 덩어리 흐름을 두 단계로 나누기" }),
	).toBeVisible();
}

async function prepareScreenshot(page) {
	await page.evaluate(() => {
		window.scrollTo(0, 0);
		if (document.activeElement instanceof HTMLElement) {
			document.activeElement.blur();
		}
	});
	await page.waitForTimeout(100);
}

for (const [viewportName, viewport] of Object.entries(viewports)) {
	test(`visual regression: ${viewportName} initial`, async ({ page }) => {
		await openTutorial(page, viewport);
		await prepareScreenshot(page);

		await expect(page).toHaveScreenshot(
			`${viewportName}-initial.png`,
			screenshotOptions,
		);
	});

	test(`visual regression: ${viewportName} result`, async ({ page }) => {
		await openTutorial(page, viewport);
		await completePhotoMission(page);
		await prepareScreenshot(page);

		await expect(page).toHaveScreenshot(
			`${viewportName}-result.png`,
			screenshotOptions,
		);
	});
}
