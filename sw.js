/* 제휴모아 서비스 워커
   가게 앞처럼 인터넷이 약하거나 끊긴 곳에서도, 한 번 열어 본 기기라면 마지막으로 받은 제휴 정보로
   목록 · 상세가 열리게 해요 (docs/feature-review.md F10). src/boot.js가 페이지를 다 불러온 뒤 등록해요.

   요청마다 이렇게 다뤄요
   - 앱 파일(HTML · JS · CSS · JSON · 설정): network-first
     인터넷이 되면 늘 서버에 먼저 물어봐서 최신 파일을 써요 (Live Server로 고치는 중에도 옛 파일이 보이지 않게).
     안 되면(인터넷 끊김 · 서버 오류 5xx) 저장해 둔 걸 써요.
     - 페이지(index.html)만: 저장본이 있는데 서버가 3초 넘게 답이 없으면 저장본을 먼저 보여 주고,
       받는 건 뒤에서 계속해 다음에 열 때 최신이 되게 해요.
     - 한 페이지는 한 버전으로: 모든 JSX 파일이 전역 이름을 나눠 써서, 새 index.html에 옛 app.js(또는 반대)가 섞이면
       앱이 열리지 않아요. 그래서 저장본 페이지를 받은 화면은 JS · CSS도 저장본을 쓰고(뒤에서 새로 받아 둬요),
       새 페이지를 받은 화면은 JS · CSS를 서버에서 끝까지 기다려 받아요 (3초에 끊지 않아요)
     - 페이지 이동은 앱 주소(./ · ./index.html)만 맡아요. 사진 · data/stores.json 같은 파일을 새 탭으로 열어도
       그 파일이 앱 화면 저장본을 덮어쓰지 않게요
   - 사진 · 아이콘: 저장본을 바로 쓰고 뒤에서 새로 받아 둬요 (stale-while-revalidate)
   - 버전을 고정한 CDN 파일(React · ReactDOM · Babel · Leaflet) · 글꼴: 한 번 받으면 저장본만 써요 (cache-first)
     주소에 버전이 들어 있어 내용이 바뀌지 않아요. 무결성 값(SRI) 검사는 브라우저가 그대로 해요.
   - 건드리지 않음: 지도 타일(OpenStreetMap) · 네이버 지도 · 길찾기 · /api/(제보) · GET이 아닌 요청

   이 파일의 동작을 바꾸면 VERSION을 올려 주세요. 새 서비스 워커가 바로 자리를 넘겨받고 옛 저장소를 지워요. */
const VERSION = "v1.3.0";
const APP_CACHE = `jehyumoa-app-${VERSION}`; // 앱 파일 (network-first)
const ASSET_CACHE = `jehyumoa-assets-${VERSION}`; // 사진 · 아이콘 · CDN · 글꼴
// 페이지(src/lib/data.js)가 직접 담는 제휴 데이터 저장본: DATA_URL이 다른 주소(다른 출처)여도 오프라인에서 열리게.
// 버전과 상관없이 남겨 둬요 (VERSION을 올려도 지우지 않음)
const DATA_CACHE = "jehyumoa-data";
const NETWORK_WAIT_MS = 3000; // 페이지(index.html)만 이만큼 기다려요
// 저장본 index.html을 받은 화면(탭)들의 id. 이 화면의 JS · CSS도 저장본으로 줘서 버전이 섞이지 않게 해요
const cachedShellClients = new Set();

const SCOPE = new URL("./", self.registration.scope);
const INDEX_URL = SCOPE.href; // 해시 주소(#/list · #/store/…)는 서버에 가지 않아서 모든 화면이 같은 index.html이에요
const API_PATH = new URL("api/", SCOPE).pathname;
const PINNED_CDN = /^https:\/\/cdn\.jsdelivr\.net\/npm\/(@[^/]+\/)?[^/@]+@\d[^/]*\//; // 버전이 붙은 주소만
const APP_FILE = /\.(?:html|js|css|json|webmanifest)$/;
/* 아이콘은 이름을 코드에서 조합해서(예: images/icons/${name}.svg) index.html만 읽어서는 알 수 없어요.
   모두 합쳐 27KB라 처음에 다 받아 둬요: 오프라인에서 아직 안 연 화면(상세 등)을 열어도 뒤로 · 전화 같은 버튼 그림이 보이게.
   images/icons/에 새 아이콘을 넣으면 여기에도 이름을 더해 주세요 (빠뜨려도 앱은 그대로고, 오프라인일 때 그 아이콘만 비어 보여요) */
