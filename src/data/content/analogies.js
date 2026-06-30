// @MX:NOTE: Analogy content stays code-free and maps app metaphors to split-phase concepts.
export const analogies = [
	{
		id: "photos-album",
		appName: "Google Photos",
		label: "사진을 먼저 고르고, 앨범으로 묶기",
		sourceLabel: "흩어진 사진",
		bundleLabel: "앨범 초안",
		resultLabel: "정리된 앨범",
		tokens: ["photo-face", "photo-place", "photo-date"],
	},
	{
		id: "maps-route",
		appName: "Google Maps",
		label: "조건을 먼저 모으고, 경로 후보를 보기",
		sourceLabel: "출발과 조건",
		bundleLabel: "길찾기 요청",
		resultLabel: "비교 가능한 경로",
		tokens: ["route-start", "route-end", "route-mode"],
	},
	{
		id: "spotify-playlist",
		appName: "Spotify",
		label: "곡을 먼저 모으고, 재생목록으로 듣기",
		sourceLabel: "고른 노래",
		bundleLabel: "재생 대기 묶음",
		resultLabel: "들을 수 있는 목록",
		tokens: ["song-energy", "song-mood", "song-order"],
	},
];
