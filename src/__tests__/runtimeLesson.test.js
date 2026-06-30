import { describe, expect, it } from "vitest";

const plannedModulePath = "../data/runtimeLesson.js";

const loadRuntimeLesson = async () => {
	const module = await import(plannedModulePath);
	return module.RuntimeLessonRepository ?? module.default;
};

const buildLessonSource = () => ({
	missions: [
		{
			id: "photos",
			title: "사진 앱 앨범 만들기",
			appLabel: "사진 앱",
			prompt: "사진을 고르고 앨범 이름을 정해주세요.",
			result: "정리된 여행 앨범",
			tokens: [
				{ id: "pick-photos", label: "사진 고르기", icon: "□", role: "prepare" },
			],
		},
	],
	glossary: [{ term: "단계 쪼개기", detail: "준비와 결과를 분리합니다." }],
});

describe("RuntimeLessonRepository", () => {
	it("loads lesson content and returns a deep copy", async () => {
		const RuntimeLessonRepository = await loadRuntimeLesson();
		const source = buildLessonSource();
		const repository = new RuntimeLessonRepository({ source });

		await repository.init();
		const lesson = repository.getLesson();
		const clonedLesson = repository.getLesson();

		expect(lesson).toEqual(source);
		expect(clonedLesson).toEqual(source);
		expect(clonedLesson).not.toBe(lesson);
	});

	it("isolates consumers from later source mutations", async () => {
		const RuntimeLessonRepository = await loadRuntimeLesson();
		const source = buildLessonSource();
		const repository = new RuntimeLessonRepository({ source });

		await repository.init();
		source.missions.push({
			id: "maps",
			title: "지도 앱 길 찾기",
			appLabel: "지도 앱",
			prompt: "출발지와 도착지를 묶으세요.",
			result: "길 찾기 결과",
			tokens: [],
		});

		const lesson = repository.getLesson();
		expect(lesson.missions).toHaveLength(1);
	});

	it("returns an independent snapshot each getLesson call", async () => {
		const RuntimeLessonRepository = await loadRuntimeLesson();
		const repository = new RuntimeLessonRepository({
			source: buildLessonSource(),
		});

		await repository.init();
		const first = repository.getLesson();
		const second = repository.getLesson();

		first.missions[0].title = "변경된 제목";
		second.tokens = [];
		second.glossary.push({ term: "추가", detail: "테스트" });

		const afterMutation = repository.getLesson();
		expect(afterMutation.missions[0].title).toBe("사진 앱 앨범 만들기");
		expect(afterMutation.glossary).toHaveLength(1);
		expect(afterMutation).toHaveProperty("missions.0.tokens");
	});

	it("rejects initialization when aborted", async () => {
		const RuntimeLessonRepository = await loadRuntimeLesson();
		const controller = new AbortController();
		controller.abort();
		const repository = new RuntimeLessonRepository();

		await expect(repository.init(controller.signal)).rejects.toThrow(
			"Runtime lesson load aborted",
		);
	});

	it("requires async init before getLesson", async () => {
		const RuntimeLessonRepository = await loadRuntimeLesson();
		const repository = new RuntimeLessonRepository({
			source: buildLessonSource(),
		});

		expect(() => repository.getLesson()).toThrow(
			"RuntimeLessonRepository.init() must be awaited.",
		);
	});
});