const ICONS = (
  "arrow-up-down beer bookmark-detail bookmark-empty bookmark-on bookmark-tab-on bookmark check-14 check-blue-16 " +
  "check-green check chevron-down-blue chevron-down chevron-left chevron-right clock external-link info list-off " +
  "list-on locate map-off map-on map-pin-20 map-pin minus phone plus radio-off radio-on search share ticket " +
  "toggle-on user-off user-on users utensils x"
)
  .split(" ")
  .map((n) => `images/icons/${n}.svg`)
  .concat(["images/map/dot.svg", "images/map/tail.svg", "images/map/tail-selected.svg"]);
// 저장 안 된 그림을 오프라인에서 열면 깨진 그림 표시 대신 빈 그림으로
const BLANK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>';
const IMAGE_FILE = /\.(?:png|webp|svg|jpe?g|gif|ico)$/;

/** 이 요청을 어떻게 다룰지: "app" | "asset" | "immutable" | null(건드리지 않음) */
function kindOf(url) {
  if (url.origin === SCOPE.origin) {
    if (!url.pathname.startsWith(SCOPE.pathname) || url.pathname.startsWith(API_PATH)) return null;
    if (url.pathname === SCOPE.pathname || APP_FILE.test(url.pathname)) return "app";
    if (IMAGE_FILE.test(url.pathname)) return "asset";
    return null;
  }
  if (PINNED_CDN.test(url.href) || (url.hostname === "fonts.gstatic.com" && url.pathname.length > 1)) return "immutable";
  if (url.hostname === "fonts.googleapis.com" && url.pathname.startsWith("/css")) return "asset";
  return null;
}

/* 설치: index.html이 부르는 파일 · 가게 썸네일을 미리 받아 둬요.
   목록을 여기 따로 적지 않고 index.html에서 읽어서, 새 파일을 추가해도 이 파일은 고칠 필요가 없어요 */
self.addEventListener("install", (event) => {
  event.waitUntil(precache().catch((err) => console.warn("[제휴모아 SW] 미리 받기 일부 실패", err)));
  self.skipWaiting();
});

async function precache() {
  const res = await fetch(INDEX_URL, { cache: "no-cache" });
  if (!res.ok) return;
  const html = await res.clone().text();
  await (await caches.open(APP_CACHE)).put(INDEX_URL, res);
  const urls = [...html.matchAll(/\s(?:src|href)="([^"#]+)"/g)].map((m) => new URL(m[1], SCOPE).href);
  await cacheUrls(urls);
  // 아이콘 · 목록과 지도 핀의 가게 사진(작은 썸네일)도 같이: 오프라인 첫 화면이 빈 그림 없이 보이게 (큰 사진은 볼 때 받아요)
  const data = await caches.match(new URL("data/stores.json", SCOPE).href);
  const json = data ? await data.json().catch(() => null) : null;
  const photos = ((json && json.stores) || []).map((s) => s.photo).filter(Boolean);
  await cacheUrls(ICONS.concat(photos).map((p) => new URL(p, SCOPE).href));
}

/** 아직 저장 안 한 주소만 받아 저장해요. 하나가 실패해도(예: 로컬의 config.js 404) 나머지는 계속 */
async function cacheUrls(urls) {
  const app = await caches.open(APP_CACHE);
  const assets = await caches.open(ASSET_CACHE);
  await Promise.all(
    [...new Set(urls)].map(async (href) => {
      let url;
      try {
        url = new URL(href);
      } catch (e) {
        return;
      }
      const kind = kindOf(url);
      if (!kind) return;
      const cache = kind === "app" ? app : assets;
      if (await cache.match(url.href)) return;
      try {
        const same = url.origin === SCOPE.origin;
        const res = await fetch(new Request(url.href, { mode: same ? "same-origin" : "cors", credentials: same ? "same-origin" : "omit" }));
        if (res.ok) await cache.put(url.href, res);
      } catch (e) {
        /* 인터넷이 끊겼거나 없는 파일이면 건너뛰어요 */
      }
    })
  );
}

/* 첫 방문에는 서비스 워커가 생기기 전에 이미 받은 파일(아이콘 · 사진 · 라이브러리)이 있어요.
   페이지(src/boot.js)가 그 목록을 보내 주면 오프라인용으로 담아 둬요 */
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "cache-urls" && Array.isArray(event.data.urls)) {
    event.waitUntil(cacheUrls(event.data.urls));
  }
});

