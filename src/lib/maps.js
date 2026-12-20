/* 지도 엔진
   지도보기 화면 · 상세 위치 미리보기는 이 파일의 createMap()만 써요. 두 엔진이 같은 모양의 객체를 돌려줘요.
   - 네이버 지도: config.js(배포에서는 Vercel 환경변수)의 NAVER_MAP_CLIENT_ID가 있을 때
   - Leaflet + OpenStreetMap: 키가 없거나, 네이버 SDK를 못 불러오거나, 인증에 실패했을 때 (API 키 불필요)
   두 엔진 모두 index.html에 넣지 않고 필요할 때 불러와요. 목록만 보고 나가는 사람은 지도 파일을 받지 않아도 되고,
   첫 화면이 그려진 뒤 한가할 때 미리 받아 둬서 지도 탭을 열 때는 기다리지 않아요 (preloadMapEngine).

   공통 객체
     engine              "naver" | "leaflet"
     getZoom()           확대 수준 (클수록 가까이 · 두 엔진 모두 같은 기준)
     project(pt)         {lat,lng} → 지도 안 좌표 {x,y} (가까운 핀 묶기에 써요 · 서로의 거리만 의미 있어요)
     screenPoint(pt)     {lat,lng} → 지도 상자 왼쪽 위 기준 화면 좌표 {x,y} (핀이 카드 · 머리에 가렸는지 볼 때)
     setMarkers(list, layer)
                         [{key,lat,lng,html,anchor:"point"|"center",size,z,title,onClick}]
                         key가 같은 마커는 다시 만들지 않고 바뀐 것만 고쳐요 (위치만 바뀌면 위치만, 모양이 바뀌면 모양만).
                         layer 이름이 다르면 서로 지우지 않아요 (예: 가게 핀 "pins"와 내 위치 점 "me"를 따로 갱신)
     flyTo(pt, zoom, offsetY)
                         부드럽게 이동. offsetY만큼 점이 화면 가운데보다 아래에 와요 (위에 뜬 머리 · 아래 카드를 피해서)
     panBy(dx, dy)       확대 수준은 그대로 두고 지도 내용을 dx · dy px만큼 왼쪽 · 위로 밀기 (가려진 내 위치 점을 꺼낼 때)
     fitTo(points, pad, {animate, maxZoom})
                         점들이 모두 보이게 맞추기 (pad: {top,right,bottom,left} px · 위 머리 · 아래 버튼 자리)
     zoomBy(step)        +1 / -1 확대 · 축소 (마우스용 버튼)
     relayout()          상자 크기가 바뀐 뒤 다시 맞추기
     destroy()
   opts.interactive === false 이면 끌기 · 확대를 모두 막아요 (상세의 위치 미리보기처럼 스크롤 안에 있는 작은 지도)
   움직임 줄이기를 켠 사용자에게는 날아가지 않고 바로 옮겨요 (docs/motion.md 원칙 6) */

/* 네이버 지도 스타일 (NAVER Cloud 스타일 에디터에서 발행한 My Style ID).
   화면 모드(<html data-theme>)에 맞춰 밝은 · 어두운 지도를 골라요. 스타일을 쓰려면 벡터 지도(GL)로 그려야 해요:
   SDK 주소에 submodules=gl, 지도 옵션에 gl: true + customStyleId (navermaps.github.io/maps.js.en/docs/tutorial-2-Style-Editor.html).
   만든 뒤 스타일을 바꾸는 방법은 문서에 없어서, 화면 모드가 바뀌면 지도를 새로 만들어요 (useMapTheme) */
const NAVER_STYLES = {
  light: "ff796878-96be-4059-921c-ff6fc18a86bc",
  dark: "9cbaf6d5-d757-4cd7-a7ca-9217669c2b56",
};

/** 지금 화면에 쓰는 색: "light" | "dark" (src/lib/storage.js useTheme · index.html 머리 스크립트가 정해요) */
const currentTheme = () => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

