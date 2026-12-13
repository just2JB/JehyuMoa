/* 지도 엔진
   지도보기 화면은 이 파일의 createMap()만 써요. 두 엔진이 같은 모양의 객체를 돌려줘요.
   - 네이버 지도: config.js(배포에서는 Vercel 환경변수)의 NAVER_MAP_CLIENT_ID가 있을 때
   - Leaflet + OpenStreetMap: 키가 없거나, 네이버 SDK를 못 불러오거나, 인증에 실패했을 때 (API 키 불필요)

   공통 객체
     engine            "naver" | "leaflet"
     getZoom()         확대 수준 (클수록 가까이 · 두 엔진 모두 같은 기준)
     project(pt)       {lat,lng} → 화면 좌표 {x,y} (가까운 핀 묶기에 써요)
     setMarkers(list)  [{lat,lng,html,anchor:"point"|"center",size,z,title,onClick}]
     flyTo(pt, zoom)   부드럽게 이동
     fitTo(points, pad) 점들이 모두 보이게 부드럽게 맞추기 (pad: {top,right,bottom,left} px · 위 검색창 · 아래 카드 자리)
     relayout()        상자 크기가 바뀐 뒤 다시 맞추기
     destroy()
   opts.interactive === false 이면 끌기 · 확대를 모두 막아요 (상세의 위치 미리보기처럼 스크롤 안에 있는 작은 지도) */