/* 새 버전이 자리를 잡으면 옛 저장소를 지우고, 이미 열린 페이지도 바로 맡아요 */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [APP_CACHE, ASSET_CACHE, DATA_CACHE];
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith("jehyumoa-") && !keep.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") {
    // 앱 주소로 여는 페이지만. 다른 파일(사진 · JSON · manifest)을 탭에서 열면 서비스 워커는 손대지 않아요
    const shell = url.origin === SCOPE.origin && (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + "index.html");
    if (shell) event.respondWith(networkFirst(event, req, INDEX_URL));
    return;
  }
  const kind = kindOf(url);
  if (kind === "app" && cachedShellClients.has(event.clientId)) event.respondWith(sameAsShell(event, req, url.href));
  else if (kind === "app") event.respondWith(networkFirst(event, req, url.href));
  else if (kind === "asset") event.respondWith(staleWhileRevalidate(event, req));
  else if (kind === "immutable") event.respondWith(cacheFirst(req));
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** 인터넷 먼저, 안 되면 저장본. 페이지(index.html)만 3초를 넘기면 저장본을 먼저 줘요 */
async function networkFirst(event, req, key) {
  const cache = await caches.open(APP_CACHE);
  const page = req.mode === "navigate";
  // 페이지 이동은 옵션을 줄 수 없어요. 나머지는 브라우저 캐시도 건너뛰고 서버에 확인해요 (늘 최신)
  const network = (page ? fetch(req) : fetch(req, { cache: "no-cache" })).then((res) => {
    // 앱 화면 저장본에는 HTML만 (혹시 다른 파일이 오더라도 앱 화면을 덮어쓰지 않게)
    const isHtml = (res.headers.get("content-type") || "").includes("text/html");
    if (res.ok && (key !== INDEX_URL || isHtml)) {
      const copy = res.clone();
      event.waitUntil(cache.put(key, copy));
    }
    return res;
  });
  const cached = await cache.match(key, { ignoreSearch: page });
  if (!cached) return network; // 처음 받는 파일은 기다려요
  event.waitUntil(network.catch(() => null)); // 저장본을 먼저 보여 줘도 받는 건 끝까지 해서 다음엔 최신
  const fresh = network.then((res) => (res.status >= 500 ? cached : res)).catch(() => cached);
  if (!page) return fresh; // JS · CSS · 데이터는 3초에 끊지 않아요 (새 페이지와 버전을 맞추려고)
  const res = await Promise.race([fresh, wait(NETWORK_WAIT_MS).then(() => cached)]);
  // 저장본 페이지를 준 화면은 기억해 둬요: 그 화면의 JS · CSS도 저장본으로 (sameAsShell)
  if (res === cached && event.resultingClientId) cachedShellClients.add(event.resultingClientId);
  return res;
}

/** 저장본 페이지를 받은 화면의 앱 파일: 저장본을 바로 주고(같은 버전), 뒤에서 새로 받아 다음에 열 때는 최신이 되게 해요 */
async function sameAsShell(event, req, key) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(key);
  if (!cached) return networkFirst(event, req, key); // 저장본이 없는 파일은 서버에서
  event.waitUntil(
    fetch(req, { cache: "no-cache" })
      .then((res) => res.ok && cache.put(key, res))
      .catch(() => null)
  );
  return cached;
}

/** 저장본을 바로 쓰고 뒤에서 새로 받아 둬요. 큰 사진을 아직 못 받았는데 인터넷이 없으면 같은 가게의 작은 사진으로 */
async function staleWhileRevalidate(event, req) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(req);
  const network = fetch(req).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      event.waitUntil(cache.put(req, copy));
    }
    return res;
  });
  if (cached) {
    event.waitUntil(network.catch(() => null));
    return cached;
  }
  try {
    return await network;
  } catch (err) {
    const thumb = /\/images\/stores\/([a-z0-9-]+)\.webp$/.exec(new URL(req.url).pathname);
    const small = thumb && !thumb[1].endsWith("-thumb") && (await cache.match(new URL(`images/stores/${thumb[1]}-thumb.webp`, SCOPE).href));
    if (small) return small;
    if (new URL(req.url).origin === SCOPE.origin && /\.svg$/.test(req.url)) {
      return new Response(BLANK_SVG, { headers: { "Content-Type": "image/svg+xml" } });
    }
    throw err;
  }
}

/** 버전 고정 파일: 저장본이 있으면 그것만 */
async function cacheFirst(req) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) await cache.put(req, res.clone());
  return res;
}
