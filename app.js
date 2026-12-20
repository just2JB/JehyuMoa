/* =========================================================
   제휴모아 · JehyuMoa — 앱 조립
   React 18 + Babel Standalone (README 개발 방식)
   화면 · 컴포넌트 · 데이터는 src/ 에 있고, 여기서는 상태와 라우팅을 묶어 그려요.
   불러오는 순서는 index.html 을 봐요.
   ========================================================= */

// 알림 설정 처음 값 (알림은 준비 중이라 설정만 저장해요 · 마이 페이지)
const DEFAULT_SETTINGS = { newDeal: true, favChange: true };

/** 늘 같은 함수(참조)를 돌려주지만, 부를 때는 마지막으로 그린 때의 fn을 실행해요.
    매장 줄(StoreRow · React.memo)에 넘기는 함수가 그릴 때마다 새로 만들어지면 memo가 소용없어서
    (검색어를 한 글자 칠 때마다 모든 줄을 다시 그려요) 이렇게 감싸요. 최신 상태는 그대로 읽어요 */
function useStableFn(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  return useMemo(() => (...args) => ref.current(...args), []);
}

/** 가게 이름 뒤 '을/를': 마지막 글자에 받침이 있으면 '을' (일미집을 · 이삭토스트를). 한글이 아니면 '을(를)' */
function withObjectJosa(name) {
  const last = name.replace(/[)\]\s]+$/, ""); // '동그라미(써클)'은 괄호 안 마지막 글자로 봐요
  const code = last.charCodeAt(last.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${name}을(를)`;
  return name + (code % 28 ? "을" : "를");
}

/* 실제 제휴(소프트웨어융합대학 학생회 LINK)를 넣으면서 기본 조건을 공학대학 → 소프트웨어융합대학으로 바꿨어요.
   예전 기본값(공학대학 · 2명 · 모두 같은 단과대)이 그대로 저장된 기기만 새 기본값으로 바꿔요. 직접 고른 조건은 그대로 둬요 */
(function migrateDefaultCond() {
  try {
    if (localStorage.getItem("jehyumoa:cond-v2")) return; // 한 번만 (나중에 공학대학 · 2명을 직접 고르면 그대로 둬요)
    localStorage.setItem("jehyumoa:cond-v2", "1");
    const saved = JSON.parse(localStorage.getItem("jehyumoa:cond") || "null");
    if (saved && saved.myCollege === "공학대학" && saved.people === 2 && saved.sameCollege === true) {
      localStorage.setItem("jehyumoa:cond", JSON.stringify(DEFAULT_COND));
    }
  } catch (e) {
    /* 저장 공간을 못 쓰면 그냥 넘어가요 */
  }
})();

function App() {
  const route = useRoute();
  // 상세(#/store/:id)를 열어도 뒤에는 마지막 탭 화면을 그대로 둬요
  const lastTab = useRef(route.tab || "list");
  if (route.tab) lastTab.current = route.tab;
  const tab = route.tab || lastTab.current;
  const detailId = route.storeId;
  // 제보 시트의 '개인정보 처리방침'처럼 시트 위에서 연 화면 이름. 시트 · 그 아래 상세 · 화면을 그대로 두고
  // 이 화면만 맨 위에 그려서, 뒤로 가면 쓰던 제보로 돌아가요 (시트가 닫히면 비워요)
  const [overSheet, setOverSheet] = useState(null);
  const sheetPage = route.page && route.page === overSheet ? route.page : null;
  // 한 단계 안 화면(#/recent · #/guide · #/reports · #/privacy · #/licenses). 그 위에서 상세를 열어도 아래에 그대로 둬요
  const lastPage = useRef(null);
  if (route.page && !sheetPage) lastPage.current = route.page;
  else if (route.tab) lastPage.current = null;
  const page = route.page && !sheetPage ? route.page : detailId || sheetPage ? lastPage.current : null;
  // 시트 위 화면을 보는 동안에는 시트 아래 상세도 그대로 둬요
  const lastDetail = useRef(null);
  if (detailId) lastDetail.current = detailId;
  else if (!sheetPage) lastDetail.current = null;
  const shownDetailId = detailId || (sheetPage ? lastDetail.current : null);
  // 앱 안에서 몇 단계 들어왔는지. 닫을 때 그만큼은 브라우저 뒤로가기와 같게 동작해요
  // (링크로 바로 들어왔으면 뒤로 갈 곳이 없으니 마지막 탭으로)
  const openedInApp = useRef(0);
  const setTab = (t) => navigate("/" + t);
  const closeLayer = () => {
    if (openedInApp.current > 0) {
      openedInApp.current -= 1;
      window.history.back();
    } else {
      navigate("/" + (detailId && page ? page : tab), { replace: true });
    }
  };
  const closeDetail = closeLayer;
  // 이미 그 화면이면 navigate가 아무것도 하지 않아서(방문 기록이 안 생겨요) 세지 않아요.
  // 세면 닫을 때 뒤로가기를 한 번 더 해서 앱 밖이나 엉뚱한 화면으로 나가요
  const openPage = (p) => {
    if (window.location.hash !== "#/" + p) openedInApp.current += 1;
    navigate("/" + p);
  };
  const [cond, setCond] = usePersistentState("cond", DEFAULT_COND);
  const [sort, setSort] = usePersistentState("sort", "distance");
  const [base, setBase] = usePersistentState("base", "gate");
  const [favorites, setFavorites] = usePersistentState("favorites", INITIAL_FAVORITES);
  const [settings, setSettings] = usePersistentState("settings", DEFAULT_SETTINGS);
  const [theme, setTheme] = useTheme(); // 화면 모드: "system" | "light" | "dark"
  const [recent, setRecent] = usePersistentState("recent", []);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("전체");
  const [overlay, setOverlay] = useState(null); // sort | base | condition | report | install-(ios · inapp · manual) | clear
  // 늦게 끝난 일(제보 보내기)이 그사이 바뀐 다른 창을 닫지 않게, 지금 열린 창을 그때그때 읽어요
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  // 겹친 창(시트 · 모달 · 메뉴)은 방문 기록에 없어서, 브라우저 · 안드로이드 뒤로가기로 화면이 바뀌면 같이 닫아요.
  // 그대로 두면 바뀐 화면 위에 창만 떠 있어요. 제보 시트 위에서 연 화면(개인정보 처리방침)을 오가는 건 빼요
  const prevRoute = useRef(route);
  useEffect(() => {
    const prev = prevRoute.current;
    prevRoute.current = route;
    const sheetHop = overSheet && (route.page === overSheet || prev.page === overSheet);
    if (overlay && !sheetHop) setOverlay(null);
  }, [route]);
  const [reportFor, setReportFor] = useState(null); // 제보할 가게 (null이면 일반 제보)
  const [sortAnchor, setSortAnchor] = useState({ top: 0, right: 16 });
  const [toast, setToast] = useState(null);
  const [myPos, setMyPos] = useState(null);
  const [demoLoc, setDemoLocOn] = useState(false); // PC 시연 패널의 가상 내 위치
  // 제휴 데이터 (data/stores.json) · null이면 불러오는 중
  const [stores, setStores] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null); // 데이터 기준일
  const [loadError, setLoadError] = useState(null);
  const load = () => {
    setLoadError(null);
    loadStores()
      .then((d) => {
        setStores(d.stores);
        setUpdatedAt(d.updatedAt);
      })
      .catch((e) => {
        console.error("[제휴모아] 제휴 데이터를 불러오지 못했어요. 인터넷 연결이나 config.js의 DATA_URL을 확인하세요.", e);
        setLoadError(e.message || "제휴 정보를 불러오지 못함");
      });
  };
  useEffect(load, []);
  // 스플래시(index.html)는 데이터가 준비되고 로고 그리기가 끝나면 앱 머리 로고 자리로 날아가며 나가요.
  // 못 불러왔으면 바로 비켜서 아래 '다시 시도' 화면을 보여 줘요 (src/components/Splash.js)
  useSplashExit(Boolean(stores), Boolean(loadError));
  // 전에 못 보낸 제보가 있으면 조용히 다시 보내요
  useEffect(() => {
    flushReports().then((n) => n > 0 && showToast(`보관해 둔 제보 ${n}건 보냄`));
  }, []);

  // 내 위치는 거리 계산(MY_POS)과 지도 파란 점(myPos)에 같이 써요
  const updateMyPos = (p) => {
    MY_POS = p;
    setMyPos(p);
  };
  const setDemoLoc = (on) => {
    setDemoLocOn(on);
    if (!on) {
      updateMyPos(null);
      if (base === "me") setBase("gate");
    }
  };
  const requestMyPos = (onOk, onFail) => {
    if (!navigator.geolocation) return onFail("위치를 지원하지 않는 브라우저");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        updateMyPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        onOk(MY_POS);
      },
      (err) => onFail(err.code === 1 ? "위치 권한 없음 · 정문 기준으로 표시" : "위치를 찾지 못함 · 정문 기준으로 표시"),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };
  const appRef = useRef(null);
  const sortBtnRef = useRef(null);
  const toastTimer = useRef(null);

  // tone "fav": 즐겨찾기와 이어지는 동작이라 버튼을 즐겨찾기 노랑으로 (나머지는 흰 글자 · 밑줄)
  const showToast = (message, action, onAction, tone) => {
    clearTimeout(toastTimer.current);
    setToast({ message, action, onAction, tone, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  const favSet = useMemo(() => new Set(favorites), [favorites]);
  // 마이 페이지 숫자: 지금 데이터에 있는 가게만 세요 (기간이 끝나 빠진 가게는 빼고)
  const storeIds = useMemo(() => new Set((stores || []).map((s) => s.id)), [stores]);
  const savedFavCount = favorites.filter((id) => storeIds.has(id)).length;
  const recentCount = recent.filter((id) => storeIds.has(id)).length;

  const toggleFav = useStableFn((store) => {
    if (favSet.has(store.id)) {
      setFavorites(favorites.filter((id) => id !== store.id));
      showToast(`${withObjectJosa(store.name)} 즐겨찾기에서 뺌`);
    } else {
      setFavorites([...favorites, store.id]);
      showToast(
        `${withObjectJosa(store.name)} 즐겨찾기에 담음`,
        "보기",
        () => {
          openedInApp.current = 0;
          // 누른 때의 화면으로 판단해요: 알림이 뜬 뒤 상세를 닫았으면 목록 기록을 덮어쓰지 않아야 뒤로가기가 앱 안에 남아요
          const now = parseRoute(window.location.hash);
          navigate("/favorites", { replace: Boolean(now.storeId || now.page) });
        },
        "fav"
      );
    }
  });

  const favCount = (store) => {
    const wasFav = INITIAL_FAVORITES.includes(store.id);
    const isFav = favSet.has(store.id);
    return store.favorites + (isFav && !wasFav ? 1 : 0) - (!isFav && wasFav ? 1 : 0);
  };

  const openDetail = useStableFn((id) => {
    if (window.location.hash !== "#/store/" + encodeURIComponent(id)) openedInApp.current += 1;
    navigate("/store/" + encodeURIComponent(id));
    setRecent((list) => [id, ...list.filter((r) => r !== id)].slice(0, 20));
  });

  const searchQuery = useMemo(() => makeQuery(query), [query]);

  // 조건 · 검색에 맞는 가게 (업종은 아직 안 거른 것). 업종 칩의 개수도 여기서 세요 (U7)
  const matched = useMemo(
    () => (stores || []).filter((s) => isEligible(s, cond) && searchRank(s, searchQuery) > 0),
    [stores, cond, searchQuery]
  );
  const categoryCounts = useMemo(() => {
    const counts = { 전체: matched.length };
    matched.forEach((s) => {
      counts[s.category] = (counts[s.category] || 0) + 1;
    });
    return counts;
  }, [matched]);
  const visible = useMemo(() => matched.filter((s) => category === "전체" || s.category === category), [matched, category]);

  // 고른 정렬은 유지하되, 검색 중에는 이름이 맞는 가게를 혜택만 맞는 가게보다 먼저
  const listStores = useMemo(() => {
    const sorted = sortStores(visible, sort, base);
    if (!searchQuery) return sorted;
    return sorted
      .map((s, i) => ({ s, i, r: searchRank(s, searchQuery) }))
      .sort((a, b) => b.r - a.r || a.i - b.i)
      .map((x) => x.s);
  }, [visible, sort, base, searchQuery, myPos]);
  // #/map/:id 로 들어온 가게는 검색 · 업종 때문에 빠져 있어도 지도에 보여요.
  // 지도 위에 상세 · 한 단계 안 화면을 열어도(주소에 탭이 없음) 지도의 focusId는 그대로 둬요.
  // 비우면 뒤로 돌아올 때 같은 가게가 '새로 들어온 것'처럼 다시 골라져서, 그사이 고른 핀이 풀리고 지도가 날아가요
  const lastMapFocus = useRef(null);
  // 상세의 '지도에서 보기'를 누른 횟수. 주소가 이미 같은 가게(#/map/:id)여도 누를 때마다 그 가게로 다시 날아가요
  // (그 사이 지도를 끌어 옮겼을 수 있어요). 뒤로 가기로 돌아올 때는 늘지 않아서 날아가지 않아요
  const [showOnMapSeq, setShowOnMapSeq] = useState(0);
  if (route.tab) lastMapFocus.current = route.tab === "map" ? route.focusId || null : null;
  const focusId = route.tab === "map" ? route.focusId || null : route.tab ? null : lastMapFocus.current;
  const mapStores = useMemo(() => {
    const extra = focusId && !listStores.some((s) => s.id === focusId) && (stores || []).find((s) => s.id === focusId);
    return extra ? [...listStores, extra] : listStores;
  }, [listStores, focusId, stores]);
  const favStores = useMemo(
    () => sortStores((stores || []).filter((s) => favSet.has(s.id) && isEligible(s, cond)), sort, base),
    [stores, favSet, cond, sort, base, myPos]
  );

  const openSort = () => {
    const btn = sortBtnRef.current;
    const app = appRef.current;
    if (btn && app) {
      const b = btn.getBoundingClientRect();
      const a = app.getBoundingClientRect();
      const z = appZoom(); // 화면 좌표 → 앱 안 좌표 (PC에서 줄였을 때)
      setSortAnchor({ top: (b.bottom - a.top) / z + 6, right: (a.right - b.right) / z });
    }
    setOverlay("sort");
  };

  // 매장 줄에 넘기는 값: 함수는 늘 같은 참조(useStableFn), 나머지는 글자 · 숫자라 memo가 바뀐 줄만 다시 그려요
  const rowProps = (s) => ({
    isFav: favSet.has(s.id),
    favCount: favCount(s),
    onToggleFav: toggleFav,
    onOpen: openDetail,
    cond,
    distText: formatDistance(distanceOf(s, base)),
  });

  const detailStore = shownDetailId && stores ? stores.find((s) => s.id === shownDetailId) : null;
  // 닫을 때도 들어온 방향으로 나가는 모습을 보여 주려고 잠깐 더 그려 둬요 (docs/motion.md M3)
  const detailP = usePresence(detailStore, 200);
  const overlayP = usePresence(overlay, 140);
  const pageP = usePresence(page, 200);
  const sheetPageP = usePresence(sheetPage, 200);
  const shownOverlay = overlayP.item;
  // 시트가 닫히면 '시트 위 화면' 표시도 끝나요
  useEffect(() => {
    if (!overlay) setOverSheet(null);
  }, [overlay]);

  const openReport = (store = null) => {
    setReportFor(store);
    setOverlay("report");
  };

  /* ---------- 마이 페이지: 이 기기 데이터 ----------
     작은 지우기는 바로 하고 토스트의 '되돌리기'로 되살려요. 전체 지우기만 확인 창을 거쳐요 */
  const clearRecent = () => {
    const before = recent;
    setRecent([]);
    showToast("최근 본 기록 지움", "되돌리기", () => setRecent(before));
  };
  const clearFavorites = () => {
    const before = favorites;
    setFavorites([]);
    showToast("즐겨찾기 비움", "되돌리기", () => setFavorites(before), "fav");
  };
  // 이 기기의 jehyumoa: 저장소를 모두 지우고 화면 상태도 처음 열었을 때로 (새로고침 없이).
  // 시연 뒤 처음 상태로 되돌리는 버튼이기도 해요 (README PC 시연 패널)
  const clearAllData = () => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("jehyumoa:"))
        .forEach((k) => localStorage.removeItem(k));
    } catch (e) {
      /* 저장소를 못 쓰는 브라우저면 지울 것도 없어요 */
    }
    notifyReports();
    setCond(DEFAULT_COND);
    setSort("distance");
    setBase("gate");
    setFavorites(INITIAL_FAVORITES);
    setSettings(DEFAULT_SETTINGS);
    setTheme("system");
    setRecent([]);
    if (!demoLoc) updateMyPos(null);
    setOverlay(null);
    showToast("이 기기 데이터 지움 · 처음 상태로 되돌림");
  };
  // 기본 정렬 줄을 누르면 그 줄 바로 아래에서 정렬 메뉴가 펼쳐져요 (화면 아래로 넘치지 않게)
  const openSortFrom = (el) => {
    const app = appRef.current;
    if (el && app) {
      const b = el.getBoundingClientRect();
      const a = app.getBoundingClientRect();
      const z = appZoom();
      setSortAnchor({ top: Math.max(8, Math.min((b.bottom - a.top) / z + 4, a.height / z - 260)), right: 16 });
    }
    setOverlay("sort");
  };

  /* 한 단계 안 화면 그리기. top: 제보 시트 위에서 연 화면 */
  const renderPage = (p, leaving, top = false) => {
    if (p === "recent")
      return (
        <RecentScreen
          stores={stores}
          recent={recent}
          base={base}
          rowProps={rowProps}
          leaving={leaving}
          onClose={closeLayer}
          onClear={clearRecent}
          goList={() => {
            openedInApp.current = 0;
            navigate("/list", { replace: true });
          }}
        />
      );
    if (p === "guide")
      return <GuideScreen updatedAt={updatedAt} leaving={leaving} onClose={closeLayer} onReport={() => openReport()} onOpenPrivacy={() => openPage("privacy")} />;
    if (p === "reports") return <ReportsScreen stores={stores} leaving={leaving} onClose={closeLayer} onReport={() => openReport()} showToast={showToast} />;
    if (p === "privacy")
      return (
        <PrivacyScreen
          leaving={leaving}
          top={top}
          onClose={closeLayer}
          // 시트 위에서 열었으면 뒤로 가서 쓰던 제보를 이어 써요
          onReport={top ? closeLayer : () => openReport()}
        />
      );
    if (p === "licenses") return <LicensesScreen leaving={leaving} onClose={closeLayer} />;
    return null;
  };

  // 지금 탭을 다시 누르면 맨 위로 (움직임 줄이기를 켰으면 바로)
  const scrollTabTop = () => {
    const el = appRef.current && appRef.current.querySelector(".tab-view > .screen");
    if (el) el.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  // 탭마다 어디까지 내려 봤는지 기억해요. 탭 화면은 탭을 바꿀 때 새로 그려져서(M10) 그냥 두면 늘 맨 위로 가요.
  // 즐겨찾기에 다녀와도 목록은 보던 가게 자리 그대로예요
  const tabScroll = useRef({});
  const hasStores = !!stores;
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;
    // 스크롤 이벤트는 위로 전해지지 않아서 잡는 단계(capture)에서 들어요
    const onScroll = (e) => {
      const el = e.target;
      if (el && el.parentElement && el.parentElement.classList.contains("tab-view")) tabScroll.current[tab] = el.scrollTop;
    };
    app.addEventListener("scroll", onScroll, true);
    return () => app.removeEventListener("scroll", onScroll, true);
  }, [tab, hasStores]);
  useLayoutEffect(() => {
    const el = appRef.current && appRef.current.querySelector(".tab-view > .screen");
    if (el) el.scrollTop = tabScroll.current[tab] || 0;
  }, [tab, hasStores]);

  // 주소가 비었거나 모르는 화면·가게면 목록으로
  useEffect(() => {
    // 가게 데이터를 다 불러온 뒤에만 '없는 가게'로 판단해요
    if (!window.location.hash || route.unknown || (detailId && stores && !detailStore)) navigate("/list", { replace: true });
  }, [route, stores]);

  useEffect(() => {
    if (base === "me") requestMyPos(() => {}, () => setBase("gate"));
  }, []);

  // ESC로 맨 위 레이어 닫기
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (sheetPage) closeLayer(); // 시트 위 화면이 맨 위
      else if (overlay) setOverlay(null);
      else if (detailId || route.page) closeLayer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay, detailId, route.page, sheetPage]);

  const shared = {
    cond,
    sort,
    base,
    sortBtnRef,
    rowProps,
    categoryCounts,
    noData: stores ? stores.length === 0 : false, // 기간 안의 제휴가 하나도 없어요 (학기 사이 등) → 조건 탓이 아니라고 안내
    onOpenSort: openSort,
    onOpenCondition: () => setOverlay("condition"),
  };

  // 데이터를 불러오는 중이거나 실패했을 때
  if (!stores) {
    return (
      <div className="app" ref={appRef}>
        <div className="load-state">
          {loadError ? (
            <>
              <h2>{loadError}</h2>
              <p>인터넷 연결 확인 후 다시 시도</p>
              <button className="btn-primary" onClick={load}>
                다시 시도
              </button>
            </>
          ) : (
            <p>제휴 정보 불러오는 중</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="app" ref={appRef}>
      {/* 탭끼리는 방향이 없어서 밀지 않고 겹쳐 바꿔요: 페이드 스루 (M10) */}
      <div className="tab-view" key={tab}>
      <ScreenBoundary>
      {tab === "list" && (
        <ListScreen
          {...shared}
          stores={listStores}
          searchQuery={searchQuery}
          myPos={myPos}
          query={query}
          setQuery={setQuery}
          category={category}
          setCategory={setCategory}
          onResetFilters={() => {
            setQuery("");
            setCategory("전체");
          }}
        />
      )}
      {tab === "map" && (
        <MapScreen
          {...shared}
          stores={mapStores}
          focusId={focusId}
          focusSeq={showOnMapSeq}
          onLocate={requestMyPos}
          onMyPos={updateMyPos}
          watchGps={!demoLoc}
          followMe={demoLoc}
          showToast={showToast}
          searchQuery={searchQuery}
          myPos={myPos}
          query={query}
          setQuery={setQuery}
          category={category}
          setCategory={setCategory}
        />
      )}
      {tab === "favorites" && <FavoritesScreen {...shared} stores={favStores} savedCount={savedFavCount} goList={() => setTab("list")} />}
      {tab === "my" && (
        <MyScreen
          cond={cond}
          sort={sort}
          base={base}
          favCount={savedFavCount}
          recentCount={recentCount}
          settings={settings}
          setSettings={setSettings}
          theme={theme}
          setTheme={setTheme}
          updatedAt={updatedAt}
          onOpenCondition={() => setOverlay("condition")}
          onOpenSortSetting={openSortFrom}
          onOpenBase={() => setOverlay("base")}
          goFavorites={() => setTab("favorites")}
          goRecent={() => openPage("recent")}
          goReports={() => openPage("reports")}
          goGuide={() => openPage("guide")}
          goPrivacy={() => openPage("privacy")}
          goLicenses={() => openPage("licenses")}
          onReport={() => openReport()}
          onInstallGuide={(kind) => setOverlay("install-" + kind)}
          onClearRecent={clearRecent}
          onClearFavorites={clearFavorites}
          onClearAll={() => setOverlay("clear")}
          showToast={showToast}
        />
      )}
      </ScreenBoundary>
      </div>

      <TabBar
        tab={tab}
        setTab={(t) => {
          openedInApp.current = 0;
          navigate("/" + t, { replace: Boolean(detailId || route.page) });
        }}
        onReselect={scrollTabTop}
      />

      {pageP.item && renderPage(pageP.item, pageP.leaving)}

      {detailP.item && (
        <>
          <div className={`detail-scrim ${detailP.leaving ? "is-leaving" : ""}`} aria-hidden="true" />
          <DetailScreen
            key={detailP.item.id}
            store={detailP.item}
            leaving={detailP.leaving}
            cond={cond}
            base={base}
            isFav={favSet.has(detailP.item.id)}
            onToggleFav={() => toggleFav(detailP.item)}
            onClose={closeDetail}
            onShowOnMap={() => {
              setShowOnMapSeq((n) => n + 1);
              navigate("/map/" + encodeURIComponent(detailP.item.id));
            }}
            onReport={() => openReport(detailP.item)}
            showToast={showToast}
          />
        </>
      )}

      <div className={`layer ${overlayP.leaving ? "is-leaving" : ""}`}>
      {shownOverlay === "sort" && (
        <SortMenu
          sort={sort}
          base={base}
          anchor={sortAnchor}
          onPick={(k) => {
            setSort(k);
            setOverlay(null);
          }}
          onOpenBase={() => setOverlay("base")}
          onClose={() => setOverlay(null)}
        />
      )}
      {shownOverlay === "base" && (
        <BaseModal
          base={base}
          onClose={() => setOverlay(null)}
          onApply={(b) => {
            setOverlay(null);
            setSort("distance");
            if (b === "me") {
              requestMyPos(
                () => {
                  setBase("me");
                  showToast("지금 내 위치에서 가까운 순으로 표시");
                },
                (msg) => {
                  setBase("gate");
                  showToast(msg);
                }
              );
            } else {
              setBase(b);
            }
          }}
        />
      )}
      {shownOverlay === "report" && (
        <ReportSheet
          store={reportFor}
          onClose={() => setOverlay(null)}
          // 개인정보 처리방침 화면에서 연 시트면 링크를 빼요 (같은 화면이 한 번 더 쌓여요)
          onOpenPrivacy={
            route.page === "privacy"
              ? undefined
              : () => {
                  setOverSheet("privacy");
                  openPage("privacy");
                }
          }
          // open: 보내는 동안 시트를 닫지 않았는지. 늦게 끝나도 결과 알림은 보여 주고,
          // 시트는 아직 그 시트가 열려 있을 때만 닫아요 (그사이 연 다른 창을 닫지 않게)
          onDone={(result, open) => {
            if (result === "failed") {
              // 내용이 틀려 받지 않았어요: 시트와 적은 내용을 그대로 두고 고쳐서 다시 보낼 수 있게
              showToast("제보를 보내지 못함 · 내용 확인 필요");
              return;
            }
            if (open && overlayRef.current === "report") setOverlay(null);
            if (result === "sent") showToast("제보 보냄");
            else showToast("보낼 수 없어 기기에 보관함 · 다음에 앱을 열 때 보냄");
          }}
        />
      )}
      {typeof shownOverlay === "string" && shownOverlay.startsWith("install-") && (
        <InstallGuideModal kind={shownOverlay.slice(8)} onClose={() => setOverlay(null)} />
      )}
      {shownOverlay === "clear" && <ClearDataModal onConfirm={clearAllData} onClose={() => setOverlay(null)} />}
      {shownOverlay === "condition" && (
        <ConditionModal
          cond={cond}
          onClose={() => setOverlay(null)}
          onApply={(c) => {
            setCond(c);
            setOverlay(null);
            showToast(`${conditionLabel(c)} 조건으로 표시`);
          }}
        />
      )}
      </div>

      <Toast
        toast={toast}
        onAction={() => {
          if (toast && toast.onAction) toast.onAction();
          setToast(null);
        }}
      />

      {/* 제보 시트 위에서 연 화면 (개인정보 처리방침): 시트보다 위 */}
      {sheetPageP.item && renderPage(sheetPageP.item, sheetPageP.leaving, true)}
    </div>
    {/* PC 시연 패널: 넓은 화면에서만 앱 화면 바깥에 보여요. PC에 없는 가상 내 위치만 있어요 */}
    <DemoPanel
      myPos={myPos}
      demoLoc={demoLoc}
      setDemoLoc={setDemoLoc}
      onMove={updateMyPos}
      onUseAsBase={() => {
        setBase("me");
        setSort("distance");
        showToast("가상 위치에서 가까운 순으로 표시");
      }}
    />
    </>
  );
}

const container = document.getElementById("root");
const root = ReactDOM.createRoot(container);
root.render(<App />);
