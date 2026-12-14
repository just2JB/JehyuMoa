/* 서비스 워커: 홈 화면에 추가 · 오프라인 (F10)
   - 앱 코드 · 데이터(같은 주소): 네트워크 먼저, 안 되면 마지막으로 받은 것
     → 고친 코드가 바로 반영되고, 매장 앞에서 데이터가 약해도 마지막 혜택 정보를 보여 줘요
   - React · Babel · Leaflet · 글꼴(CDN): 저장해 둔 것을 먼저 쓰고 뒤에서 새로 받아 둬요
   - 지도 타일 · 네이버 지도 · /api/(제보 · 설정 만들기)는 건드리지 않아요
   파일을 추가하면 아래 SHELL 목록에도 넣고 VERSION을 올려 주세요. */

const VERSION = "jehyumoa-v1";
const SHELL = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "manifest.webmanifest",
  "data/stores.json",
  "images/app/icon-192.png",
  "images/app/icon-512.png",
  "src/core.js",
  "src/data/constants.js",
  "src/lib/storage.js",
  "src/lib/motion.js",
  "src/lib/geo.js",
  "src/lib/maps.js",
  "src/lib/condition.js",
  "src/lib/hours.js",
  "src/lib/search.js",
  "src/lib/sort.js",
  "src/lib/router.js",
  "src/lib/data.js",
  "src/lib/report.js",
  "src/components/common.js",
  "src/components/SortMenu.js",
  "src/components/ConditionModal.js",
  "src/components/Splash.js",
  "src/components/ReportSheet.js",
  "src/components/DemoPanel.js",
  "src/screens/ListScreen.js",
  "src/screens/FavoritesScreen.js",
  "src/screens/MapScreen.js",
  "src/screens/MyScreen.js",
  "src/screens/DetailScreen.js",
  "src/screens/SubPages.js",
  "images/icons/arrow-up-down.svg",
  "images/icons/beer.svg",
  "images/icons/bookmark-detail.svg",
  "images/icons/bookmark-empty.svg",
  "images/icons/bookmark-on.svg",
  "images/icons/bookmark-tab-on.svg",
  "images/icons/bookmark.svg",
  "images/icons/check-14.svg",
  "images/icons/check-blue-16.svg",
  "images/icons/check-green.svg",
  "images/icons/check.svg",
  "images/icons/chevron-down-blue.svg",
  "images/icons/chevron-down.svg",
  "images/icons/chevron-left.svg",
  "images/icons/chevron-right.svg",
  "images/icons/clock.svg",
  "images/icons/external-link.svg",
  "images/icons/info.svg",
  "images/icons/list-off.svg",
  "images/icons/list-on.svg",
  "images/icons/locate.svg",
  "images/icons/map-off.svg",
  "images/icons/map-on.svg",
  "images/icons/map-pin-20.svg",
  "images/icons/map-pin.svg",
  "images/icons/minus.svg",
  "images/icons/phone.svg",
  "images/icons/plus.svg",
  "images/icons/radio-off.svg",
  "images/icons/radio-on.svg",
  "images/icons/search.svg",
  "images/icons/share.svg",
  "images/icons/ticket.svg",
  "images/icons/toggle-on.svg",
  "images/icons/user-off.svg",
  "images/icons/user-on.svg",
  "images/icons/users.svg",
  "images/icons/utensils.svg",
  "images/icons/x.svg",
  "images/logo.svg",
  "images/map/dot.svg",
  "images/map/tail-selected.svg",
  "images/map/tail.svg",
  "images/stores/daldal.png",
  "images/stores/ilmi-dakgalbi.png",
  "images/stores/ilmi-hero.png",
  "images/stores/ilmi.png",
  "images/stores/isaac.png",
  "images/stores/jaika.png",
  "images/stores/manchwi.png",
  "images/stores/oliva.png",
  "images/stores/roadrock.png",
  "images/stores/rock.png",
  "images/stores/yuga.png",
  "images/stores/yuknsha.png",
];
const CDN_HOSTS = ["unpkg.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  // 하나가 실패해도 나머지는 저장해요 (설치가 통째로 실패하지 않게)
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" && (await cache.match("index.html")));
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  const update = fetch(req)
    .then((res) => {
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  return hit || (await update) || Response.error();
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/api/")) return;
    e.respondWith(networkFirst(req));
  } else if (CDN_HOSTS.includes(url.hostname)) {
    e.respondWith(staleWhileRevalidate(req));
  }
});
