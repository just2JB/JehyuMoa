/* ---------- 지도보기 (실제 지도) ----------
   목록과 같은 조건의 가게를 Figma '지도 썸네일 핀'으로 보여 줘요.
   - 가까운 핀은 쌓인 카드 모양 + 숫자로 묶어요. 누르면 묶인 가게가 모두 카드로 떠요 (옆으로 넘기면 핀 사진도 바뀜)
   - 검색하면 결과가 다 보이게 지도를 맞추고, 검색창 아래 결과를 누르면 그 가게로
   - 위 '이 근처 제휴 가게 N곳'을 누르면 아래에서 목록 시트
   - 오른쪽 아래 버튼: 내 위치(파란 점)로
   지도 엔진(네이버 지도 · OpenStreetMap)은 src/lib/maps.js의 createMap()이 골라요. */
const MAP_START_ZOOM = 17;
const CLUSTER_PX = 44; // 화면에서 이 거리보다 가까운 핀은 하나로 묶어요
const FAR_M = 5000; // 내 위치가 정문에서 이보다 멀면 학교 주변을 보여 줘요
// 지도를 맞출 때 비워 둘 자리: 위 개수 알약, 아래 카드 · 내 위치 버튼
const FIT_PAD = { top: 64, right: 48, bottom: 140, left: 48 };

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function pinHtml(store, count, on) {
  const size = on ? 48 : 38;
  const inner = store.photo
    ? `<img class="photo" src="${store.photo}" alt="" />`
    : `<img src="images/icons/${store.category === "술집" ? "beer" : "utensils"}.svg" width="${Math.round(size * 0.44)}" height="${Math.round(size * 0.44)}" alt="" />`;
  return `<div class="pin ${on ? "is-on" : ""} ${count > 1 ? "is-stack" : ""}">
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
  const { stores, base, rowProps, searchQuery, myPos, focusId, query, setQuery, onLocate, onMyPos, watchGps = true, followMe = false, showToast } = props;
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const [zoom, setZoom] = useState(MAP_START_ZOOM);
  // 아래 카드로 띄운 가게들 (핀 하나면 1곳, 묶음이면 묶인 가게 모두) · 지금 보고 있는 카드 번호
  const [cardIds, setCardIds] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const selected = cardIds[cardIndex] || cardIds[0] || null; // 핀 얼굴 · 강조가 되는 가게
  const showCards = (ids) => {
    setCardIds(ids);
    setCardIndex(0);
  };
  const setSelected = (id) => showCards(id ? [id] : []);
  const [failed, setFailed] = useState(false);
  // 지도를 새로 만들 때마다 1씩 올라가요. 네이버 인증 실패 → OSM으로 바꿀 때 '준비됨'이 false→true로
  // 한 번에 묶여 바뀌면 React가 변화를 못 보고 새 지도에 핀을 안 그려서, 참/거짓 대신 번호를 써요
  const [mapGen, setMapGen] = useState(0);
  const ready = mapGen > 0 && !!mapRef.current;
  const [forceOsm, setForceOsm] = useState(false); // 네이버 인증 실패 → OpenStreetMap으로 다시 만들기
  const [searching, setSearching] = useState(false); // 검색창에 입력 중
  const [listOpen, setListOpen] = useState(false);
  const sheet = usePresence(listOpen ? "open" : null, 180);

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

  const goTo = (pt, z = Math.max(zoom, MAP_START_ZOOM)) => mapRef.current && mapRef.current.flyTo(pt, z);
  const pick = (s) => {
    setSelected(s.id);
    goTo(s, Math.max(zoom, 18));
  };

  // 시연 패널로 가상 위치를 움직이면 지도가 내 위치를 따라가요
  useEffect(() => {
    if (followMe && ready && myPos) mapRef.current.flyTo(myPos, Math.max(zoom, MAP_START_ZOOM));
  }, [myPos, followMe, mapGen]);

  // #/map/:id (상세의 '지도에서 보기'): 지도가 준비되면 그 가게로 부드럽게 날아가 핀을 골라요.
  // 순간이동하지 않고 기준점에서 날아가므로 학교와 어느 쪽 · 얼마나 떨어졌는지 보여요 (M7)
  useEffect(() => {
    if (!ready || !focusId) return;
    const s = stores.find((x) => x.id === focusId);
    if (s) pick(s);
  }, [mapGen, focusId]);

  // 검색어를 멈추면(0.45초) 결과가 모두 보이게 지도를 맞춰요. 결과가 화면 밖에 있으면 '없다'고 오해해요 (M7)
  useEffect(() => {
    if (!ready || !searchQuery || stores.length === 0) return;
    const t = setTimeout(() => {
      if (stores.length === 1) pick(stores[0]);
      else {
        setSelected(null);
        mapRef.current.fitTo(stores, FIT_PAD);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [query, mapGen]);

  // 검색 · 업종으로 카드의 가게가 모두 빠지면 카드를 닫아요
  useEffect(() => {
    if (cardIds.length && cardStores.length === 0) setSelected(null);
  }, [stores]);

  // ESC로 목록 시트 닫기
  useEffect(() => {
    if (!listOpen) return;
    const onKey = (e) => e.key === "Escape" && (e.stopPropagation(), setListOpen(false));
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [listOpen]);

  // 핀 · 기준점 · 내 위치 그리기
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
      markers.push({ lat: myPos.lat, lng: myPos.lng, anchor: "center", size: [18, 18], z: 1, html: `<span class="map-me" role="img" aria-label="내 위치"></span>` });
    }
    groups.forEach((g) => {
      // 고른 가게가 묶음 안에 있으면 그 가게 사진이 핀 얼굴이 돼요
      const s = g.stores.find((x) => x.id === selected) || g.stores[0];
      const on = selected === s.id;
      const many = g.stores.length > 1;
      const center = many ? averagePoint(g.stores) : s;
      markers.push({
        lat: center.lat,
        lng: center.lng,
        anchor: "point",
        z: on ? 1000 : 2,
        title: many ? `${s.name} 외 ${g.stores.length - 1}곳` : s.name,
        html: pinHtml(s, g.stores.length, on),
        onClick: () => {
          if (!many) return setSelected(s.id);
          // 묶음: 확대하지 않고 묶인 가게를 바로 카드로 모두 띄워요 (숫자만 보고는 무엇이 있는지 모르니까).
          // 카드에 가려지지 않게 묶음을 화면 가운데로 옮겨요
          showCards([s.id, ...g.stores.filter((x) => x.id !== s.id).map((x) => x.id)]);
          goTo(center, zoom);
        },
      });
    });
    map.setMarkers(markers);
  }, [groups, selected, myPos]);

  // 내 위치: 아직 모르면 이때 처음 권한을 물어요. 학교에서 멀면(PC 시연 등) 점은 두고 정문 주변을 보여 줘요
  const showMe = (p) => {
    if (metersBetween(p, BASES.gate) > FAR_M) {
      showToast("학교에서 멀리 있어서 정문 주변을 보여 드려요");
      goTo(BASES.gate, MAP_START_ZOOM);
    } else {
      goTo(p, Math.max(zoom, MAP_START_ZOOM));
    }
  };
  const locate = () => {
    if (myPos) return showMe(myPos);
    onLocate(showMe, (msg) => {
      showToast(msg);
      goTo(BASES.gate, MAP_START_ZOOM);
    });
  };

  const resultsOpen = searching && searchQuery && stores.length > 0;
  const pickResult = (s) => {
    if (document.activeElement) document.activeElement.blur();
    setSearching(false);
    pick(s);
  };

  return (
    <div className="screen map-screen">
      <div
        onFocus={(e) => e.target.tagName === "INPUT" && setSearching(true)}
        onBlur={(e) => e.target.tagName === "INPUT" && setSearching(false)}
        onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && e.target.blur()}
      >
        <TopUI {...props} />
      </div>
      <div className="map-view">
        <div className="map-box" ref={boxRef} />

        {failed && <div className="map-empty">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</div>}

        {stores.length > 0 && (
          <button className="map-guide" onClick={() => setListOpen(true)} aria-haspopup="dialog">
            {searchQuery ? "검색 결과" : "이 근처 제휴 가게"}{" "}
            <b>
              <Bump value={stores.length}>{stores.length}</Bump>곳
            </b>
            <span className="map-guide-more">
              <Icon name="list-off" size={14} />
              목록
            </span>
          </button>
        )}

        <button
          className={`map-locate ${myPos ? "is-known" : ""}`}
          style={{ bottom: cardStores.length > 1 ? 150 : cardStores.length ? 122 : 16 }}
          aria-label="내 위치로 이동"
          onClick={locate}
        >
          <Icon name="locate" size={24} />
        </button>

        {cardStores.length > 0 && (
          <div key={cardIds.join(",")} className="map-cards-wrap">
            {cardStores.length > 1 && (
              <div className="map-cards-head">
                이 자리 <b>{cardStores.length}곳</b> · 옆으로 넘겨 보세요
                <span className="map-cards-dots" aria-hidden="true">
                  {cardStores.map((s, i) => (
                    <i key={s.id} className={i === cardIndex ? "is-on" : ""} />
                  ))}
                </span>
              </div>
            )}
            <div
              className="map-cards"
              onScroll={(e) => {
                const el = e.currentTarget;
                const card = el.firstElementChild;
                if (!card) return;
                const i = Math.round(el.scrollLeft / (card.offsetWidth + 8));
                if (i !== cardIndex) setCardIndex(Math.max(0, Math.min(cardStores.length - 1, i)));
              }}
            >
              {cardStores.map((s) => (
                <div className="map-card" key={s.id}>
                  <StoreRow store={s} base={base} q={searchQuery} {...rowProps(s)} />
                </div>
              ))}
            </div>
          </div>
        )}

        {stores.length === 0 && (
          <div className="map-empty is-action">
            <span>{searchQuery ? `'${query.trim()}'에 맞는 제휴 가게가 없어요` : "조건에 맞는 제휴 가게가 없어요"}</span>
            {searchQuery && <button onClick={() => setQuery("")}>검색어 지우기</button>}
          </div>
        )}

        {/* 검색 결과 바로가기: 입력하는 동안 검색창 바로 아래에 (검색창에서 이어져 나온 것처럼) */}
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
            {stores.length > 6 && <li className="more">외 {stores.length - 6}곳은 지도에서 볼 수 있어요</li>}
          </ul>
        )}

        {/* 이 근처 목록 시트 (M13): 줄을 누르면 시트가 내려가고 그 가게 핀으로 이동해요 */}
        {sheet.item && (
          <div className={`map-sheet-layer ${sheet.leaving ? "is-leaving" : ""}`}>
            <div className="map-sheet-dim" onClick={() => setListOpen(false)} />
            <div className="map-sheet" role="dialog" aria-label="제휴 가게 목록">
              <button className="map-sheet-grip" onClick={() => setListOpen(false)} aria-label="목록 닫기">
                <span className="sheet-grip" />
              </button>
              <div className="map-sheet-head">
                <h2>
                  {searchQuery ? "검색 결과" : "이 근처 제휴 가게"} <em>{stores.length}곳</em>
                </h2>
                <SortBasis sort={props.sort} base={base} />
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
