/* 고정 값
   단과대 · 업종 · 정렬 · 거리 기준 · 기본 조건 */

const COLLEGES = [
  "공학대학",
  "소프트웨어융합대학",
  "첨단융합대학",
  "약학대학",
  "글로벌문화통상대학",
  "커뮤니케이션&컬처대학",
  "경상대학",
  "디자인대학",
  "예체능대학",
  "LIONS칼리지",
];

const CATEGORIES = ["전체", "식당", "술집", "카페", "기타"];
// 사진이 없을 때 업종 아이콘 (images/icons/*.svg)
const CATEGORY_ICON = { 식당: "utensils", 술집: "beer", 카페: "coffee", 기타: "store" };
const categoryIcon = (category) => CATEGORY_ICON[category] || "utensils";


const INITIAL_FAVORITES = []; // 처음 열었을 때 즐겨찾기 (실제 데이터라 비워 둬요)

const SORTS = {
  distance: { label: "거리순", desc: (base) => `${BASES[base].label}에서 가까운 순` },
  popular: { label: "인기순", desc: () => "즐겨찾기가 많은 순 · 시연용 예시 수" },
  name: { label: "가나다순", desc: () => "가게 이름 ㄱ → ㅎ 순" },
};

/* 정문: 한대정문사거리 쪽 ERICA 정문. 구글 지도 장소 '한양대학교 ERICA 캠퍼스 정문'(플러스 코드 8Q988R2Q+23M)의 좌표예요.
   후문은 아직 OSM 캠퍼스 경계를 보고 잡은 근사값이에요. 실제 데이터 준비(#7)에서 현장 좌표로 바꿔요. */
const BASES = {
  gate: { label: "ERICA 정문", desc: "학교 정문에서 잰 거리 · 기본", lat: 37.30009, lng: 126.83767 },
  back: { label: "ERICA 후문", desc: "후문 쪽 가게가 먼저 보임", lat: 37.2935, lng: 126.8285 },
  me: { label: "지금 내 위치", desc: "위치 권한을 허용하면 쓸 수 있음" },
};

const DEFAULT_COND = { myCollege: "소프트웨어융합대학", people: 2, sameCollege: true, mix: { 소프트웨어융합대학: 2 } };

/* 지도에 늘 보이는 주요 위치 (#51). 역 좌표는 위키백과 역 정보(한대앞역 · 중앙역)의 좌표예요. */
const LANDMARKS = [
  { id: "gate", label: "ERICA 정문", lat: BASES.gate.lat, lng: BASES.gate.lng, kind: "gate" },
  { id: "handae", label: "한대앞역", lat: 37.309772, lng: 126.853581, kind: "station" },
  { id: "jungang", label: "중앙역", lat: 37.315958, lng: 126.838642, kind: "station" },
];

/* 주요 위치 아이콘 (Lucide 'school' · 'tram-front' 모양 · 글자색을 따라가요). 학교는 정문, 지하철은 역이에요 */
const LANDMARK_GLYPHS = {
  gate: [
    "M14 22v-4a2 2 0 1 0-4 0v4",
    "m18 10 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.382a1 1 0 0 1 .553-.894L6 10",
    "M18 5v17",
    "m4 6 7.106-3.553a2 2 0 0 1 1.788 0L20 6",
    "M6 5v17",
    "M12 7a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
  ],
  station: ["M6 3h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z", "M4 11h16", "M12 3v8", "m8 19-2 3", "m18 22-2-3", "M8 15h.01", "M16 15h.01"],
};

function landmarkIcon(kind) {
  const paths = LANDMARK_GLYPHS[kind].map((d) => `<path d="${d}"/>`).join("");
  return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

/** 주요 위치를 지도 표시(setMarkers) 형식으로.
    onPick을 주면 이름표를 누를 수 있고, 누르면 onPick(그 위치)를 불러요 (지도보기: 그 자리로 이동).
    상세의 작은 위치 미리보기처럼 지도 자체를 누르는 곳에서는 주지 않아요 */
/* 좁은 자리(지도 위 조건 버튼)에 쓰는 단과대 줄임말. 학생회 공지에서 쓰는 말 그대로 */
const COLLEGE_SHORT = {
  공학대학: "공대",
  소프트웨어융합대학: "소융대",
  첨단융합대학: "첨융대",
  약학대학: "약대",
  글로벌문화통상대학: "글로벌문화통상",
  "커뮤니케이션&컬처대학": "커컬대",
  경상대학: "경상대",
  디자인대학: "디자인대",
  예체능대학: "예체능대",
  LIONS칼리지: "LIONS",
};
const collegeShort = (c) => COLLEGE_SHORT[c] || c;

function landmarkMarkers(onPick) {
  return LANDMARKS.map((p) => ({
    key: p.id,
    lat: p.lat,
    lng: p.lng,
    anchor: "point",
    z: 3, // 가게 핀(2)보다 위: 정문 · 역 이름표가 핀에 가려지지 않게 (고른 핀은 1000)
    title: onPick ? `${p.label}으로 이동` : p.label, // 정문 · 한대앞역 · 중앙역 모두 받침이 있어 "으로"
    html: `<span class="map-gate${onPick ? " is-tap" : ""}">${landmarkIcon(p.kind)}${p.label}</span>`,
    onClick: onPick ? () => onPick(p) : undefined,
  }));
}
