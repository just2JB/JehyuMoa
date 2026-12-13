/* =========================================================
   제휴모아 · JehyuMoa — 앱 조립
   React 18 + Babel Standalone (README 개발 방식)
   화면 · 컴포넌트 · 데이터는 src/ 에 있고, 여기서는 상태와 라우팅을 묶어 그려요.
   불러오는 순서는 index.html 을 봐요.
   ========================================================= */

function App() {
  const route = useRoute();
  // 상세(#/store/:id)를 열어도 뒤에는 마지막 탭 화면을 그대로 둬요
  const lastTab = useRef(route.tab || "list");
  if (route.tab) lastTab.current = route.tab;
  const tab = route.tab || lastTab.current;
  const detailId = route.storeId;
  // 최근 본 가게 · 이용 안내(#/recent · #/guide). 그 위에서 상세를 열어도 아래에 그대로 둬요
  const lastPage = useRef(null);
  if (route.page) lastPage.current = route.page;
  else if (route.tab) lastPage.current = null;
  const page = route.page || (detailId ? lastPage.current : null);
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
  const openPage = (p) => {
    openedInApp.current += 1;
    navigate("/" + p);
  };
  const [cond, setCond] = usePersistentState("cond", DEFAULT_COND);
  const [sort, setSort] = usePersistentState("sort", "distance");
  const [base, setBase] = usePersistentState("base", "gate");
  const [favorites, setFavorites] = usePersistentState("favorites", INITIAL_FAVORITES);
  const [settings, setSettings] = usePersistentState("settings", { newDeal: true, favChange: true });
  const [recent, setRecent] = usePersistentState("recent", []);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("전체");
  const [overlay, setOverlay] = useState(null); // sort | base | condition | report
  const [reportFor, setReportFor] = useState(null); // 제보할 가게 (null이면 일반 제보)
  const [sortAnchor, setSortAnchor] = useState({ top: 0, right: 16 });
  const [toast, setToast] = useState(null);
  const [splash, setSplash] = useState(true);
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
      .catch((e) => setLoadError(e.message || "데이터를 불러오지 못했어요"));
  };
  useEffect(load, []);
  // 전에 못 보낸 제보가 있으면 조용히 다시 보내요
  useEffect(() => {
    flushReports().then((n) => n > 0 && showToast(`보관해 둔 제보 ${n}건을 보냈어요`));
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
    if (!navigator.geolocation) return onFail("이 브라우저는 위치를 지원하지 않아요");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        updateMyPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        onOk(MY_POS);
      },
      (err) => onFail(err.code === 1 ? "위치 권한이 없어 정문 기준으로 보여 드려요" : "위치를 찾지 못해 정문 기준으로 보여 드려요"),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };
  const appRef = useRef(null);
  const sortBtnRef = useRef(null);
  const toastTimer = useRef(null);

  const showToast = (message, action, onAction) => {
    clearTimeout(toastTimer.current);
    setToast({ message, action, onAction, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const toggleFav = (store) => {
    if (favSet.has(store.id)) {
      setFavorites(favorites.filter((id) => id !== store.id));
      showToast(`${store.name}을(를) 즐겨찾기에서 뺐어요`);
    } else {
      setFavorites([...favorites, store.id]);
      showToast(`${store.name}을(를) 즐겨찾기에 담았어요`, "보기", () => {
        openedInApp.current = 0;
        navigate("/favorites", { replace: Boolean(detailId || route.page) });
      });
    }
  };

  const favCount = (store) => {
    const wasFav = INITIAL_FAVORITES.includes(store.id);
    const isFav = favSet.has(store.id);
    return store.favorites + (isFav && !wasFav ? 1 : 0) - (!isFav && wasFav ? 1 : 0);
  };

  const openDetail = (id) => {
    openedInApp.current += 1;
    navigate("/store/" + encodeURIComponent(id));
    setRecent([id, ...recent.filter((r) => r !== id)].slice(0, 20));
  };

  const searchQuery = useMemo(() => makeQuery(query), [query]);

  const visible = useMemo(() => {
    return (stores || []).filter((s) => isEligible(s, cond))
      .filter((s) => category === "전체" || s.category === category)
      .filter((s) => searchRank(s, searchQuery) > 0);
  }, [stores, cond, category, searchQuery]);

  // 고른 정렬은 유지하되, 검색 중에는 이름이 맞는 가게를 혜택만 맞는 가게보다 먼저
  const listStores = useMemo(() => {
    const sorted = sortStores(visible, sort, base);
    if (!searchQuery) return sorted;
    return sorted
      .map((s, i) => ({ s, i, r: searchRank(s, searchQuery) }))
      .sort((a, b) => b.r - a.r || a.i - b.i)
      .map((x) => x.s);
  }, [visible, sort, base, searchQuery, myPos]);
  // #/map/:id 로 들어온 가게는 검색 · 업종 때문에 빠져 있어도 지도에 보여요
  const focusId = route.focusId || null;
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
      setSortAnchor({ top: b.bottom - a.top + 6, right: a.right - b.right });
    }
    setOverlay("sort");
  };

  const rowProps = (s) => ({
    isFav: favSet.has(s.id),
    favCount: favCount(s),
    onToggleFav: () => toggleFav(s),
    onOpen: openDetail,
  });

  const detailStore = detailId && stores ? stores.find((s) => s.id === detailId) : null;
  // 닫을 때도 들어온 방향으로 나가는 모습을 보여 주려고 잠깐 더 그려 둬요 (docs/motion.md M3)
  const detailP = usePresence(detailStore, 200);
  const overlayP = usePresence(overlay, 140);
  const pageP = usePresence(page, 200);
  const shownOverlay = overlayP.item;

  // 지금 탭을 다시 누르면 맨 위로 (움직임 줄이기를 켰으면 바로)
  const scrollTabTop = () => {
    const el = appRef.current && appRef.current.querySelector(".tab-view > .screen");
    if (el) el.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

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
      if (overlay) setOverlay(null);
      else if (detailId || route.page) closeLayer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [overlay, detailId, route.page]);

  const shared = {
    cond,
    sort,
    base,
    sortBtnRef,
    rowProps,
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
              <p>인터넷 연결이나 데이터 파일 위치(config.js의 DATA_URL)를 확인해 주세요.</p>
              <button className="btn-primary" onClick={load}>
                다시 시도
              </button>
            </>
          ) : (
            <p>제휴 정보를 불러오는 중이에요</p>
          )}
        </div>
        {splash && <Splash onDone={() => setSplash(false)} />}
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
          updatedAt={updatedAt}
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
      {tab === "favorites" && <FavoritesScreen {...shared} stores={favStores} goList={() => setTab("list")} />}
      {tab === "my" && (
        <MyScreen
          cond={cond}
          sort={sort}
          base={base}
          favCount={favorites.length}
          recentCount={recent.length}
          settings={settings}
          setSettings={setSettings}
          onOpenCondition={() => setOverlay("condition")}
          onOpenSortSetting={() => {
            setSortAnchor({ top: 280, right: 16 });
            setOverlay("sort");
          }}
          onOpenBase={() => setOverlay("base")}
          goFavorites={() => setTab("favorites")}
          goRecent={() => openPage("recent")}
          goGuide={() => openPage("guide")}
          updatedAt={updatedAt}
          onReport={() => {
            setReportFor(null);
            setOverlay("report");
          }}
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

      {pageP.item === "recent" && (
        <RecentScreen
          stores={stores}
          recent={recent}
          base={base}
          rowProps={rowProps}
          leaving={pageP.leaving}
          onClose={closeLayer}
          onClear={() => {
            setRecent([]);
            showToast("최근 본 가게 기록을 지웠어요");
          }}
          goList={() => {
            openedInApp.current = 0;
            navigate("/list", { replace: true });
          }}
        />
      )}
      {pageP.item === "guide" && (
        <GuideScreen
          updatedAt={updatedAt}
          leaving={pageP.leaving}
          onClose={closeLayer}
          onReport={() => {
            setReportFor(null);
            setOverlay("report");
          }}
        />
      )}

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
            onShowOnMap={() => navigate("/map/" + encodeURIComponent(detailP.item.id))}
            onReport={() => {
              setReportFor(detailP.item);
              setOverlay("report");
            }}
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
                  showToast("지금 내 위치에서 가까운 순으로 보여 드려요");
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
          onDone={(result) => {
            setOverlay(null);
            if (result === "sent") showToast("제보를 보냈어요. 고마워요!");
            else if (result === "queued") showToast("지금은 보낼 수 없어 기기에 보관했어요. 다음에 앱을 열 때 보내요");
            else showToast("제보를 보내지 못했어요. 내용을 확인해 주세요");
          }}
        />
      )}
      {shownOverlay === "condition" && (
        <ConditionModal
          cond={cond}
          onClose={() => setOverlay(null)}
          onApply={(c) => {
            setCond(c);
            setOverlay(null);
            showToast(`${conditionLabel(c)} 조건으로 보여 드려요`);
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

      {splash && <Splash onDone={() => setSplash(false)} />}
    </div>
    {/* PC 시연 패널: 넓은 화면에서만 앱 화면 바깥에 보여요 */}
    <DemoPanel
      stores={stores}
      tab={detailId || route.page ? null : tab}
      myPos={myPos}
      demoLoc={demoLoc}
      setDemoLoc={setDemoLoc}
      onMove={updateMyPos}
      openStore={openDetail}
      onUseAsBase={() => {
        setBase("me");
        setSort("distance");
        showToast("가상 위치에서 가까운 순으로 보여 드려요");
      }}
    />
    </>
  );
}

const container = document.getElementById("root");
const root = ReactDOM.createRoot(container);
root.render(<App />);
