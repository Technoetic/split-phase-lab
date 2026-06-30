import { expect, test } from "playwright/test";
import {
	placePhotoMissionPieces,
	preparePhotoMissionHandoff,
} from "./helpers/tutorialFlow.js";

const openTutorial = async (page) => {
	const runtimeErrors = {
		consoleErrors: [],
		pageErrors: [],
	};

	page.on("console", (message) => {
		if (message.type() === "error") {
			runtimeErrors.consoleErrors.push(message.text());
		}
	});
	page.on("pageerror", (error) => {
		runtimeErrors.pageErrors.push(error.message);
	});

	await page.goto("/");
	return runtimeErrors;
};

const expectNoRuntimeErrors = (runtimeErrors) => {
	expect(runtimeErrors.consoleErrors).toEqual([]);
	expect(runtimeErrors.pageErrors).toEqual([]);
};

test("built Split Phase tutorial shell renders", async ({ page }) => {
	const runtimeErrors = await openTutorial(page);

	await expect(page).toHaveTitle("Split Phase Lab");
	await expect(
		page.getByRole("heading", { name: "한 덩어리 흐름을 두 단계로 나누기" }),
	).toBeVisible();
	await expect(page.locator(".work-token")).toHaveCount(3);
	await expect(page.locator(".token-tray")).toHaveCount(0);
	await expect(page.locator(".token-tray-host")).toHaveCount(1);
	await expect(page.locator("pre, code")).toHaveCount(0);
	await expect(page.locator("body")).not.toContainText(
		/const|function|class|return|=>|<script/i,
	);
	expectNoRuntimeErrors(runtimeErrors);
});

test("learner completes the photo mission through the split phase handoff", async ({
	page,
}) => {
	const runtimeErrors = await openTutorial(page);

	await expect(
		page.getByRole("button", { name: "결과 기계로 보내기" }),
	).toBeDisabled();

	await placePhotoMissionPieces(page, { assertFirstMove: true });

	await expect(page.locator(".token-list-empty")).toHaveText(
		"모든 일이 제자리를 찾았습니다.",
	);
	const sendButton = page.getByRole("button", { name: "결과 기계로 보내기" });
	await expect(sendButton).toBeDisabled();

	await page.getByLabel("묶음 또렷함").fill("70");
	await expect(sendButton).toBeDisabled();
	await page.getByLabel("묶음 또렷함").fill("80");
	await expect(sendButton).toBeEnabled();
	await page.getByLabel("묶음 또렷함").fill("70");
	await expect(sendButton).toBeDisabled();
	await page.getByLabel("묶음 또렷함").fill("80");
	await expect(sendButton).toBeEnabled();
	await sendButton.click();

	await expect(page.getByText("현재 단계: 결과 확인")).toBeVisible();
	await expect(page.getByText("완성 1회")).toBeVisible();
	await expect(
		page.getByText(
			"결과는 그대로 보이고, 안쪽 흐름은 준비와 사용으로 나뉘었습니다.",
		),
	).toBeVisible();
	expectNoRuntimeErrors(runtimeErrors);
});

test("mobile learner can send the handoff from the visible bundle phase", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	const runtimeErrors = await openTutorial(page);

	await placePhotoMissionPieces(page);

	await expect(page.getByText("현재 단계: 중간 묶음 확인")).toBeVisible();
	await page.getByLabel("묶음 또렷함").fill("80");
	await page
		.locator(".lane-bundle")
		.getByRole("button", { name: "결과 기계로 보내기" })
		.click();

	await expect(page.getByText("현재 단계: 결과 확인")).toBeVisible();
	await expect(page.getByText("완성 1회")).toBeVisible();
	expectNoRuntimeErrors(runtimeErrors);
});

test("wrong placement gives guidance and replay restores the mixed flow", async ({
	page,
}) => {
	const runtimeErrors = await openTutorial(page);

	await page.getByRole("button", { name: "앨범으로 만들기" }).click();
	await page.getByRole("button", { name: "준비 단계에 놓기" }).click();

	await expect(
		page.getByText(
			"아직 어색해요. 이 일이 결과를 만들기 전에 준비되어야 하는지 다시 살펴보세요.",
		),
	).toBeVisible();
	await expect(page.locator(".work-token")).toHaveCount(2);
	await expect(
		page.getByRole("button", { name: "결과 기계로 보내기" }),
	).toBeDisabled();

	await page.getByRole("button", { name: "다시보기" }).click();

	await expect(page.locator(".work-token")).toHaveCount(3);
	await expect(
		page.getByText("먼저 섞인 할 일을 하나 고르세요."),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: "결과 기계로 보내기" }),
	).toBeDisabled();
	expectNoRuntimeErrors(runtimeErrors);
});

test("replay cancels an in-flight handoff before it can settle", async ({
	page,
}) => {
	const runtimeErrors = await openTutorial(page);

	await preparePhotoMissionHandoff(page);

	await page.getByRole("button", { name: "결과 기계로 보내기" }).click();
	await page.getByRole("button", { name: "다시보기" }).click();
	await page.waitForTimeout(700);

	await expect(page.getByText("현재 단계: 준비하기")).toBeVisible();
	await expect(page.getByText("완성 0회")).toBeVisible();
	await expect(page.locator(".work-token")).toHaveCount(3);
	await expect(page.locator(".token-list-empty")).toHaveCount(0);
	expectNoRuntimeErrors(runtimeErrors);
});