const OSM_TILES = {
  // CARTO 무료 타일은 이제 API 키가 없으면 'API KEY REQUIRED' 그림만 줘요. OSM 기본 타일은 키 없이 쓸 수 있어요
  // (출처 표기 필수 · 대량 사용 금지: https://operations.osmfoundation.org/policies/tiles/)
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자',
  maxZoom: 19,
};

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
  if (window.naver && window.naver.maps && window.naver.maps.Map) return Promise.resolve(window.naver);
  if (naverSdkPromise) return naverSdkPromise;
  naverSdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(clientId)}`;
    script.async = true;
    const timer = setTimeout(() => reject(new Error("네이버 SDK 시간 초과")), 8000);
    script.onload = () => {
      clearTimeout(timer);
      if (window.naver && window.naver.maps && window.naver.maps.Map) resolve(window.naver);
      else reject(new Error("네이버 SDK 없음"));
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("네이버 SDK 불러오기 실패"));
    };
    document.head.appendChild(script);
  }).catch((err) => {
    naverSdkPromise = null; // 다음에 다시 시도할 수 있게
    throw err;
  });
  return naverSdkPromise;
}

/** 지도 만들기: 키가 있으면 네이버 지도, 안 되면 Leaflet. 둘 다 안 되면 null
    opts.onFail: 네이버 지도를 띄운 뒤 인증 실패가 오면 불려요 (화면이 Leaflet으로 다시 만들어요) */
async function createMap(box, opts) {
  if (CONFIG.NAVER_MAP_CLIENT_ID && !naverAuthFailed && !opts.forceOsm) {
    try {
      const naver = await loadNaverSdk(CONFIG.NAVER_MAP_CLIENT_ID);
      if (!box.isConnected) return null; // 불러오는 사이 화면을 떠났어요
      if (!naverAuthFailed) return createNaverMap(naver, box, opts);
    } catch (err) {
      console.warn("[제휴모아] 네이버 지도를 쓰지 못해 OpenStreetMap으로 보여 줘요:", err.message);
    }
  }
  if (window.L) return createLeafletMap(box, opts);
  return null;
}

function createNaverMap(naver, box, { center, zoom, onZoom, onClick, onFail, interactive = true }) {
  const { maps } = naver;
  // 네이버 지도는 받은 상자에 position: relative를 덮어써서 .map-box(absolute · inset 0)의 높이가 0이 돼요.
  // 그래서 상자 안에 꽉 찬 div를 하나 더 만들어 거기에 그려요.
  const el = document.createElement("div");
  el.style.cssText = "width:100%;height:100%;";
  box.appendChild(el);
  const map = new maps.Map(el, {
    center: new maps.LatLng(center.lat, center.lng),
    zoom,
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
  let markers = [];
  let markerClickedAt = 0; // 핀을 누를 때 지도 클릭(선택 해제)이 같이 일어나지 않게

  const listeners = [
    maps.Event.addListener(map, "zoom_changed", () => onZoom && onZoom(map.getZoom())),
    maps.Event.addListener(map, "click", () => {
      if (Date.now() - markerClickedAt > 300 && onClick) onClick();
    }),
  ];
  const authFail = () => onFail && onFail();
  naverAuthListeners.add(authFail);

  const clearMarkers = () => {
    markers.forEach((mk) => mk.setMap(null));
    markers = [];
  };

  return {
    engine: "naver",
    getZoom: () => map.getZoom(),
    project(pt) {
      const p = map.getProjection().fromCoordToOffset(new maps.LatLng(pt.lat, pt.lng));
      return { x: p.x, y: p.y };
    },
    setMarkers(list) {
      clearMarkers();
      list.forEach((m) => {
        // "point": 내용의 left/top이 좌표 (CSS가 직접 위치를 잡는 핀 · 정문 표시)
        // "center": 내용 한가운데가 좌표 (내 위치 점)
        const content = m.anchor === "point" ? `<div style="position:relative;width:0;height:0;">${m.html}</div>` : m.html;
        const anchor = m.anchor === "point" ? new maps.Point(0, 0) : new maps.Point(m.size[0] / 2, m.size[1] / 2);
        const marker = new maps.Marker({
          position: new maps.LatLng(m.lat, m.lng),
          map,
          icon: { content, anchor },
          zIndex: m.z || 0,
          clickable: !!m.onClick,
          title: m.title || "",
        });
        if (m.onClick) {
          maps.Event.addListener(marker, "click", () => {
            markerClickedAt = Date.now();
            m.onClick();
          });
        }
        markers.push(marker);
      });
    },
    flyTo: (pt, z) => map.morph(new maps.LatLng(pt.lat, pt.lng), z, { duration: 500 }),
    fitTo(points, pad) {
      const lats = points.map((p) => p.lat);
      const lngs = points.map((p) => p.lng);
      const bounds = new maps.LatLngBounds(
        new maps.LatLng(Math.min(...lats), Math.min(...lngs)),
        new maps.LatLng(Math.max(...lats), Math.max(...lngs))
      );
      try {
        map.panToBounds(bounds, { duration: 500 }, pad);
      } catch (err) {
        map.fitBounds(bounds, pad);
      }
      // 아주 가까운 점들만 있으면 너무 크게 확대되지 않게
      if (map.getZoom() > 19) map.setZoom(19, true);
    },
    relayout: () => map.setSize(new maps.Size(el.clientWidth, el.clientHeight)),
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

function createLeafletMap(box, { center, zoom, onZoom, onClick, interactive = true }) {
  const still = interactive
    ? {}
    : { dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false };
  const map = L.map(box, { zoomControl: false, attributionControl: true, ...still }).setView([center.lat, center.lng], zoom);
  L.tileLayer(OSM_TILES.url, { attribution: OSM_TILES.attribution, maxZoom: OSM_TILES.maxZoom }).addTo(map);
  map.attributionControl.setPrefix(false);
  const layer = L.layerGroup().addTo(map);
  map.on("zoomend", () => onZoom && onZoom(map.getZoom()));
  map.on("click", () => onClick && onClick());

  return {
    engine: "leaflet",
    getZoom: () => map.getZoom(),
    project(pt) {
      const p = map.latLngToLayerPoint([pt.lat, pt.lng]);
      return { x: p.x, y: p.y };
    },
    setMarkers(list) {
      layer.clearLayers();
      list.forEach((m) => {
        const marker = L.marker([m.lat, m.lng], {
          interactive: !!m.onClick,
          keyboard: !!m.onClick,
          zIndexOffset: m.z || 0,
          title: m.title || "",
          icon: L.divIcon({ className: "map-marker-icon", html: m.html, iconSize: m.anchor === "center" ? m.size : [0, 0] }),
        });
        if (m.onClick) {
          marker.on("click", (e) => {
            L.DomEvent.stopPropagation(e);
            m.onClick();
          });
        }
        marker.addTo(layer);
      });
    },
    flyTo: (pt, z) => map.flyTo([pt.lat, pt.lng], z, { duration: 0.5 }),
    fitTo(points, pad) {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.flyToBounds(bounds, {
        paddingTopLeft: [pad.left, pad.top],
        paddingBottomRight: [pad.right, pad.bottom],
        maxZoom: 19,
        duration: 0.5,
      });
    },
    relayout: () => map.invalidateSize(),
    destroy: () => map.remove(),
  };
}