/** 화면 모드가 바뀌면 다시 그리게 하는 값. 지도 만들기 effect의 deps에 넣어요 (네이버 지도 스타일을 새로 고르려고) */
function useMapTheme() {
  const [theme, setTheme] = useState(currentTheme);
  useEffect(() => {
    const on = () => setTheme(currentTheme());
    window.addEventListener("jehyu:theme", on);
    return () => window.removeEventListener("jehyu:theme", on);
  }, []);
  return theme;
}

const OSM_TILES = {
  // CARTO 무료 타일은 이제 API 키가 없으면 'API KEY REQUIRED' 그림만 줘요. OSM 기본 타일은 키 없이 쓸 수 있어요
  // (출처 표기 필수 · 대량 사용 금지: https://operations.osmfoundation.org/policies/tiles/)
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자',
  maxZoom: 19,
};

/* Leaflet은 버전을 고정하고 무결성 값(SRI)을 같이 줘요. CDN 파일이 바뀌면 브라우저가 실행하지 않아요.
   값은 npm의 leaflet@1.9.4 파일로 계산: openssl dgst -sha384 -binary leaflet.js | openssl base64 -A */
const LEAFLET_CDN = {
  js: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js",
  jsSri: "sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH",
  css: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",
  cssSri: "sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H",
};

/** CDN 파일 하나를 넣고 다 받으면 끝나는 Promise. 실패하면 태그를 지워 다음에 다시 시도할 수 있게 해요 */
function addCdnTag(tag, attrs, before) {
  return new Promise((resolve, reject) => {
    const el = document.createElement(tag);
    Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    el.crossOrigin = "anonymous"; // SRI를 검사하려면 CORS로 받아야 해요
    const timer = setTimeout(() => fail(new Error("시간 초과")), 12000);
    const fail = (err) => {
      clearTimeout(timer);
      el.remove();
      reject(err);
    };
    el.onload = () => {
      clearTimeout(timer);
      resolve();
    };
    el.onerror = () => fail(new Error(`${attrs.src || attrs.href} 불러오기 실패`));
    document.head.insertBefore(el, before || null);
  });
}

/* Leaflet CSS · JS를 한 번만 넣어요. CSS는 style.css보다 앞에 넣어서 우리 덮어쓰기(.map-box …)가 이기게 해요 */
let leafletPromise = null;
function loadLeaflet() {
  if (leafletPromise) return leafletPromise;
  const hasCss = document.querySelector('link[href*="leaflet.css"]');
  const firstCss = document.head.querySelector('link[rel="stylesheet"]');
  const css = hasCss ? Promise.resolve() : addCdnTag("link", { rel: "stylesheet", href: LEAFLET_CDN.css, integrity: LEAFLET_CDN.cssSri }, firstCss);
  const js = window.L && window.L.map ? Promise.resolve() : addCdnTag("script", { src: LEAFLET_CDN.js, integrity: LEAFLET_CDN.jsSri, async: "" });
  leafletPromise = Promise.all([css, js])
    .then(() => {
      if (!window.L || !window.L.map) throw new Error("Leaflet 없음");
      return window.L;
    })
    .catch((err) => {
      leafletPromise = null; // 다음에 다시 시도할 수 있게 ('다시 시도' 버튼)
      throw err;
    });
  return leafletPromise;
}

/* 네이버 인증 실패(키가 틀리거나 이 주소가 등록되지 않음)는 SDK가 이 전역 함수를 불러서 알려 줘요.
   한 번 실패하면 이번 방문 동안은 바로 OpenStreetMap을 써요. */
let naverAuthFailed = false;
const naverAuthListeners = new Set();
window.navermap_authFailure = () => {
  naverAuthFailed = true;
  console.warn("[제휴모아] 네이버 지도 인증에 실패해 OpenStreetMap으로 보여 줘요. (Client ID · Web 서비스 URL 등록을 확인하세요)");
  naverAuthListeners.forEach((fn) => fn());
};

