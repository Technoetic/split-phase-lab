import { expect } from "playwright/test";

export const photoMissionSteps = [
	["사진 고르기", "준비 단계에 놓기"],
	["앨범 이름 정하기", "준비 단계에 놓기"],
	["앨범으로 만들기", "결과 단계에 놓기"],
];

export async function placePhotoMissionPieces(
	page,
	{ assertFirstMove = false } = {},
) {
	for (const [tokenName, zoneName] of photoMissionSteps) {
		await page.getByRole("button", { name: tokenName }).click();
		const zoneButton = page.getByRole("button", { name: zoneName });
		if (assertFirstMove && tokenName === photoMissionSteps[0][0]) {
			await expect(zoneButton).toBeEnabled();
		}
		await zoneButton.click();
	}
}

export async function preparePhotoMissionHandoff(page, options = {}) {
	await placePhotoMissionPieces(page, options);
	await page.getByLabel("묶음 또렷함").fill("80");
}

export async function completePhotoMission(page) {
	await preparePhotoMissionHandoff(page);
	await page.getByRole("button", { name: "결과 기계로 보내기" }).click();
	await expect(page.getByText("현재 단계: 결과 확인")).toBeVisible();
}
