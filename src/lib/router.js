/* 해시 라우팅
   라이브러리 없이 주소 # 뒤를 화면으로 써요. Live Server 같은 정적 서버에서도 새로고침 · 뒤로가기 · 링크 공유가 돼요.
   #/list · #/map · #/map/:id(그 가게 핀을 고른 지도) · #/favorites · #/my · #/store/:id
   탭 위에 한 단계 들어가는 화면(마이 페이지에서): #/recent 최근 본 가게 · #/guide 이용 안내 · #/reports 내 제보 내역
   · #/privacy 개인정보 처리방침 · #/licenses 오픈소스 라이선스 */

const TABS = ["list", "map", "favorites", "my"];
const PAGES = ["recent", "guide", "reports", "privacy", "licenses"];

function parseRoute(hash) {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "store" && parts[1]) return { tab: null, storeId: decodeURIComponent(parts[1]) };
  if (PAGES.includes(parts[0])) return { tab: null, storeId: null, page: parts[0] };
  if (parts[0] === "map" && parts[1]) return { tab: "map", storeId: null, focusId: decodeURIComponent(parts[1]) };
  return { tab: TABS.includes(parts[0]) ? parts[0] : "list", storeId: null, unknown: parts.length > 0 && !TABS.includes(parts[0]) };
}

function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

/** 화면 이동. replace면 방문 기록을 남기지 않아요 (뒤로가기로 돌아오지 않음) */
function navigate(path, { replace = false } = {}) {
  const url = "#" + path;
  if (window.location.hash === url) return;
  if (replace) {
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = path;
  }
}