/* 네이버 SDK는 키가 있을 때만, 한 번만 불러와요 */
let naverSdkPromise = null;
function loadNaverSdk(clientId) {
  if (window.naver && window.naver.maps && window.naver.maps.Map && window.naver.maps.jsContentLoaded) return Promise.resolve(window.naver);
  if (naverSdkPromise) return naverSdkPromise;
  naverSdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    // submodules=gl: 스타일 에디터 스타일(NAVER_STYLES)을 쓰려면 벡터 지도 모듈이 필요해요
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(clientId)}&submodules=gl`;
    script.async = true;
    const timer = setTimeout(() => reject(new Error("네이버 SDK 시간 초과")), 8000);
    script.onload = () => {
      const maps = window.naver && window.naver.maps;
      if (!maps || !maps.Map) {
        clearTimeout(timer);
        reject(new Error("네이버 SDK 없음"));
        return;
      }
      // 하위 모듈(gl)은 maps.js 다음에 따로 받아져요. 다 받기 전에 지도를 만들면 스타일 없는 그림 지도가 돼서
      // SDK가 알려 주는 '하위 모듈 준비됨'(jsContentLoaded · onJSContentLoaded)까지 기다려요
      const done = () => {
        clearTimeout(timer);
        resolve(window.naver);
      };
      if (maps.jsContentLoaded) done();
      else maps.onJSContentLoaded = done;
    };
    script.onerror = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error("네이버 SDK 불러오기 실패"));
    };
    document.head.appendChild(script);
  }).catch((err) => {
    naverSdkPromise = null; // 다음에 다시 시도할 수 있게
    throw err;
  });
  return naverSdkPromise;
}

const naverMapOn = () => !!CONFIG.NAVER_MAP_CLIENT_ID && !naverAuthFailed;

/* 첫 화면을 그린 뒤 한가할 때 지도 엔진(Leaflet · jsDelivr)을 미리 받아 둬요. 지도 탭이 바로 열려요.
   - 네이버 지도 키가 있으면 미리 받지 않아요: 네이버 SDK는 지도 탭이나 상세의 위치 미리보기를 볼 때 받아요.
     그래야 지도를 안 보는 사람의 접속 정보가 네이버로 가지 않아요 (개인정보 처리방침 4번과 같아야 해요)
   - 데이터 절약 모드를 켠 사람도 미리 받지 않아요 (지도 탭을 열 때 받아요) */
function preloadMapEngine() {
  const conn = navigator.connection;
  if (conn && conn.saveData) return;
  if (naverMapOn()) return;
  const run = () => loadLeaflet().catch(() => {});
  // 스플래시 · 데이터 · 사진을 먼저 받게 조금 기다렸다가, 브라우저가 한가할 때
  setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 4000 }) : run()), 1500);
}
if (document.readyState === "complete") preloadMapEngine();
else window.addEventListener("load", preloadMapEngine, { once: true });

/** 지도 만들기: 키가 있으면 네이버 지도, 안 되면 Leaflet. 둘 다 안 되면 null
    opts.onFail: 네이버 지도를 띄운 뒤 인증 실패가 오면 불려요 (화면이 Leaflet으로 다시 만들어요) */
async function createMap(box, opts) {
  if (naverMapOn() && !opts.forceOsm) {
    try {
      const naver = await loadNaverSdk(CONFIG.NAVER_MAP_CLIENT_ID);
      if (!box.isConnected) return null; // 불러오는 사이 화면을 떠났어요
      if (!naverAuthFailed) return createNaverMap(naver, box, opts);
    } catch (err) {
      console.warn("[제휴모아] 네이버 지도를 쓰지 못해 OpenStreetMap으로 보여 줘요:", err.message);
    }
  }
  try {
    await loadLeaflet();
  } catch (err) {
    console.warn("[제휴모아] 지도 파일(Leaflet)을 불러오지 못했어요:", err.message);
    return null;
  }
  if (!box.isConnected) return null;
  return createLeafletMap(box, opts);
}

/** 네이버 지도 도보 길찾기 주소 (상세의 '길찾기'와 같은 형식: 도착지만 정하고 출발지는 비워 둬요 · 좌표는 경도,위도 순서) */
function directionsUrl(store) {
  return `https://map.naver.com/p/directions/-/${store.lng},${store.lat},${encodeURIComponent(store.name)},,/-/walk`;
}

