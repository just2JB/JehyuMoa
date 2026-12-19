/* 매장 상세
   #/store/:id */

const HERO_H = 300;

/* 위치 미리보기: 끌거나 확대할 수 없는 작은 지도. 누르면 지도 탭에서 이 가게 핀이 골라진 채 열려요.
   스크롤 안에 있는 지도가 손가락을 가로채면 페이지가 안 내려가서, 미리보기는 움직이지 않게 해요.
   지도 파일(Leaflet · 네이버 SDK)은 createMap이 필요할 때 받아요. 받는 동안은 회색 상자만 보여요 */
function MiniMap({ store, onOpen }) {
  const boxRef = useRef(null);
  const [forceOsm, setForceOsm] = useState(false);
  const [failed, setFailed] = useState(false);
  const mapTheme = useMapTheme(); // 네이버 지도 스타일(밝게 · 어둡게)이 바뀌면 새로 만들어요
  const styleKey = naverMapOn() && !forceOsm ? mapTheme : "osm";
  useEffect(() => {
    let alive = true;
    let map = null;
    let timer = null;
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
      m.setMarkers([
        ...landmarkMarkers(),
        { key: store.id, lat: store.lat, lng: store.lng, anchor: "point", z: 10, html: pinHtml(store, 1, true) },
      ]);
      timer = setTimeout(() => m.relayout(), 0);
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      if (map) map.destroy();
    };
  }, [forceOsm, styleKey]);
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

/** 글을 클립보드에 복사해요. 성공하면 true
    navigator.clipboard는 https(또는 localhost)에서만 있어요. 휴대폰으로 http://192.168.x.x 를 열었거나 권한이 막혔으면
    보이지 않는 입력칸을 골라 복사하는 옛 방법으로 한 번 더 해요 */
async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (e) {
      /* 권한이 막혔으면 아래 방법으로 */
    }
  }
  const back = document.activeElement;
  const ta = document.createElement("textarea");
  ta.value = value;
  ta.setAttribute("readonly", "");
  // 16px: iOS가 입력칸을 고를 때 화면을 확대하지 않게 · 화면 밖에 둬요
  ta.style.cssText = "position:fixed;top:0;left:-9999px;opacity:0;font-size:16px";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (e) {
    ok = false;
  }
  ta.remove();
  if (back && back.focus) back.focus({ preventScroll: true });
  return ok;
}

