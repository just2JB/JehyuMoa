/* 지도 엔진
   지도보기 화면은 이 파일의 createMap()만 써요. 두 엔진이 같은 모양의 객체를 돌려줘요.
   - 카카오맵: config.js(배포에서는 Vercel 환경변수)의 KAKAO_MAP_JS_KEY가 있을 때
   - Leaflet + OpenStreetMap: 키가 없거나 카카오 SDK를 불러오지 못했을 때 (API 키 불필요)

   공통 객체
     engine            "kakao" | "leaflet"
     getZoom()         클수록 가까이 (Leaflet 확대 수준 기준 · 카카오는 레벨을 바꿔서 맞춰요)
     project(pt)       {lat,lng} → 화면 좌표 {x,y} (가까운 핀 묶기에 써요)
     setMarkers(list)  [{lat,lng,html,anchor:"point"|"center",size,z,title,onClick}]
     flyTo(pt, zoom)   부드럽게 이동
     relayout()        상자 크기가 바뀐 뒤 다시 맞추기
     destroy()         */

const OSM_TILES = {
  url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  maxZoom: 19,
};

/* 카카오 레벨(1이 가장 가까이)과 Leaflet 확대 수준 사이 변환. 레벨 3 ≈ 확대 17 */
const KAKAO_ZOOM_SUM = 20;
const toKakaoLevel = (zoom) => Math.min(14, Math.max(1, KAKAO_ZOOM_SUM - zoom));

/* 카카오 SDK는 키가 있을 때만, 한 번만 불러와요 */
let kakaoSdkPromise = null;
function loadKakaoSdk(key) {
  if (window.kakao && window.kakao.maps && window.kakao.maps.Map) return Promise.resolve(window.kakao);
  if (kakaoSdkPromise) return kakaoSdkPromise;
  kakaoSdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
    script.async = true;
    const timer = setTimeout(() => reject(new Error("카카오 SDK 시간 초과")), 8000);
    script.onload = () => {
      if (!window.kakao || !window.kakao.maps) {
        clearTimeout(timer);
        reject(new Error("카카오 SDK 없음"));
        return;
      }
      window.kakao.maps.load(() => {
        clearTimeout(timer);
        resolve(window.kakao);
      });
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("카카오 SDK 불러오기 실패"));
    };
    document.head.appendChild(script);
  }).catch((err) => {
    kakaoSdkPromise = null; // 다음에 다시 시도할 수 있게
    throw err;
  });
  return kakaoSdkPromise;
}

/** 지도 만들기: 키가 있으면 카카오맵, 안 되면 Leaflet. 둘 다 안 되면 null */
async function createMap(box, opts) {
  if (CONFIG.KAKAO_MAP_JS_KEY) {
    try {
      const kakao = await loadKakaoSdk(CONFIG.KAKAO_MAP_JS_KEY);
      if (!box.isConnected) return null; // 불러오는 사이 화면을 떠났어요
      return createKakaoMap(kakao, box, opts);
    } catch (err) {
      console.warn("[제휴모아] 카카오맵을 쓰지 못해 OpenStreetMap으로 보여 줘요:", err.message);
    }
  }
  if (window.L) return createLeafletMap(box, opts);
  return null;
}

function createKakaoMap(kakao, box, { center, zoom, onZoom, onClick }) {
  const { maps } = kakao;
  const map = new maps.Map(box, { center: new maps.LatLng(center.lat, center.lng), level: toKakaoLevel(zoom) });
  let overlays = [];

  maps.event.addListener(map, "zoom_changed", () => onZoom && onZoom(KAKAO_ZOOM_SUM - map.getLevel()));
  maps.event.addListener(map, "click", () => onClick && onClick());

  const clearOverlays = () => {
    overlays.forEach((o) => o.setMap(null));
    overlays = [];
  };

  return {
    engine: "kakao",
    getZoom: () => KAKAO_ZOOM_SUM - map.getLevel(),
    project(pt) {
      const p = map.getProjection().containerPointFromCoords(new maps.LatLng(pt.lat, pt.lng));
      return { x: p.x, y: p.y };
    },
    setMarkers(list) {
      clearOverlays();
      list.forEach((m) => {
        const el = document.createElement("div");
        el.innerHTML = m.html;
        // "point": 내용의 left/top이 좌표 (CSS가 직접 위치를 잡는 핀 · 정문 표시)
        // "center": 내용 한가운데가 좌표 (내 위치 점)
        if (m.anchor === "point") el.style.cssText = "position:relative;width:0;height:0;";
        if (m.title) el.title = m.title;
        if (m.onClick) {
          el.style.cursor = "pointer";
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            m.onClick();
          });
        }
        const overlay = new maps.CustomOverlay({
          position: new maps.LatLng(m.lat, m.lng),
          content: el,
          xAnchor: m.anchor === "point" ? 0 : 0.5,
          yAnchor: m.anchor === "point" ? 0 : 0.5,
          zIndex: m.z || 0,
          clickable: !!m.onClick, // 핀을 눌러도 지도 클릭(선택 해제)이 같이 일어나지 않게
        });
        overlay.setMap(map);
        overlays.push(overlay);
      });
    },
    flyTo(pt, z) {
      const level = toKakaoLevel(z);
      if (map.getLevel() !== level) map.setLevel(level, { animate: true });
      map.panTo(new maps.LatLng(pt.lat, pt.lng));
    },
    relayout: () => map.relayout(),
    destroy() {
      clearOverlays();
      box.innerHTML = "";
    },
  };
}

function createLeafletMap(box, { center, zoom, onZoom, onClick }) {
  const map = L.map(box, { zoomControl: false, attributionControl: true }).setView([center.lat, center.lng], zoom);
  L.tileLayer(OSM_TILES.url, { attribution: OSM_TILES.attribution, maxZoom: OSM_TILES.maxZoom, subdomains: "abcd" }).addTo(map);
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
    relayout: () => map.invalidateSize(),
    destroy: () => map.remove(),
  };
}
