/* ---------- 지도보기 (실제 지도) ----------
   목록과 같은 조건의 가게를 Figma '지도 썸네일 핀'으로 보여 줘요.
   - 지도가 화면 전체를 써요. 위에는 지도 위에 뜬 얇은 머리(로고 · 검색 · 조건 · 업종),
     아래에는 엄지가 닿는 줄(목록 · 학교 주변 전체 보기 · 내 위치)
   - 처음 열면 조건에 맞는 가게 전부와 정문이 한 화면에 보이게 맞춰요 (#/map/:id면 그 가게로 날아가요)
   - 가까운 핀은 쌓인 카드 모양 + 숫자로 묶어요. 누르면 묶인 가게가 모두 카드로 떠요 (옆으로 넘기면 핀 사진도 바뀜)
   - 카드에서 바로 '길찾기'(네이버 지도 도보) · '상세 보기'
   - 검색 · 업종 · 조건이 바뀌면 결과가 다 보이게 지도를 다시 맞추고, 검색창 아래 결과를 누르면 그 가게로
   - 왼쪽 아래 '제휴 가게 N곳'을 누르면 아래에서 목록 시트 (손잡이를 끌어 내려 닫을 수 있어요)
   지도 엔진(네이버 지도 · OpenStreetMap)은 src/lib/maps.js의 createMap()이 골라요. */
const MAP_START_ZOOM = 17;
const MAP_FIT_MAX_ZOOM = 18; // 가게가 한두 곳뿐일 때 너무 크게 확대되지 않게
const MAP_FIT_RADIUS = 1000; // 학교 주변 전체 보기: 정문에서 이만큼(m) 안의 가게만 맞춰요. 멀리 있는 가게 한 곳 때문에 지도가 너무 작아지지 않게
const CLUSTER_PX = 60; // 화면에서 이 거리보다 가까운 핀은 하나로 묶어요 (핀 44 + 숫자 배지가 겹치지 않게)
const FAR_M = 5000; // 내 위치가 정문에서 이보다 멀면 학교 주변을 보여 줘요
const MAX_DOTS = 7; // 묶음 카드가 이보다 많으면 점 대신 '3 / 67' 숫자로 보여 줘요
/* 핀은 좌표(꼬리 끝)에서 위로 솟아 있어요(고른 핀 54px 틀 + 꼬리 7px). 지도를 맞추거나 핀이 가렸는지 볼 때
   이만큼 더 비워야 뜬 머리 · 화면 끝에 잘리지 않아요 */
const PIN_UP = 62;
const PIN_SIDE = 28; // 핀 폭의 절반
const PIN_LIFT = 18; // 가게로 날아갈 때 좌표를 이만큼 아래에 둬야 핀 모양(위로 솟음) + 이름표(아래)가 가운데에 와요
const MAP_EDGE = 12; // 화면 끝 · 뜬 머리 · 카드와 핀 사이 여유
/* 내 위치 점은 가게 핀 · 묶음 숫자 · 정문 · 역 이름표보다 늘 위에 그려요.
   Leaflet은 화면 아래쪽 마커를 위에 그리고(세로 위치 + 이 값) 고른 핀이 1000이라, 그보다 훨씬 크게 둬요 */
const ME_Z = 20000;
const ME_EDGE = 16; // 내 위치 점(반지름 9px + 퍼지는 고리)과 뜬 머리 · 카드 · 버튼 줄 사이 여유
const ME_SETTLE_MS = 650; // 지도가 날아가는 0.5초가 끝난 뒤에 점이 가렸는지 재요

const ME_HTML = `<span class="map-me" role="img" aria-label="내 위치"></span>`;

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function pinHtml(store, count, on) {
  const size = on ? 48 : 38;
  const inner = store.photo
    ? `<img class="photo" src="${store.photo}" alt="" />`
    : `<img src="images/icons/${categoryIcon(store.category)}.svg" width="${Math.round(size * 0.44)}" height="${Math.round(size * 0.44)}" alt="" />`;
  // 처음 뜰 때 정문에서 가까운 핀부터 차례로 떨어져요 (100m마다 0.08초 · 최대 0.45초)
  const drop = Math.min(450, Math.round(metersBetween(store, BASES.gate) * 0.8));
  return `<div class="pin ${on ? "is-on" : ""} ${count > 1 ? "is-stack" : ""}" style="--drop:${drop}ms">
    <span class="pin-frame"><span class="thumb ${store.photo ? "" : "cat-" + store.category}" style="width:${size}px;height:${size}px">${inner}</span></span>
    <img class="pin-tail" src="images/map/${on ? "tail-selected" : "tail"}.svg" width="12" height="7" alt="" />
    ${count > 1 ? `<span class="pin-count">${count}</span>` : ""}
    ${on ? `<span class="pin-name">${escapeHtml(count > 1 ? `${store.name} 외 ${count - 1}곳` : store.name)}</span>` : ""}
  </div>`;
}

