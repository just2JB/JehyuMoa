/* 공통 시작점
   React 훅과 로컬 설정(config.js)을 꺼내 둬요. 다른 src 파일보다 먼저 불러와야 해요. */

/* React 훅 */
const { useState, useEffect, useLayoutEffect, useMemo, useRef } = React;

/** PC 시연에서 앱을 줄인 비율 (index.html 머리 스크립트 · 휴대폰은 1).
    화면 좌표(clientX/Y · getBoundingClientRect)를 앱 안 길이(px · scrollLeft · translate)로 바꿀 때 이 값으로 나눠요 */
const appZoom = () => window.JEHYU_ZOOM || 1;

/* 로컬 설정 (config.js · 없으면 기본값) */
const CONFIG = Object.assign({ NAVER_MAP_CLIENT_ID: "", DATA_URL: "data/stores.json", REPORT_URL: "/api/report" }, window.JEHYUMOA_CONFIG || {});