/** 움직임 길이: 움직임 줄이기면 0 (바로 이동) */
const mapMotionSec = (sec) => (prefersReducedMotion() ? 0 : sec);

/* setMarkers 공통: key로 예전 마커와 짝을 지어 새로 생긴 것만 만들고, 바뀐 것만 고치고, 없어진 것만 지워요.
   GPS로 내 위치가 자주 바뀌어도 가게 핀 수십 개를 매번 새로 만들지 않아요.
   ops.create(m, fire) → 엔진 마커 · ops.update(rec, m) · ops.remove(rec)
   클릭은 fire()로 그때그때 records의 최신 onClick을 불러요 (마커를 다시 만들지 않고 동작만 바뀌어도 되게) */
function syncMarkers(records, list, ops) {
  const seen = new Set();
  list.forEach((m, i) => {
    const key = m.key != null ? String(m.key) : `#${i}`;
    seen.add(key);
    const fire = () => {
      const rec = records.get(key);
      if (rec && rec.onClick) rec.onClick();
    };
    let rec = records.get(key);
    // 누를 수 있는지가 바뀌면(onClick 있음 ↔ 없음) 엔진 마커 성질이 달라서 새로 만들어요
    if (rec && !!rec.onClick !== !!m.onClick) {
      ops.remove(rec);
      rec = null;
    }
    if (!rec) records.set(key, { ...m, marker: ops.create(m, fire) });
    else {
      ops.update(rec, m);
      Object.assign(rec, m);
    }
  });
  records.forEach((rec, key) => {
    if (seen.has(key)) return;
    ops.remove(rec);
    records.delete(key);
  });
}