/** 지금 확대 수준에서 화면상 가까운 가게끼리 묶기 (목록 순서의 첫 가게가 대표) */
function clusterOnMap(map, stores) {
  const groups = [];
  stores.forEach((s) => {
    const pt = map.project(s);
    const g = groups.find((gr) => Math.hypot(gr.pt.x - pt.x, gr.pt.y - pt.y) < CLUSTER_PX);
    if (g) g.stores.push(s);
    else groups.push({ pt, stores: [s] });
  });
  return groups;
}

/* 지도 조작 버튼 아이콘 (Lucide 모양 · 글자색을 따라가요) */
const MAP_GLYPHS = {
  plus: ["M5 12h14", "M12 5v14"],
  minus: ["M5 12h14"],
  school: LANDMARK_GLYPHS.gate, // Lucide 'school': 학교 주변으로 돌아가기 (지도의 정문 이름표와 같은 모양)
};

function MapGlyph({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {MAP_GLYPHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/* 카드 넘기기를 PC 마우스로도: 손가락 스와이프는 브라우저 기본 스크롤(스냅)이 맡고,
   마우스는 끌기 · 휠로 같은 동작을 해요. 놓으면 끈 방향의 다음 카드로 붙어요(스냅과 같은 결과).
   조금이라도 끌었으면 놓을 때 카드가 눌린 걸로 치지 않아요 (상세가 잘못 열리지 않게) */
const DRAG_CLICK_PX = 6; // 이보다 덜 움직이면 클릭
const DRAG_NEXT_PX = 40; // 이만큼 끌면 다음 카드로

function useMouseSwipe(ref) {
  const drag = useRef(null);
  const moved = useRef(false);

  const cards = () => Array.from(ref.current ? ref.current.children : []);
  const centerOf = (el) => el.offsetLeft + el.offsetWidth / 2 - ref.current.clientWidth / 2;
  const nearest = () => {
    const list = cards();
    let best = 0;
    list.forEach((c, i) => {
      if (Math.abs(centerOf(c) - ref.current.scrollLeft) < Math.abs(centerOf(list[best]) - ref.current.scrollLeft)) best = i;
    });
    return best;
  };
  const goTo = (i) => {
    const list = cards();
    const el = ref.current;
    if (!el || !list.length) return;
    const idx = Math.max(0, Math.min(list.length - 1, i));
    el.scrollTo({ left: centerOf(list[idx]), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || cards().length < 2) return;
    const el = ref.current;
    drag.current = { x: e.clientX, left: el.scrollLeft, from: nearest(), id: e.pointerId };
    moved.current = false;
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!moved.current && Math.abs(dx) > DRAG_CLICK_PX) {
      moved.current = true;
      ref.current.setPointerCapture(d.id);
      ref.current.classList.add("is-dragging"); // 끄는 동안은 스냅을 꺼야 손을 그대로 따라와요
    }
    if (moved.current) ref.current.scrollLeft = d.left - dx / appZoom(); // PC에서 줄였을 때도 마우스를 그대로 따라오게
  };
  const end = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    const el = ref.current;
    if (!moved.current) return;
    const dx = e.clientX - d.x;
    goTo(dx <= -DRAG_NEXT_PX ? d.from + 1 : dx >= DRAG_NEXT_PX ? d.from - 1 : d.from);
    // 부드럽게 붙는 동안 스냅이 다시 켜지면 가까운 카드로 툭 튀어서, 다 붙은 뒤에 켜요
    setTimeout(() => el.classList.remove("is-dragging"), 450);
  };
  // 끌고 난 뒤 따라오는 클릭은 버려요
  const onClickCapture = (e) => {
    if (moved.current) {
      e.stopPropagation();
      e.preventDefault();
      moved.current = false;
    }
  };
  // 마우스 휠(세로)로도 한 장씩
  const wheelLock = useRef(0);
  const onWheel = (e) => {
    if (cards().length < 2 || Math.abs(e.deltaY) < Math.abs(e.deltaX) || Math.abs(e.deltaY) < 4) return;
    const now = Date.now();
    if (now - wheelLock.current < 350) return;
    wheelLock.current = now;
    goTo(nearest() + (e.deltaY > 0 ? 1 : -1));
  };
  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: end,
    onPointerCancel: end,
    onClickCapture,
    onWheel,
    onDragStart: (e) => e.preventDefault(), // 사진이 끌려 나오지 않게
  };
}

function MapScreen(props) {
  const { stores, noData, base, rowProps, searchQuery, myPos, focusId, focusSeq = 0, query, setQuery, onLocate, onMyPos, watchGps = true, followMe = false, showToast } = props;
  const viewRef = useRef(null);
  const boxRef = useRef(null);
  const headRef = useRef(null);
  const bottomRef = useRef(null);
  const barRef = useRef(null);
  const listBtnRef = useRef(null);
  const gripRef = useRef(null);
  const mapRef = useRef(null);
  const storesRef = useRef(stores);
  storesRef.current = stores;
  const [zoom, setZoom] = useState(MAP_START_ZOOM);
  // 아래 카드로 띄운 가게들 (핀 하나면 1곳, 묶음이면 묶인 가게 모두) · 지금 보고 있는 카드 번호
  const [cardIds, setCardIds] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const cardsRef = useRef(null);
  const mouseSwipe = useMouseSwipe(cardsRef);
  const selected = cardIds[cardIndex] || cardIds[0] || null; // 핀 얼굴 · 강조가 되는 가게
  const showCards = (ids) => {
    setCardIds(ids);
    setCardIndex(0);
  };
  const setSelected = (id) => showCards(id ? [id] : []);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0); // '다시 시도'를 누를 때마다 지도를 새로 만들어요
  // 지도를 새로 만들 때마다 1씩 올라가요. 네이버 인증 실패 → OSM으로 바꿀 때 '준비됨'이 false→true로
  // 한 번에 묶여 바뀌면 React가 변화를 못 보고 새 지도에 핀을 안 그려서, 참/거짓 대신 번호를 써요
  const [mapGen, setMapGen] = useState(0);
  const [engine, setEngine] = useState(null); // "naver"면 아래 줄을 조금 더 올려 네이버 로고를 가리지 않아요
  const ready = mapGen > 0 && !!mapRef.current;
  // 첫 화면을 다 그렸는지. 그 전에는 '불러오는 중' 화면이 지도를 덮고, 다 그리면 걷히면서 핀이 차례로 떨어져요
  const [painted, setPainted] = useState(false);
  const loader = usePresence(!painted ? "on" : null, 320);
  const [revealing, setRevealing] = useState(false);
  const [forceOsm, setForceOsm] = useState(false); // 네이버 인증 실패 → OpenStreetMap으로 다시 만들기
  // 네이버 지도는 화면 모드가 바뀌면 그 스타일로 새로 만들어요 (OpenStreetMap은 CSS로 바뀌어서 그대로 둬요)
  const mapTheme = useMapTheme();
  const styleKey = naverMapOn() && !forceOsm ? mapTheme : "osm";
  // 지도 바탕(타일)을 못 받는 중인지. 지도 타일은 저장해 두지 않아서 오프라인이면 핀만 회색 바탕에 떠요.
  // 아무 말이 없으면 지도가 고장 난 줄 알아서, 아래 버튼 줄 위에 짧게 알려 줘요 (가게 위치 · 목록은 그대로 써요)
  const [offline, setOffline] = useState(typeof navigator.onLine === "boolean" ? !navigator.onLine : false);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [searching, setSearching] = useState(false); // 검색창에 입력 중
  const [listOpen, setListOpen] = useState(false);
  const sheet = usePresence(listOpen ? "open" : null, 180);
  const sheetDrag = useSheetDrag({ onClose: () => setListOpen(false) });
  // 지도 이동 요청. 카드가 뜨고 난 뒤(다음 그리기)에 가려진 자리를 재서 움직여야 핀이 카드 · 머리에 안 가려요
  const [flight, setFlight] = useState(null);

  /* 지도 위를 덮은 자리: 위 뜬 머리, 아래 버튼 줄 + 카드 (px). 이 사이가 핀이 온전히 보이는 곳이에요 */
  const insets = () => {
    const view = viewRef.current;
    const h = view ? view.clientHeight : 0;
    const w = view ? view.clientWidth : 0;
    const top = headRef.current ? headRef.current.offsetHeight : 0;
    const bottom = bottomRef.current ? h - bottomRef.current.offsetTop : 0;
    return { top, bottom, h, w };
  };
  // 가게를 모두 맞출 때 비워 둘 자리 (가로로 눕힌 폰처럼 아주 낮은 화면에서는 가게 볼 자리를 120px은 남겨요)
  const fitPad = () => {
    const { top, bottom, h } = insets();
    let t = top + PIN_UP + MAP_EDGE;
    let b = bottom + MAP_EDGE;
    const room = Math.max(0, h - 120);
    if (t + b > room && t + b > 0) {
      const k = room / (t + b);
      t *= k;
      b *= k;
    }
    // 마우스(PC)에서는 오른쪽 아래에 확대 · 축소 버튼이 더 있어서 그만큼 오른쪽을 더 비워요
    const zoomBox = viewRef.current && viewRef.current.querySelector(".map-zoom");
    const zoomW = zoomBox && zoomBox.offsetParent ? zoomBox.offsetWidth + 16 : 0;
    return { top: t, bottom: b, left: PIN_SIDE + MAP_EDGE, right: PIN_SIDE + Math.max(MAP_EDGE, zoomW) };
  };
  const fitAll = (animate) => {
    const m = mapRef.current;
    if (!m || !viewRef.current || !viewRef.current.clientHeight) return;
    const near = storesRef.current.filter((s) => metersBetween(s, BASES.gate) <= MAP_FIT_RADIUS);
    // 주변에 한 곳도 없으면(검색 결과가 먼 가게뿐일 때) 그 가게들에 맞춰요
    m.fitTo([...(near.length ? near : storesRef.current), BASES.gate], fitPad(), { animate, maxZoom: MAP_FIT_MAX_ZOOM });
  };

  // 지도 만들기 (탭에 들어올 때 한 번 · 지도 파일은 처음 한 번만 내려받아요)
  useEffect(() => {
    let alive = true;
    let map = null;
    let timer = null;
    setFailed(false);
    setPainted(false);
    createMap(boxRef.current, {
      center: basePoint(base),
      zoom: MAP_START_ZOOM,
      forceOsm,
      onZoom: (z) => setZoom(z),
      onClick: () => setSelected(null),
      onFail: () => alive && setForceOsm(true),
      onTiles: (ok) => alive && setTilesFailed(!ok),
      onPainted: () => alive && setPainted(true),
    }).then((m) => {
      if (!m) {
        if (alive) {
          setFailed(true);
          setPainted(true);
        }
        return;
      }
      if (!alive) {
        m.destroy();
        return;
      }
      map = m;
      mapRef.current = m;
      // 처음 화면: 고정 확대 대신 조건에 맞는 가게 전부 + 정문이 한눈에 보이게 (움직이지 않고 바로)
      fitAll(false);
      setEngine(m.engine);
      setZoom(m.getZoom());
      setMapGen((g) => g + 1);
      // 탭 전환 직후 크기가 0일 수 있어 한 번 더 맞춰요
      timer = setTimeout(() => m.relayout(), 0);
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      if (map) map.destroy();
      mapRef.current = null;
    };
  }, [forceOsm, retry, styleKey]);

  // 그리기 끝 신호가 안 와도 지도가 뜬 지 2.5초 뒤에는 걷어요 (계속 덮여 있으면 고장 난 줄 알아요)
  useEffect(() => {
    if (!ready || painted) return;
    const t = setTimeout(() => setPainted(true), 2500);
    return () => clearTimeout(t);
  }, [mapGen, painted]);
  useEffect(() => {
    if (!painted) return;
    setRevealing(true);
    const t = setTimeout(() => setRevealing(false), 1100);
    return () => clearTimeout(t);
  }, [painted]);

  // 인터넷이 끊기면 알리고, 돌아오면 못 받은 지도 바탕을 다시 받아요
  useEffect(() => {
    const goOff = () => setOffline(true);
    const goOn = () => {
      setOffline(false);
      setTilesFailed(false);
      if (mapRef.current) mapRef.current.reloadTiles();
    };
    window.addEventListener("offline", goOff);
    window.addEventListener("online", goOn);
    return () => {
      window.removeEventListener("offline", goOff);
      window.removeEventListener("online", goOn);
    };
  }, []);

  // 위치 권한을 이미 줬으면 지도를 여는 동안 내 위치를 따라가요 (권한을 새로 묻지는 않아요 · 묻는 건 버튼을 누를 때만)
  useEffect(() => {
    if (!watchGps || !navigator.geolocation || !navigator.permissions) return;
    let watchId = null;
    let alive = true;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((st) => {
        if (!alive || st.state !== "granted") return;
        watchId = navigator.geolocation.watchPosition(
          (p) => onMyPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
          () => {},
          { enableHighAccuracy: true, maximumAge: 10000 }
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, [watchGps]);

  const groups = useMemo(() => (mapRef.current ? clusterOnMap(mapRef.current, stores) : []), [stores, zoom, mapGen]);
  const cardStores = cardIds.map((id) => stores.find((s) => s.id === id)).filter(Boolean);
  const cardsKey = cardStores.map((s) => s.id).join(",");

  const goTo = (pt, z, kind = "pin") => setFlight({ pt, z, kind });
  const pick = (s) => {
    setSelected(s.id);
    goTo(s, Math.max(zoom, MAP_FIT_MAX_ZOOM));
  };

  // 이동 요청 처리: 카드가 뜬 뒤라 가려진 자리를 정확히 알아요
  useEffect(() => {
    const map = mapRef.current;
    if (!flight || !map) return;
    if (flight.kind === "fit") {
      fitAll(true);
      return;
    }
    const { top, bottom, h, w } = insets();
    const mid = (top - bottom) / 2; // 보이는 곳의 가운데가 지도 상자 가운데보다 얼마나 아래인지
    if (flight.kind === "reveal") {
      // 누른 핀이 카드 · 머리 · 화면 끝에 가렸을 때만 옮겨요 (보이는 핀을 눌렀는데 지도가 움직이면 어지러워요)
      const p = map.screenPoint(flight.pt);
      const hidden =
        p.y - PIN_UP < top + MAP_EDGE || p.y > h - bottom - MAP_EDGE || p.x < PIN_SIDE || p.x > w - PIN_SIDE;
      if (hidden) map.flyTo(flight.pt, map.getZoom(), mid + PIN_LIFT);
      return;
    }
    map.flyTo(flight.pt, flight.z, flight.kind === "pin" ? mid + PIN_LIFT : mid);
  }, [flight]);

  // 시연 패널로 가상 위치를 움직이면 지도가 내 위치를 따라가요
  useEffect(() => {
    if (followMe && ready && myPos) goTo(myPos, Math.max(zoom, MAP_START_ZOOM), "me");
  }, [myPos, followMe, mapGen]);

  // #/map/:id (상세의 '지도에서 보기'): 지도가 준비되면 그 가게로 부드럽게 날아가 핀을 골라요.
  // 가게 전체가 보이는 처음 화면에서 날아가므로 학교와 어느 쪽 · 얼마나 떨어졌는지 보여요 (M7).
  // 다른 탭에서 넘어오면 지도를 막 만든 참이라, 첫 화면을 다 그린 뒤에 날아요.
  // 그리는 중에 움직이라고 하면 네이버 지도가 무시해서 처음 화면(전체 보기)에 그대로 멈춰 있었어요
  useEffect(() => {
    if (!ready || !painted || !focusId) return;
    const s = stores.find((x) => x.id === focusId);
    if (s) pick(s);
  }, [mapGen, focusId, focusSeq, painted]);

  // 검색 · 업종 · 조건으로 가게 목록이 바뀌면 결과가 모두 보이게 다시 맞춰요.
  // 결과가 화면 밖에 있으면 '없다'고 오해해요 (M7). 검색은 입력을 멈춘 뒤(0.45초)에 맞춰요
  const idsKey = useMemo(() => stores.map((s) => s.id).sort().join(","), [stores]);
  const fitState = useRef({ key: null, focus: focusId });
  useEffect(() => {
    if (!ready) return;
    const last = fitState.current;
    fitState.current = { key: idsKey, focus: focusId };
    // 처음(만들 때 이미 맞춤) · 같은 목록 · '지도에서 보기'로 가게가 더해진 경우는 그대로 둬요
    if (last.key === null || last.key === idsKey || last.focus !== focusId || stores.length === 0) return;
    const t = setTimeout(() => {
      if (searchQuery && stores.length === 1) pick(stores[0]);
      else {
        setSelected(null);
        setFlight({ kind: "fit" });
      }
    }, searchQuery ? 450 : 120);
    return () => clearTimeout(t);
  }, [idsKey, ready]);

  // 검색 · 업종으로 카드의 가게가 모두 빠지면 카드를 닫아요
  useEffect(() => {
    if (cardIds.length && cardStores.length === 0) setSelected(null);
  }, [stores]);

  // 목록 시트: 열면 손잡이(닫기 버튼)로 포커스를 옮기고, 닫으면 연 버튼으로 돌려줘요. ESC로 닫기
  useEffect(() => {
    if (!listOpen) return;
    if (gripRef.current) gripRef.current.focus({ preventScroll: true });
    const onKey = (e) => e.key === "Escape" && (e.stopPropagation(), setListOpen(false));
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (listBtnRef.current && document.activeElement && document.activeElement.closest(".map-sheet")) {
        listBtnRef.current.focus({ preventScroll: true });
      }
    };
  }, [listOpen]);

  // 주요 위치: 정문 · 한대앞역 · 중앙역 (#51 · 지도를 새로 만들 때 한 번).
  // 이름표를 누르면 그 자리를 가운데로 가져와요 (멀리 보고 있었으면 가게가 보일 만큼 확대). 떠 있던 카드는 닫아요
  useEffect(() => {
    if (!ready) return;
    mapRef.current.setMarkers(
      landmarkMarkers((p) => {
        setSelected(null);
        setFlight({ pt: p, z: Math.max(mapRef.current ? mapRef.current.getZoom() : MAP_START_ZOOM, MAP_START_ZOOM), kind: "place" });
      }),
      "base"
    );
  }, [mapGen]);

  // 내 위치 점: GPS로 자주 바뀌어서 가게 핀과 따로 갱신해요 (점 하나만 옮겨요)
  useEffect(() => {
    if (!ready) return;
    const list = myPos ? [{ key: "me", lat: myPos.lat, lng: myPos.lng, anchor: "center", size: [18, 18], z: ME_Z, html: ME_HTML }] : [];
    mapRef.current.setMarkers(list, "me");
  }, [myPos, mapGen]);

  /* 내 위치 점이 위 뜬 머리 · 아래 버튼 줄 · 가게 카드 밑에 들어가 가렸으면, 보이는 곳 끝까지만 지도를 살짝 밀어요.
     - 내 위치가 바뀔 때 · 카드가 뜨거나 바뀔 때 · 앱이 지도를 옮긴 뒤에만 재요. 손으로 끌어 옮긴 지도는 되돌리지 않아요
     - 점이 아예 화면 밖이면 다른 곳을 보는 중이라 그대로 둬요
     - 카드로 보고 있는 가게 핀이 있으면, 밀었을 때 그 핀이 가려지지 않을 때만 밀어요 (보고 있는 가게가 먼저) */
  const meKey = myPos ? `${myPos.lat.toFixed(5)},${myPos.lng.toFixed(5)}` : "";
  useEffect(() => {
    if (!ready || !painted || !myPos) return;
    const t = setTimeout(() => {
      const map = mapRef.current;
      if (!map || !map.panBy) return;
      const { top, bottom, h, w } = insets();
      const p = map.screenPoint(myPos);
      if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) return;
      const lo = top + ME_EDGE;
      const hi = h - bottom - ME_EDGE;
      if (hi <= lo) return;
      const dy = p.y < lo ? p.y - lo : p.y > hi ? p.y - hi : 0; // +면 지도 내용을 위로, -면 아래로
      if (!dy) return;
      const g = selected && groups.find((x) => x.stores.some((s) => s.id === selected));
      if (g) {
        const pin = map.screenPoint(g.stores.length > 1 ? averagePoint(g.stores) : g.stores[0]);
        const y = pin.y - dy;
        if (y - PIN_UP < top + MAP_EDGE || y > h - bottom - MAP_EDGE) return;
      }
      map.panBy(0, dy);
    }, ME_SETTLE_MS);
    return () => clearTimeout(t);
  }, [meKey, cardsKey, flight, ready, painted]);

  // 가게 핀: 바뀐 핀만 고쳐요 (key = 묶인 가게들)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setMarkers(
      groups.map((g) => {
        // 고른 가게가 묶음 안에 있으면 그 가게 사진이 핀 얼굴이 돼요
        const s = g.stores.find((x) => x.id === selected) || g.stores[0];
        const on = selected === s.id;
        const many = g.stores.length > 1;
        const center = many ? averagePoint(g.stores) : s;
        return {
          key: g.stores
            .map((x) => x.id)
            .sort()
            .join("+"),
          lat: center.lat,
          lng: center.lng,
          anchor: "point",
          z: on ? 1000 : 2,
          title: many ? `${s.name} 외 ${g.stores.length - 1}곳` : s.name,
          html: pinHtml(s, g.stores.length, on),
          onClick: () => {
            // 묶음: 확대하지 않고 묶인 가게를 바로 카드로 모두 띄워요 (숫자만 보고는 무엇이 있는지 모르니까)
            if (many) showCards([s.id, ...g.stores.filter((x) => x.id !== s.id).map((x) => x.id)]);
            else setSelected(s.id);
            // 카드가 올라와 핀을 가리면 핀이 보이는 곳으로 옮겨요
            setFlight({ pt: center, kind: "reveal" });
          },
        };
      }),
      "pins"
    );
  }, [groups, selected]);

  // 카드가 뜨고 내려갈 때 버튼 줄이 순간이동하지 않고 미끄러져요 (FLIP · M7)
  const barTop = useRef(null);
  useLayoutEffect(() => {
    const bar = barRef.current;
    const wrap = bottomRef.current;
    if (!bar || !wrap) return;
    const top = wrap.offsetTop + bar.offsetTop;
    const prev = barTop.current;
    barTop.current = top;
    if (prev === null || Math.abs(prev - top) < 1 || prefersReducedMotion() || !bar.animate) return;
    bar.animate([{ transform: `translateY(${prev - top}px)` }, { transform: "none" }], { duration: 240, easing: EASE_OUT });
  }, [cardsKey]);

  // 내 위치: 아직 모르면 이때 처음 권한을 물어요. 학교에서 멀면(PC 시연 등) 점은 두고 정문 주변을 보여 줘요
  const showMe = (p) => {
    if (metersBetween(p, BASES.gate) > FAR_M) {
      showToast("학교에서 멀리 있어서 학교 주변을 표시");
      setFlight({ kind: "fit" });
    } else {
      goTo(p, Math.max(zoom, MAP_START_ZOOM), "me");
    }
  };
  const locate = () => {
    if (myPos) return showMe(myPos);
    onLocate(showMe, (msg) => {
      showToast(msg);
      setFlight({ kind: "fit" });
    });
  };
  const showAll = () => {
    setSelected(null);
    setFlight({ kind: "fit" });
  };

  const resultsOpen = searching && searchQuery && stores.length > 0;
  const pickResult = (s) => {
    if (document.activeElement) document.activeElement.blur();
    setSearching(false);
    pick(s);
  };
  const title = searchQuery ? "검색 결과" : "제휴 가게";

  return (
    <div className="screen map-screen">
      <div className={`map-view ${engine === "naver" ? "is-naver" : ""} ${!painted ? "is-loading" : revealing ? "is-revealing" : ""}`} ref={viewRef}>
        {/* 지도 위에 뜬 머리 (TopUI의 지도 모양) + 입력 중 검색 결과 바로가기 */}
        <div className="map-top">
          <div
            ref={headRef}
            onFocus={(e) => e.target.tagName === "INPUT" && setSearching(true)}
            onBlur={(e) => e.target.tagName === "INPUT" && setSearching(false)}
          >
            <TopUI {...props} variant="map" />
          </div>
          {resultsOpen && (
            <ul className="map-results" role="listbox" aria-label="검색 결과" onPointerDown={(e) => e.preventDefault()}>
              {stores.slice(0, 6).map((s) => (
                <li key={s.id}>
                  <button role="option" aria-selected={false} onClick={() => pickResult(s)}>
                    <Thumb store={s} size={40} />
                    <span className="txt">
                      <b>
                        <Hl text={s.name} q={searchQuery} />
                      </b>
                      <small>
                        <Hl text={s.benefits[0].title} q={searchQuery} />
                      </small>
                    </span>
                    <span className="meta">{formatDistance(distanceOf(s, base))}</span>
                  </button>
                </li>
              ))}
              {stores.length > 6 && <li className="more">외 {stores.length - 6}곳은 지도에서 볼 수 있음</li>}
            </ul>
          )}
        </div>

        {/* 지도 (핀은 Tab으로도 갈 수 있어요). 머리보다 뒤에 둬서 Tab · 화면 읽기 순서가 검색 → 지도 → 아래 버튼이 돼요 */}
        <div className="map-box" ref={boxRef} />

        {/* 불러오는 중: 핀이 길을 따라 깡총깡총 가게를 찾아가요. 금방 뜨면(0.15초 안) 아예 안 보여요 */}
        {loader.item && (
          <div className={`map-loader ${loader.leaving ? "is-leaving" : ""}`} role="status">
            <span className="sr-only">지도 불러오는 중</span>
            <div className="map-loader-scene" aria-hidden="true">
              <span className="map-loader-road" />
              <span className="map-loader-shadow" />
              <span className="map-loader-pin">
                {/* 한 번 뛸 때마다 얼굴이 식당 → 카페 → 술집 → 기타로 바뀌어요 */}
                <span className="pin-frame">
                  {["식당", "카페", "술집", "기타"].map((c) => (
                    <span key={c} className={`thumb cat-${c}`}>
                      <img src={`images/icons/${categoryIcon(c)}.svg`} width="17" height="17" alt="" />
                    </span>
                  ))}
                </span>
                <img className="pin-tail" src="images/map/tail.svg" width="12" height="7" alt="" />
              </span>
            </div>
            <p className="map-loader-text" aria-hidden="true">
              <span>
                <span>지도 펴는 중</span>
                <span>제휴 가게 찾는 중</span>
                <span>핀 꽂는 중</span>
                <span>지도 펴는 중</span>
              </span>
            </p>
          </div>
        )}

        {failed && (
          <div className="map-empty is-action" role="alert">
            <span>
              지도를 불러오지 못함
              <br />
              인터넷 연결 확인 후 다시 시도
            </span>
            <button
              onClick={() => {
                setFailed(false);
                setRetry((r) => r + 1);
              }}
            >
              다시 시도
            </button>
          </div>
        )}

        {!failed && stores.length === 0 && (
          <div className="map-empty is-action">
            <span>{noData ? "지금 진행 중인 제휴 없음" : searchQuery ? `'${query.trim()}'에 맞는 제휴 가게 없음` : "조건에 맞는 제휴 가게 없음"}</span>
            {searchQuery && <button onClick={() => setQuery("")}>검색어 지우기</button>}
          </div>
        )}

        {/* 엄지가 닿는 아래: 버튼 줄 + 고른 가게 카드. 카드가 뜨면 버튼 줄이 카드 위로 올라가요 */}
        <div className="map-bottom" ref={bottomRef}>
          {!failed && (offline || tilesFailed) && (
            <p className="map-note" role="status">
              {offline ? "인터넷이 끊겨 지도 바탕을 못 불러옴 · 가게 위치는 그대로" : "지도 바탕을 못 불러옴 · 가게 위치는 그대로"}
            </p>
          )}
          <div className="map-bar" ref={barRef}>
            {cardStores.length === 0 && stores.length > 0 && (
                <button
                  className="map-list-btn"
                  ref={listBtnRef}
                  onClick={() => setListOpen(true)}
                  aria-haspopup="dialog"
                  aria-label={`${title} ${stores.length}곳 목록으로 보기`}
                >
                  <Icon name="list-off" size={18} />
                  {title}
                  <b>
                    <Bump value={stores.length}>{stores.length}</Bump>곳
                  </b>
                </button>
            )}
            <div className="map-ctrls">
              {/* 확대 · 축소: 손가락은 두 손가락으로 하니 마우스(PC)에서만 보여요 */}
              <div className="map-zoom" role="group" aria-label="지도 확대 · 축소">
                <button onClick={() => mapRef.current && mapRef.current.zoomBy(1)} aria-label="확대" title="확대">
                  <MapGlyph name="plus" size={20} />
                </button>
                <button onClick={() => mapRef.current && mapRef.current.zoomBy(-1)} aria-label="축소" title="축소">
                  <MapGlyph name="minus" size={20} />
                </button>
              </div>
              <button className="map-ctrl" onClick={showAll} aria-label="학교 주변 전체 보기" title="학교 주변 전체 보기">
                <MapGlyph name="school" />
              </button>
              <button className={`map-ctrl map-locate ${myPos ? "is-known" : ""}`} aria-label="내 위치로 이동" title="내 위치로 이동" onClick={locate}>
                <Icon name="locate" size={24} />
              </button>
            </div>
          </div>

          {cardStores.length > 0 && (
            <div key={cardIds.join(",")} className="map-cards-wrap">
              <div
                className="map-cards"
                ref={cardsRef}
                {...mouseSwipe}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const card = el.firstElementChild;
                  if (!card) return;
                  const i = Math.round(el.scrollLeft / (card.offsetWidth + 8));
                  if (i !== cardIndex) setCardIndex(Math.max(0, Math.min(cardStores.length - 1, i)));
                }}
              >
                {cardStores.map((s) => {
                  const row = rowProps(s);
                  return (
                    <div className="map-card" key={s.id}>
                      <StoreRow store={s} base={base} q={searchQuery} {...row} maxBenefits={2} />
                      <div className="map-card-acts">
                        <a className="map-act" href={directionsUrl(s)} target="_blank" rel="noopener noreferrer" aria-label={`${s.name} 길찾기 (네이버 지도, 새 창)`}>
                          <Icon name="map-pin-20" size={18} />
                          길찾기
                        </a>
                        <button className="map-act is-main" onClick={() => row.onOpen(s.id)}>
                          상세 보기
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* 묶음 카드: 지금 몇 번째인지 카드 바로 아래에 (옆 카드가 살짝 보여 넘길 수 있다는 건 따로 말하지 않아요).
                  몇 곳 안 되면 점, 많으면 점이 화면을 넘쳐서 '3 / 67' 숫자로 */}
              {cardStores.length > 1 && (
                <div className="map-cards-pager" role="img" aria-label={`이 자리 ${cardStores.length}곳 중 ${cardIndex + 1}번째`}>
                  {cardStores.length <= MAX_DOTS ? (
                    cardStores.map((s, i) => <i key={s.id} className={i === cardIndex ? "is-on" : ""} />)
                  ) : (
                    <span>
                      <b>{cardIndex + 1}</b> / {cardStores.length}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 제휴 가게 목록 시트 (M13): 줄을 누르면 시트가 내려가고 그 가게 핀으로 이동해요.
            손잡이 · 제목을 끌어 내려도 닫혀요 (useSheetDrag) */}
        {sheet.item && (
          <div className={`map-sheet-layer ${sheet.leaving ? "is-leaving" : ""}`}>
            <div className="map-sheet-dim" onClick={() => setListOpen(false)} />
            <div className="map-sheet" role="dialog" aria-label={`${title} 목록`} ref={sheetDrag.sheetRef}>
              <div className="map-sheet-top" {...sheetDrag.handleProps}>
                <button className="map-sheet-grip" ref={gripRef} onClick={() => setListOpen(false)} aria-label="목록 닫기">
                  <span className="sheet-grip" />
                </button>
                <div className="map-sheet-head">
                  <h2>
                    {title} <em>{stores.length}곳</em>
                  </h2>
                  <SortBasis sort={props.sort} base={base} />
                </div>
              </div>
              <div className="store-list">
                {stores.map((s) => (
                  <StoreRow
                    key={s.id}
                    store={s}
                    base={base}
                    q={searchQuery}
                    {...rowProps(s)}
                    onOpen={() => {
                      setListOpen(false);
                      pick(s);
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function averagePoint(list) {
  return {
    lat: list.reduce((a, s) => a + s.lat, 0) / list.length,
    lng: list.reduce((a, s) => a + s.lng, 0) / list.length,
  };
}
