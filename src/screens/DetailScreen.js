/* 매장 상세
   #/store/:id */

const HERO_H = 300;

/* 위치 미리보기: 끌거나 확대할 수 없는 작은 지도. 누르면 지도 탭에서 이 가게 핀이 골라진 채 열려요.
   스크롤 안에 있는 지도가 손가락을 가로채면 페이지가 안 내려가서, 미리보기는 움직이지 않게 해요 */
function MiniMap({ store, onOpen }) {
  const boxRef = useRef(null);
  const [forceOsm, setForceOsm] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    let map = null;
    createMap(boxRef.current, {
      center: store,
      zoom: 17,
      interactive: false,
      forceOsm,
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
      const gate = BASES.gate;
      m.setMarkers([
        {
          lat: gate.lat,
          lng: gate.lng,
          anchor: "point",
          html: `<span class="map-gate"><img src="images/map/dot.svg" width="8" height="8" alt="" />ERICA 정문</span>`,
        },
        { lat: store.lat, lng: store.lng, anchor: "point", z: 10, html: pinHtml(store, 1, true) },
      ]);
      setTimeout(() => m.relayout(), 0);
    });
    return () => {
      alive = false;
      if (map) map.destroy();
    };
  }, [forceOsm]);
  return (
    <div className="mini-map">
      <div className="mini-map-box" ref={boxRef} />
      {failed && <div className="map-empty">지도를 불러오지 못했어요</div>}
      <button className="mini-map-hit" onClick={onOpen} aria-label={`${store.name} 위치를 지도에서 보기`}>
        <span className="mini-map-cta">
          지도에서 보기
          <Icon name="chevron-right" size={16} />
        </span>
      </button>
    </div>
  );
}