function createNaverMap(naver, box, { center, zoom, onZoom, onClick, onFail, onPainted, interactive = true }) {
  const { maps } = naver;
  // 네이버 지도는 받은 상자에 position: relative를 덮어써서 .map-box(absolute · inset 0)의 높이가 0이 돼요.
  // 그래서 상자 안에 꽉 찬 div를 하나 더 만들어 거기에 그려요.
  const el = document.createElement("div");
  el.style.cssText = "width:100%;height:100%;background:var(--bg-map);";
  box.appendChild(el);
  const map = new maps.Map(el, {
    center: new maps.LatLng(center.lat, center.lng),
    zoom,
    // 화면 모드에 맞는 스타일 (벡터 지도). 브라우저 하드웨어 가속이 꺼져 있으면 SDK가 예전 그림 타일로 그려요
    gl: true,
    customStyleId: NAVER_STYLES[currentTheme()],
    // 지도를 그리기 전에 보이는 바탕색. 기본값(밝은 회색) 그대로면 다크 모드에서 지도를 열 때 하얗게 번쩍여요
    background: getComputedStyle(document.documentElement).getPropertyValue("--bg-map").trim() || "#eef0f3",
    minZoom: 7,
    maxZoom: 20,
    scaleControl: false,
    mapDataControl: false,
    zoomControl: false,
    ...(interactive
      ? {}
      : {
          draggable: false,
          pinchZoom: false,
          scrollWheel: false,
          keyboardShortcuts: false,
          disableDoubleClickZoom: true,
          disableDoubleTapZoom: true,
          disableTwoFingerTapZoom: true,
        }),
  });
  const layers = new Map(); // layer 이름 → (key → 마커 기록)
  let markerClickedAt = 0; // 핀을 누를 때 지도 클릭(선택 해제)이 같이 일어나지 않게

  const listeners = [
    maps.Event.addListener(map, "zoom_changed", () => onZoom && onZoom(map.getZoom())),
    maps.Event.addListener(map, "click", () => {
      if (Date.now() - markerClickedAt > 300 && onClick) onClick();
    }),
  ];
  // 첫 화면을 다 그렸을 때 한 번 알려요 (불러오는 중 화면을 걷어요). 벡터 지도는 tilesloaded가 안 올 수도 있어 idle도 같이 봐요
  if (onPainted) {
    let done = false;
    const paint = () => !done && ((done = true), onPainted());
    listeners.push(maps.Event.once(map, "tilesloaded", paint), maps.Event.once(map, "idle", paint));
  }
  const authFail = () => onFail && onFail();
  naverAuthListeners.add(authFail);

  // "point": 내용의 left/top이 좌표 (CSS가 직접 위치를 잡는 핀 · 정문 표시)
  // "center": 내용 한가운데가 좌표 (내 위치 점)
  const iconOf = (m) => ({
    content: m.anchor === "point" ? `<div style="position:relative;width:0;height:0;">${m.html}</div>` : m.html,
    anchor: m.anchor === "point" ? new maps.Point(0, 0) : new maps.Point(m.size[0] / 2, m.size[1] / 2),
  });
  const ops = {
    create(m, fire) {
      const marker = new maps.Marker({
        position: new maps.LatLng(m.lat, m.lng),
        map,
        icon: iconOf(m),
        zIndex: m.z || 0,
        clickable: !!m.onClick,
        title: m.title || "",
      });
      if (m.onClick) {
        marker.__listener = maps.Event.addListener(marker, "click", () => {
          markerClickedAt = Date.now();
          fire();
        });
      }
      return marker;
    },
    update(rec, m) {
      const mk = rec.marker;
      if (rec.lat !== m.lat || rec.lng !== m.lng) mk.setPosition(new maps.LatLng(m.lat, m.lng));
      if (rec.html !== m.html || rec.anchor !== m.anchor) mk.setIcon(iconOf(m));
      if ((rec.z || 0) !== (m.z || 0)) mk.setZIndex(m.z || 0);
      if ((rec.title || "") !== (m.title || "")) mk.setTitle(m.title || "");
    },
    remove(rec) {
      if (rec.marker.__listener) maps.Event.removeListener(rec.marker.__listener);
      rec.marker.setMap(null);
    },
  };
  const clearMarkers = () => {
    layers.forEach((records) => records.forEach((rec) => ops.remove(rec)));
    layers.clear();
  };

  /* 점이 화면 가운데보다 offsetY px 아래에 오게 하는 지도 중심.
     지금 확대 수준의 화면 좌표로 거리를 재고, 목표 확대 수준만큼 2배씩 줄이거나 늘려요 (학교 앞 1km 안이라 직선으로 봐도 돼요) */
  const centerFor = (pt, z, offsetY) => {
    const coord = new maps.LatLng(pt.lat, pt.lng);
    if (!offsetY) return coord;
    const proj = map.getProjection();
    const o = proj.fromCoordToOffset(coord);
    const up = proj.fromOffsetToCoord(new maps.Point(o.x, o.y - offsetY));
    const k = Math.pow(2, map.getZoom() - z);
    // LatLng는 lat()/lng() 함수, 일반 좌표(Point)는 y/x 값이라 둘 다 받아요
    const upLat = typeof up.lat === "function" ? up.lat() : up.y;
    const upLng = typeof up.lng === "function" ? up.lng() : up.x;
    return new maps.LatLng(pt.lat + (upLat - pt.lat) * k, pt.lng + (upLng - pt.lng) * k);
  };

  return {
    engine: "naver",
    getZoom: () => map.getZoom(),
    project(pt) {
      const p = map.getProjection().fromCoordToOffset(new maps.LatLng(pt.lat, pt.lng));
      return { x: p.x, y: p.y };
    },
    // 네이버의 offset은 지도 div 왼쪽 위 기준 px이라 그대로 화면 좌표예요
    screenPoint(pt) {
      const p = map.getProjection().fromCoordToOffset(new maps.LatLng(pt.lat, pt.lng));
      return { x: p.x, y: p.y };
    },
    setMarkers(list, layer = "default") {
      if (!layers.has(layer)) layers.set(layer, new Map());
      syncMarkers(layers.get(layer), list, ops);
    },
    flyTo(pt, z, offsetY = 0) {
      const c = centerFor(pt, z, offsetY);
      const sec = mapMotionSec(0.5);
      if (sec) map.morph(c, z, { duration: sec * 1000 });
      else {
        map.setZoom(z, false);
        map.setCenter(c);
      }
    },
    panBy(dx, dy) {
      const sec = mapMotionSec(0.24);
      map.panBy(new maps.Point(dx, dy), sec ? { duration: sec * 1000 } : { duration: 0 });
    },
    fitTo(points, pad, { animate = true, maxZoom = 18 } = {}) {
      if (!points.length) return;
      const lats = points.map((p) => p.lat);
      const lngs = points.map((p) => p.lng);
      const bounds = new maps.LatLngBounds(
        new maps.LatLng(Math.min(...lats), Math.min(...lngs)),
        new maps.LatLng(Math.max(...lats), Math.max(...lngs))
      );
      const sec = animate ? mapMotionSec(0.5) : 0;
      try {
        if (sec) map.panToBounds(bounds, { duration: sec * 1000 }, pad);
        else map.fitBounds(bounds, pad);
      } catch (err) {
        map.fitBounds(bounds, pad);
      }
      // 아주 가까운 점들만 있으면 너무 크게 확대되지 않게
      if (map.getZoom() > maxZoom) map.setZoom(maxZoom, !!sec);
    },
    zoomBy: (step) => map.setZoom(map.getZoom() + step, !prefersReducedMotion()),
    relayout: () => map.setSize(new maps.Size(el.clientWidth, el.clientHeight)),
    reloadTiles: () => {}, // 네이버 지도의 타일은 SDK가 다뤄요 (여기서는 할 일이 없어요)
    destroy() {
      naverAuthListeners.delete(authFail);
      // 인증에 실패한 지도는 SDK 내부가 반쯤 비어 있어서 정리하다 오류를 낼 수 있어요.
      // 그 오류가 React까지 올라가면 앱 전체가 하얗게 멈추므로, 정리 중 오류는 삼키고 상자만 비워요.
      try {
        clearMarkers();
        maps.Event.removeListener(listeners);
        map.destroy();
      } catch (err) {
        console.warn("[제휴모아] 네이버 지도 정리 중 오류 (무시해요):", err.message);
      }
      box.innerHTML = "";
    },
  };
}

