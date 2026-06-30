const lessonContent = {
	missions: [
		{
			id: "photos",
			title: "사진 앱 앨범 만들기",
			appLabel: "사진 앱",
			prompt:
				"사진을 고르고, 앨범 이름을 정한 뒤, 한 번에 앨범으로 보내 보세요.",
			result: "정리된 여행 앨범",
			tokens: [
				{ id: "pick-photos", label: "사진 고르기", icon: "□", role: "prepare" },
				{
					id: "choose-title",
					label: "앨범 이름 정하기",
					icon: "T",
					role: "prepare",
				},
				{
					id: "publish-album",
					label: "앨범으로 만들기",
					icon: "→",
					role: "apply",
				},
			],
		},
		{
			id: "maps",
			title: "지도 앱 길 찾기",
			appLabel: "지도 앱",
			prompt: "출발지와 도착지를 먼저 묶고, 그 묶음을 길 안내에 사용해 보세요.",
			result: "비교하기 쉬운 경로",
			tokens: [
				{
					id: "start-place",
					label: "출발지 고르기",
					icon: "S",
					role: "prepare",
				},
				{ id: "end-place", label: "도착지 고르기", icon: "D", role: "prepare" },
				{ id: "show-routes", label: "경로 보여주기", icon: "→", role: "apply" },
			],
		},
		{
			id: "music",
			title: "음악 앱 재생목록",
			appLabel: "음악 앱",
			prompt: "노래와 순서를 먼저 묶고, 그 묶음을 재생목록으로 보내 보세요.",
			result: "바로 들을 수 있는 재생목록",
			tokens: [
				{
					id: "choose-songs",
					label: "노래 고르기",
					icon: "♪",
					role: "prepare",
				},
				{ id: "set-order", label: "순서 정하기", icon: "1", role: "prepare" },
				{
					id: "make-playlist",
					label: "목록으로 만들기",
					icon: "→",
					role: "apply",
				},
			],
		},
	],
	glossary: [
		{
			term: "단계 쪼개기",
			detail:
				"한 번에 하던 일을 준비 단계와 사용 단계로 나누는 리팩토링입니다. 리팩토링은 겉보기 결과를 유지하며 내부 정리를 하는 일입니다.",
		},
		{
			term: "중간 묶음",
			detail:
				"준비 단계가 만든 안정된 바구니입니다. 다음 단계는 이 바구니만 보고 결과를 만듭니다.",
		},
		{
			term: "결과 보존",
			detail:
				"속을 정리해도 사용자 눈에 보이는 결과는 그대로 유지한다는 뜻입니다.",
		},
	],
};

// @MX:NOTE RuntimeLessonRepository gives the Vite app an async data boundary even while current lesson content is local.
export class RuntimeLessonRepository {
	#source;
	#lesson = null;

	constructor({ source = lessonContent } = {}) {
		this.#source = source;
	}

	async init(signal) {
		if (signal?.aborted) {
			throw new DOMException("Runtime lesson load aborted", "AbortError");
		}
		this.#lesson = structuredClone(this.#source);
		return this;
	}

	getLesson() {
		if (!this.#lesson) {
			throw new Error("RuntimeLessonRepository.init() must be awaited.");
		}
		return structuredClone(this.#lesson);
	}
}