function DetailScreen({ store, cond, base, isFav, onToggleFav, onClose, onShowOnMap, onReport, showToast, leaving = false }) {
  const state = openState(store.hours);
  // 사진을 지나 내려가면 머리 막대가 흰색이 되고 가게 이름이 나타나요 (M11)
  const [solid, setSolid] = useState(false);
  const onScroll = (e) => {
    const next = e.currentTarget.scrollTop > HERO_H - 72;
    if (next !== solid) setSolid(next);
  };
  const people = cond.people;
  const providerCollege = store.providerCollege;

  const share = async () => {
    const text = `${store.name} · ${store.benefits.map((b) => b.title).join(", ")}`;
    // 받은 사람이 바로 이 가게 상세로 들어오게 링크를 같이 보내요
    const url = `${window.location.origin}${window.location.pathname}#/store/${encodeURIComponent(store.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "제휴모아", text, url });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        showToast("제휴 정보와 링크를 복사했어요");
      }
    } catch (e) {
      /* 공유를 취소한 경우 */
    }
  };

  // 네이버 지도 길찾기 (도착지만 정하고 출발지는 비워 둬요 · 좌표는 경도,위도 순서 · 학교 앞이라 도보)
  const mapUrl = `https://map.naver.com/p/directions/-/${store.lng},${store.lat},${encodeURIComponent(store.name)},,/-/walk`;

  return (
    <div className={`detail ${leaving ? "is-leaving" : ""}`} role="dialog" aria-label={`${store.name} 상세`} onScroll={onScroll}>
      <div className={`detail-bar ${solid ? "is-solid" : ""}`}>
        <button className="float-btn" onClick={onClose} aria-label="뒤로">
          <Icon name="chevron-left" size={20} />
        </button>
        <b className="detail-bar-title" aria-hidden={!solid}>
          {store.name}
        </b>
        <button className="float-btn" onClick={share} aria-label="공유">
          <Icon name="share" size={20} />
        </button>
      </div>
      <div className="hero">
        {store.hero || store.photo ? (
          <img src={store.hero || store.photo} alt={`${store.name} 대표 사진`} />
        ) : (
          <div className={`thumb cat-${store.category}`} style={{ width: "100%", height: "100%", borderRadius: 0 }}>
            <Icon name={store.category === "술집" ? "beer" : "utensils"} size={96} />
          </div>
        )}
      </div>

      <div className="detail-body">
        <div className="detail-name">
          <p className="sub">
            {store.category} · {store.provider} 제휴
          </p>
          <div className="row">
            <h1>{store.name}</h1>
            <BookmarkButton on={isFav} onToggle={onToggleFav} name={store.name} variant="detail" />
          </div>
          <p className={`open-state ${state.isOpen ? "" : "closed"}`}>
            <Icon name="clock" size={16} />
            <b>{state.label}</b>· {state.text}
          </p>
        </div>

        <div className="quick">
          {store.phone ? (
            <a href={`tel:${store.phone.replace(/[^0-9]/g, "")}`} aria-label={`${store.name}에 전화하기 ${store.phone}`}>
              <Icon name="phone" size={20} />
              전화
            </a>
          ) : (
            <button className="is-off" onClick={() => showToast("이 가게 전화번호는 아직 등록되지 않았어요")}>
              <Icon name="phone" size={20} />
              전화
            </button>
          )}
          <a href={mapUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="map-pin-20" size={20} />
            길찾기
          </a>
          <button onClick={onReport}>
            <Icon name="info" size={20} />
            제보
          </button>
        </div>

        <section className="benefits">
          <h2 className="section-title">
            받을 수 있는 혜택
            {store.pickOne && <span className="badge-pick">택 1</span>}
            {store.pickOne && <small>{store.benefits.length === 2 ? "둘 중 하나만" : "하나만 골라요"}</small>}
          </h2>
          {store.benefits.map((b, i) => {
            const time = benefitTimeState(b, store.hours);
            const locked = (b.minPeople && people < b.minPeople) || (time && !time.ok);
            return (
              <React.Fragment key={b.title}>
                {i > 0 && store.pickOne && <div className="or">또는</div>}
                <article className={`benefit-card ${locked ? "is-locked" : ""}`}>
                  <div className="ic">
                    <Icon name="ticket" size={22} />
                  </div>
                  <div className="body">
                    <h3>{b.fullTitle || b.title}</h3>
                    <ul>
                      {b.details.map((d) => (
                        <li key={d}>
                          <Icon name="check-14" size={14} />
                          {d}
                        </li>
                      ))}
                    </ul>
                    {b.minPeople && people < b.minPeople && (
                      <p className="lock-note">
                        지금 조건({people}명)에서는 받을 수 없어요 · {b.minPeople}명부터
                      </p>
                    )}
                    {time && <p className={time.ok ? "time-note is-ok" : "lock-note"}>{time.text}</p>}
                  </div>
                </article>
              </React.Fragment>
            );
          })}
        </section>

        <section className="howto">
          <h2>받는 법</h2>
          <ol>
            <li>
              <i>1</i>주문할 때 학생증을 보여 주세요
            </li>
            {providerCollege && (
              <li style={{ marginTop: 12 }}>
                <i>2</i>같이 간 사람이 모두 {providerCollege} 학생이어야 해요
              </li>
            )}
          </ol>
        </section>

        <section>
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            위치
          </h2>
          <MiniMap store={store} onOpen={onShowOnMap} />
          <p className="loc-line">
            <Icon name="map-pin" size={14} />
            {BASES[base === "me" && !MY_POS ? "gate" : base].label}에서 직선 {formatDistance(distanceOf(store, base))}
            {!store.coordVerified && <span> · 대략적인 위치 (확인 전)</span>}
          </p>
        </section>

        <section>
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            가게 · 제휴 정보
          </h2>
          <dl className="info-table">
            <div>
              <dt>영업</dt>
              <dd>
                {hoursLines(store.hours).map((line, i, all) => (
                  <React.Fragment key={line}>
                    {line}
                    {i === all.length - 1 ? " (예시)" : <br />}
                  </React.Fragment>
                ))}
              </dd>
            </div>
            {store.phone && (
              <div>
                <dt>전화</dt>
                <dd>{store.phone}</dd>
              </div>
            )}
            <div>
              <dt>기간</dt>
              <dd>{formatPeriod(store.period)}</dd>
            </div>
            <div>
              <dt>제공</dt>
              <dd>{store.provider}</dd>
            </div>
            <div>
              <dt>출처</dt>
              <dd>
                {store.source ? (
                  <a href={store.source} target="_blank" rel="noopener noreferrer">
                    인스타그램 공지 보기
                    <img src="images/icons/external-link.svg" width="14" height="14" alt="" />
                  </a>
                ) : (
                  <span style={{ color: "var(--text-3)" }}>목 데이터 · 출처 없음</span>
                )}
              </dd>
            </div>
            <div>
              <dt>확인</dt>
              <dd>{formatDate(store.checkedAt)}</dd>
            </div>
          </dl>
        </section>

        <ReportCard store={store} onReport={onReport} />
      </div>
    </div>
  );
}

/* 상세 맨 아래 제보 카드: 정보를 다 읽고 "실제와 다른데?" 하는 순간 바로 보이는 자리 */
function ReportCard({ store, onReport }) {
  const last = lastReportOf(store.id);
  return (
    <div className="report-card">
      <div>
        <b>혜택을 못 받았거나 정보가 달랐나요?</b>
        <small>
          {last
            ? `${formatDate(last.day || last.at.slice(0, 10))}에 제보했어요. 운영진이 확인하고 고칠게요.`
            : "알려 주시면 운영진이 확인하고 고쳐요. 다른 학생이 헛걸음하지 않게 도와주세요."}
        </small>
      </div>
      <button onClick={onReport}>{last ? "또 제보하기" : "제보하기"}</button>
    </div>
  );
}