function createLeafletMap(box, { center, zoom, onZoom, onClick, onTiles, onPainted, interactive = true }) {
  const L = window.L;
  const still = interactive
    ? {}
    : { dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false };
  // zoomSnap 0.5: 가게 전체를 맞출 때 한 단계(2배) 단위보다 촘촘하게 맞춰 화면을 덜 비워요
  const map = L.map(box, { zoomControl: false, attributionControl: true, zoomSnap: 0.5, ...still }).setView([center.lat, center.lng], zoom);
  const tiles = L.tileLayer(OSM_TILES.url, { attribution: OSM_TILES.attribution, maxZoom: OSM_TILES.maxZoom }).addTo(map);
  // 지도 그림(타일)을 받았는지 알려요: 오프라인이면 핀만 회색 바탕에 떠서 화면이 알려 줘야 해요 (MapScreen)
  if (onTiles) {
    tiles.on("tileerror", () => onTiles(false));
    tiles.on("tileload", () => onTiles(true));
  }
  // 첫 화면의 타일을 다 받으면(못 받아도) 한 번 알려요 (불러오는 중 화면을 걷어요)
  if (onPainted) {
    let done = false;
    const paint = () => !done && ((done = true), onPainted());
    tiles.once("load", paint);
    tiles.once("tileerror", paint);
  }
  map.attributionControl.setPrefix(false);
  const group = L.layerGroup().addTo(map);
  const layers = new Map();
  map.on("zoomend", () => onZoom && onZoom(map.getZoom()));
  map.on("click", () => onClick && onClick());

  const iconOf = (m) => L.divIcon({ className: "map-marker-icon", html: m.html, iconSize: m.anchor === "center" ? m.size : [0, 0] });
  // 핀은 키보드(Tab)로도 갈 수 있어요(Leaflet keyboard). 화면 읽기 프로그램이 가게 이름을 읽게 이름표를 달아요
  const label = (mk, title) => {
    const el = mk.getElement();
    if (!el || !title) return;
    el.title = title;
    el.setAttribute("aria-label", title);
  };
  const ops = {
    create(m, fire) {
      const mk = L.marker([m.lat, m.lng], {
        interactive: !!m.onClick,
        keyboard: !!m.onClick,
        zIndexOffset: m.z || 0,
        title: m.title || "",
        icon: iconOf(m),
      });
      if (m.onClick) {
        mk.on("click", (e) => {
          L.DomEvent.stopPropagation(e); // 지도 클릭(선택 해제)으로 번지지 않게
          fire();
        });
        // role="button"이라 Enter · Space로도 고를 수 있어야 해요 (div는 키로 click이 생기지 않아요)
        mk.on("keydown", (e) => {
          const k = e.originalEvent.key;
          if (k !== "Enter" && k !== " ") return;
          e.originalEvent.preventDefault();
          fire();
        });
      }
      mk.addTo(group);
      label(mk, m.title);
      return mk;
    },
    update(rec, m) {
      const mk = rec.marker;
      if (rec.lat !== m.lat || rec.lng !== m.lng) mk.setLatLng([m.lat, m.lng]);
      // divIcon은 같은 div를 다시 써서 키보드 포커스가 그대로 남아요
      if (rec.html !== m.html || rec.anchor !== m.anchor) mk.setIcon(iconOf(m));
      if ((rec.z || 0) !== (m.z || 0)) mk.setZIndexOffset(m.z || 0);
      if (rec.title !== m.title) label(mk, m.title);
    },
    remove: (rec) => group.removeLayer(rec.marker),
  };

  return {
    engine: "leaflet",
    getZoom: () => map.getZoom(),
    project(pt) {
      const p = map.latLngToLayerPoint([pt.lat, pt.lng]);
      return { x: p.x, y: p.y };
    },
    screenPoint(pt) {
      const p = map.latLngToContainerPoint([pt.lat, pt.lng]);
      return { x: p.x, y: p.y };
    },
    setMarkers(list, layer = "default") {
      if (!layers.has(layer)) layers.set(layer, new Map());
      syncMarkers(layers.get(layer), list, ops);
    },
    flyTo(pt, z, offsetY = 0) {
      const c = map.unproject(map.project([pt.lat, pt.lng], z).subtract([0, offsetY]), z);
      const sec = mapMotionSec(0.5);
      if (sec) map.flyTo(c, z, { duration: sec });
      else map.setView(c, z, { animate: false });
    },
    panBy(dx, dy) {
      const sec = mapMotionSec(0.24);
      map.panBy([dx, dy], { animate: !!sec, duration: sec });
    },
    fitTo(points, pad, { animate = true, maxZoom = 18 } = {}) {
      if (!points.length) return;
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      const opts = { paddingTopLeft: [pad.left, pad.top], paddingBottomRight: [pad.right, pad.bottom], maxZoom };
      const sec = animate ? mapMotionSec(0.5) : 0;
      if (sec) map.flyToBounds(bounds, { ...opts, duration: sec });
      else map.fitBounds(bounds, { ...opts, animate: false });
    },
    zoomBy: (step) => map.setZoom(map.getZoom() + step, { animate: !prefersReducedMotion() }),
    relayout: () => map.invalidateSize(),
    // 못 받은 타일은 Leaflet이 다시 받지 않아서, 인터넷이 돌아오면 지금 화면 타일을 새로 받아요
    reloadTiles: () => tiles.redraw(),
    destroy: () => map.remove(),
  };
}