function DetailScreen({ store, cond, base, isFav, onToggleFav, onClose, onShowOnMap, onReport, showToast, leaving = false }) {
  const state = openState(store.hours);
  // 상세는 화면 전체를 덮는 창이라, 열리면 키보드 · 화면 읽기 포커스를 안으로 옮기고 닫히면 연 자리(목록 줄 · 카드 버튼)로 돌려줘요.
  // useDialogFocus처럼 Tab을 가두지는 않아요: 상세 밖에 뜨는 알림의 '보기' 버튼에도 갈 수 있어야 해요
  const detailRef = useRef(null);
  useEffect(() => {
    const opener = document.activeElement;
    const node = detailRef.current;
    if (node) node.focus({ preventScroll: true });
    return () => {
      // 닫는 사이 다른 곳(검색창 등)으로 옮겨 간 포커스는 빼앗지 않아요
      const now = document.activeElement;
      const stillHere = !now || now === document.body || (node && node.contains(now));
      if (stillHere && opener && opener !== document.body && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  // 사진을 지나 내려가면 머리 막대가 흰색이 되고 가게 이름이 나타나요 (M11)
  const [solid, setSolid] = useState(false);
  const onScroll = (e) => {
    const next = e.currentTarget.scrollTop > HERO_H - 72;
    if (next !== solid) setSolid(next);
  };
  const providerCollege = store.providerCollege;
  // 최근 본 가게 · 공유 링크로 들어오면 지금 조건(소속)에 맞지 않는 단과대 제휴도 열릴 수 있어요
  const collegeOk = isEligible(store, cond);

  const share = async () => {
    const text = `${store.name} · ${store.benefits.map((b) => b.title).join(", ")}`;
    // 받은 사람이 바로 이 가게 상세로 들어오게 링크를 같이 보내요
    const url = `${window.location.origin}${window.location.pathname}#/store/${encodeURIComponent(store.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "제휴모아", text, url });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return; // 공유 창을 닫았어요
        // 공유를 쓸 수 없으면(권한 · 지원 안 함) 복사로
      }
    }
    if (await copyText(`${text}\n${url}`)) showToast("제휴 정보와 링크를 복사했어요");
    else showToast("링크를 복사하지 못했어요");
  };

  // 네이버 지도 길찾기 (도착지만 정하고 출발지는 비워 둬요 · 좌표는 경도,위도 순서 · 학교 앞이라 도보)
  const mapUrl = `https://map.naver.com/p/directions/-/${store.lng},${store.lat},${encodeURIComponent(store.name)},,/-/walk`;

  return (
    <div
      className={`detail ${leaving ? "is-leaving" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${store.name} 상세`}
      tabIndex={-1}
      ref={detailRef}
      onScroll={onScroll}
    >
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
          // 상세에서 가장 먼저 보이는 큰 사진이라 먼저 받아요 (원본 크기 WebP · 자리는 .hero 높이가 잡아요 · docs/data-guide.md 사진)
          <>
            <img src={store.hero || store.photo} fetchpriority="high" decoding="async" alt={`${store.name} 대표 사진`} />
            {/* 직접 찍지 않은 사진은 어디서 왔는지 밝혀요 (예: 네이버 지도 업체 대표 사진) */}
            {store.photoCredit && <small className="hero-credit">사진: {store.photoCredit}</small>}
          </>
        ) : (
          <div className={`thumb cat-${store.category}`} style={{ width: "100%", height: "100%", borderRadius: 0 }}>
            <Icon name={categoryIcon(store.category)} size={96} />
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
          {state && (
            <p className={`open-state ${state.isOpen ? "" : "closed"}`}>
              <Icon name="clock" size={16} />
              <b>{state.label}</b>· {state.text}
            </p>
          )}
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
        </div>

        <section className="benefits">
          <h2 className="section-title">
            제휴 혜택
            {store.pickOne && <span className="badge-pick">택 1</span>}
            {store.pickOne && <small>{store.benefits.length === 2 ? "둘 중 하나만" : "하나만 골라요"}</small>}
          </h2>
          {/* 단과대 제휴: 같이 간 사람이 모두 그 단과대여야 해요. 모든 쿠폰에 같은 조건이라 한 번만 적어요 */}
          {providerCollege && (
            <p className={`college-cond ${collegeOk ? "is-met" : "is-miss"}`}>
              <CouponGlyph name={collegeOk ? "check" : "miss"} size={16} />
              <span>
                {store.collegeRule === "any"
                  ? collegeOk
                    ? `같이 간 사람 중 ${providerCollege} 학생이 있어 받을 수 있어요`
                    : `같이 간 사람 중 한 명 이상이 ${providerCollege} 학생이어야 받을 수 있어요`
                  : collegeOk
                  ? `같이 간 사람이 모두 ${providerCollege} 학생이라 받을 수 있어요`
                  : `같이 간 사람이 모두 ${providerCollege} 학생이어야 받을 수 있어요`}
                {!collegeOk && <small> · 지금 {conditionLabel(cond)}</small>}
              </span>
            </p>
          )}
          {store.benefits.map((b, i) => (
            <React.Fragment key={b.title}>
              {i > 0 && store.pickOne && <div className="or">또는</div>}
              <BenefitCoupon benefit={b} store={store} cond={cond} collegeOk={collegeOk} />
            </React.Fragment>
          ))}
        </section>

        {/* 받는 법: 가게에서 하는 순서라 번호를 붙여요 */}
        <section className="howto">
          <h2>받는 법</h2>
          <ol>
            <li>
              <i>1</i>주문할 때 학생증을 보여 주세요
            </li>
            {store.pickOne && (
              <li>
                <i>2</i>받을 혜택 하나를 골라 말해 주세요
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
                    {i < all.length - 1 && <br />}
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
                    {/* 출처는 인스타그램 공지 · 학생회 Notion 제휴 안내 등이라 주소를 보고 이름을 붙여요 */}
                    {/notion\.(so|site|com)/.test(store.source) ? "학생회 제휴 안내 보기" : /instagram\.com/.test(store.source) ? "인스타그램 공지 보기" : "공지 원문 보기"}
                    <img src="images/icons/external-link.svg" width="14" height="14" alt="" />
                  </a>
                ) : (
                  <span style={{ color: "var(--text-3)" }}>출처 없음</span>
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

/* ---------- 혜택 쿠폰 ----------
   제휴모아의 티켓(로고) 모양을 크게 쓰는 단 한 곳이에요. 목록 · 마이 페이지 · 시트에는 쓰지 않아요.
   왼쪽 그루터기에 '지금 우리가 받을 수 있는지', 오른쪽에 혜택과 조건. 둘 사이는 절취선 + 위아래 반원 홈 (로고 티켓과 같은 자리)
   - 받을 수 있음: 초록 그루터기 '받을 수 있어요' · 채운 조건은 초록 체크 (초록 = 지금 받을 수 있음, docs/ui-proposal U6)
   - 인원이 모자람: 흐린 쿠폰 + 'N명 더 필요' · 모자란 조건은 빈 동그라미와 지금 인원
   - 단과대 제휴인데 지금 조건이 그 단과대만이 아님: 흐린 쿠폰 + '조건이 달라요' (단과대 조건 줄은 쿠폰 위에 한 번만)
   '8,000원 이상 주문'처럼 가게에서 할 일은 앱이 확인할 수 없어서 체크 없이 점으로만 적어요 */
const COUPON_GLYPHS = {
  ticket: ["M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z", "M13 5v2", "M13 17v2", "M13 11v2"],
  check: ["M20 6 9 17l-5-5"],
};

function CouponGlyph({ name, size = 14 }) {
  if (name === "miss")
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
      </svg>
    );
  if (name === "info")
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "check" ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {COUPON_GLYPHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

function BenefitCoupon({ benefit, store, cond, collegeOk }) {
  const short = peopleShort(benefit, cond);
  // 시간 조건 혜택 (timeFrom · timeTo): 지금 시간에 받을 수 있는지. 조건이 없으면 null
  const time = benefitTimeState(benefit, store.hours);
  const timeOk = !time || time.ok;
  const ok = collegeOk && short === 0 && timeOk;
  // 인원 조건 줄: 세부 조건 중 '2명 이상 방문'처럼 필요 인원이 적힌 줄. 없으면 하나 만들어요
  const peopleRe = benefit.minPeople ? new RegExp(`(^|[^0-9])${benefit.minPeople}\\s*명`) : null;
  const rows = benefit.details.map((d) => {
    const people = !!(peopleRe && peopleRe.test(d));
    return { text: d, kind: people ? (short ? "miss" : "met") : "info", people };
  });
  if (benefit.minPeople && !rows.some((r) => r.people)) rows.unshift({ text: `${benefit.minPeople}명 이상 방문`, kind: short ? "miss" : "met", people: true });
  // 시간 줄은 맨 위에: '지금 받을 수 있어요 · 오후 9시까지' 또는 '오후 6시부터 오후 9시까지 받을 수 있어요'
  if (time) rows.unshift({ text: time.text, kind: time.ok ? "met" : "miss", people: false });
  const stamp = ok ? ["받을 수", "있어요"] : !collegeOk ? ["조건이", "달라요"] : short ? [`${short}명`, "더 필요"] : ["지금은", "시간 밖"];
  const status = ok
    ? "지금 조건으로 받을 수 있어요"
    : !collegeOk
    ? store.collegeRule === "any"
      ? `${store.providerCollege} 학생이 같이 가야 받을 수 있어요`
      : `${store.providerCollege} 학생끼리 가야 받을 수 있어요`
    : short
    ? `${short}명 더 있어야 받을 수 있어요`
    : time.text;
  return (
    <article className={`coupon ${ok ? "is-ok" : "is-off"}`} aria-label={`${benefit.fullTitle || benefit.title}. ${status}`}>
      <div className="coupon-stub" aria-hidden="true">
        <CouponGlyph name="ticket" size={22} />
        <span>
          {stamp[0]}
          <br />
          {stamp[1]}
        </span>
      </div>
      <div className="coupon-body">
        <h3>{benefit.fullTitle || benefit.title}</h3>
        <ul>
          {rows.map((r) => (
            <li key={r.text} className={`is-${r.kind}`}>
              <CouponGlyph name={r.kind === "met" ? "check" : r.kind} />
              <span>
                {r.text}
                {r.kind === "miss" && r.people && <small> · 지금 {cond.people}명</small>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </article>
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
            ? `${formatDate(last.day || last.at.slice(0, 10))}에 제보했어요. 운영팀이 확인하고 고칠게요.`
            : "알려 주시면 운영팀이 확인하고 고쳐요. 다른 학생이 헛걸음하지 않게 도와주세요."}
        </small>
      </div>
      <button onClick={onReport}>{last ? "또 제보하기" : "제보하기"}</button>
    </div>
  );
}
