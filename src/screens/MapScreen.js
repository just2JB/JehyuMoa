/* ---------- 지도보기 (실제 지도) ----------
   목록과 같은 조건의 가게를 Figma '지도 썸네일 핀'으로 보여 줘요. 가까운 핀은 묶어서 숫자로, 핀을 누르면 아래 카드.
   지도 엔진(네이버 지도 · OpenStreetMap)은 src/lib/maps.js의 createMap()이 골라요. */
const MAP_START_ZOOM = 17;
const CLUSTER_PX = 44; // 화면에서 이 거리보다 가까운 핀은 하나로 묶어요

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function pinHtml(store, count, on) {
  const size = on ? 48 : 38;
  const inner = store.photo
    ? `<img class="photo" src="${store.photo}" alt="" />`
    : `<img src="images/icons/${store.category === "술집" ? "beer" : "utensils"}.svg" width="${Math.round(size * 0.44)}" height="${Math.round(size * 0.44)}" alt="" />`;
  return `<div class="pin ${on ? "is-on" : ""}">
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

function MapScreen(props) {
  const { stores, base, rowProps, searchQuery, myPos, focusId } = props;
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const [zoom, setZoom] = useState(MAP_START_ZOOM);
  const [selected, setSelected] = useState(null); // 고른 가게 id (묶음 안 어느 가게든)
  const [failed, setFailed] = useState(false);
  // 지도를 새로 만들 때마다 1씩 올라가요. 네이버 인증 실패 → OSM으로 바꿀 때 '준비됨'이 false→true로
  // 한 번에 묶여 바뀌면 React가 변화를 못 보고 새 지도에 핀을 안 그려서, 참/거짓 대신 번호를 써요
  const [mapGen, setMapGen] = useState(0);
  const ready = mapGen > 0 && !!mapRef.current;
  const [forceOsm, setForceOsm] = useState(false); // 네이버 인증 실패 → OpenStreetMap으로 다시 만들기

  // 지도 만들기 (탭에 들어올 때 한 번 · 네이버 SDK는 처음 한 번만 내려받아요)
  useEffect(() => {
    let alive = true;
    let map = null;
    let timer = null;
    createMap(boxRef.current, {
      center: basePoint(base),
      zoom: MAP_START_ZOOM,
      forceOsm,
      onZoom: (z) => setZoom(z),
      onClick: () => setSelected(null),
      onFail: () => alive && setForceOsm(true),
    }).then((m) => {
      if (!m) {
        if (alive) setFailed(true);
        return;
      }
      if (!alive) {
        m.destroy();
        return;
      }
      map = m;
      mapRef.current = m;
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
  }, [forceOsm]);

  const groups = useMemo(() => (mapRef.current ? clusterOnMap(mapRef.current, stores) : []), [stores, zoom, mapGen]);
  const selGroup = groups.find((g) => g.stores.some((s) => s.id === selected)) || null;
  // 고른 가게를 카드 맨 앞에
  const cardStores = selGroup ? [...selGroup.stores].sort((a, b) => (b.id === selected) - (a.id === selected)) : [];

  // #/map/:id (상세의 '지도에서 보기'): 지도가 준비되면 그 가게로 부드럽게 날아가 핀을 골라요.
  // 순간이동하지 않고 기준점에서 날아가므로 학교와 어느 쪽 · 얼마나 떨어졌는지 보여요 (M7)
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !focusId) return;
    const s = stores.find((x) => x.id === focusId);
    if (!s) return;
    setSelected(s.id);
    map.flyTo(s, Math.max(map.getZoom(), 18));
  }, [mapGen, focusId]);

  useEffect(() => {
    if (selected && !selGroup) setSelected(null);
  }, [groups]);

  // 핀 · 기준점 그리기
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const gate = BASES.gate;
    const markers = [
      {
        lat: gate.lat,
        lng: gate.lng,
        anchor: "point",
        html: `<span class="map-gate"><img src="images/map/dot.svg" width="8" height="8" alt="" />ERICA 정문</span>`,
      },
    ];
    if (myPos) {
      markers.push({ lat: myPos.lat, lng: myPos.lng, anchor: "center", size: [18, 18], z: 1, html: `<span class="map-me" aria-label="내 위치"></span>` });
    }
    groups.forEach((g) => {
      // 고른 가게가 묶음 안에 있으면 그 가게 사진이 핀 얼굴이 돼요
      const s = g.stores.find((x) => x.id === selected) || g.stores[0];
      const on = selected === s.id;
      const center = g.stores.length > 1 ? averagePoint(g.stores) : s;
      markers.push({
        lat: center.lat,
        lng: center.lng,
        anchor: "point",
        z: on ? 1000 : 2,
        title: g.stores.length > 1 ? `${s.name} 외 ${g.stores.length - 1}곳` : s.name,
        html: pinHtml(s, g.stores.length, on),
        onClick: () => setSelected(s.id),
      });
    });
    map.setMarkers(markers);
  }, [groups, selected, myPos]);

  const goTo = (pt) => mapRef.current && mapRef.current.flyTo(pt, Math.max(zoom, MAP_START_ZOOM));
  const home = basePoint(base);

  return (
    <div className="screen map-screen">
      <TopUI {...props} />
      <div className="map-view">
        <div className="map-box" ref={boxRef} />

        {failed && <div className="map-empty">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</div>}

        <div className="map-guide">
          이 근처 제휴 가게 <b>{stores.length}곳</b>
        </div>

        <button
          className="map-locate"
          style={{ bottom: selGroup ? 122 : 16 }}
          aria-label={`${base === "me" && myPos ? "내 위치" : BASES[base === "me" ? "gate" : base].label}로 이동`}
          onClick={() => goTo(home)}
        >
          <Icon name="locate" size={24} />
        </button>

        {selGroup && (
          <div key={selected} className="map-cards">
            {cardStores.map((s) => (
              <div className="map-card" key={s.id}>
                <StoreRow store={s} base={base} q={searchQuery} {...rowProps(s)} />
              </div>
            ))}
          </div>
        )}

        {stores.length === 0 && <div className="map-empty">조건에 맞는 제휴 가게가 없어요</div>}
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
