/* 공통 컴포넌트
   아이콘 · 썸네일 · 북마크 · 매장 줄 · 정렬 버튼 · 상단 UI · 토스트 · 하단 탭 */

function Icon({ name, size = 24, alt = "" }) {
  // ic-이름: 다크 모드에서 검정 선 아이콘만 밝게 바꿀 때 써요 (style.css 끝)
  return <img className={`ic ic-${name}`} src={`images/icons/${name}.svg`} width={size} height={size} alt={alt} />;
}

/* 썸네일: store.photo는 192px 정사각형 WebP (docs/data-guide.md 사진)
   - width · height를 적어 두면 사진이 오기 전에도 자리가 잡혀 줄이 덜컹거리지 않아요
   - loading="lazy": 화면 근처에 올 때 받아요 (첫 화면에 보이는 줄은 그려지자마자 받아요)
   - decoding="async": 사진을 푸는 동안 스크롤 · 탭이 멈추지 않게 */
function Thumb({ store, size = 64 }) {
  if (store.photo) {
    return (
      <div className="thumb" style={{ width: size, height: size }}>
        <img className="photo" src={store.photo} width={size} height={size} loading="lazy" decoding="async" alt="" />
      </div>
    );
  }
  const icon = categoryIcon(store.category);
  return (
    <div className={`thumb cat-${store.category}`} style={{ width: size, height: size }}>
      <Icon name={icon} size={Math.round(size * 0.4375)} />
    </div>
  );
}

function BookmarkButton({ on, onToggle, name, size = 24, variant = "list" }) {
  const icon = on ? (variant === "detail" ? "bookmark-detail" : "bookmark-on") : "bookmark";
  // 담는 순간에만 튀어요: 처음 그릴 때 이미 담긴 북마크는 움직이지 않게
  const prev = useRef(on);
  const [bump, setBump] = useState(false);
  useEffect(() => {
    if (on && !prev.current) setBump(true);
    prev.current = on;
  }, [on]);
  return (
    <button
      className={`bm-btn ${bump ? "is-bump" : ""}`}
      onAnimationEnd={() => setBump(false)}
      aria-pressed={on}
      aria-label={on ? `${name} 즐겨찾기에서 빼기` : `${name} 즐겨찾기에 담기`}
      onClick={(e) => {
        e.stopPropagation();
        // 담을 때만 아주 짧게 '툭' (진동을 지원하는 휴대폰에서만 · 뺄 때는 조용히)
        if (!on && navigator.vibrate) {
          try {
            navigator.vibrate(8);
          } catch (err) {
            /* 진동을 막아 둔 브라우저 */
          }
        }
        onToggle();
      }}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

/* 매장 줄 (목록 · 즐겨찾기 · 최근 본 가게 · 지도 카드 · 지도 목록 시트)
   - 같이 가는 인원이 모자란 혜택은 흐리게 + 'N명 더 필요' (docs/ui-proposal U3)
   - 단과대 제휴인데 지금 조건이 그 단과대만이 아니면 (최근 본 가게처럼 조건과 상관없이 보일 때) '○○ 전용'
   - React.memo: 검색어를 칠 때마다 앱 전체가 다시 그려져도, 바뀐 게 없는 줄은 건너뛰어요.
     그래서 함수 props(onToggleFav · onOpen)는 늘 같은 함수여야 해요 (app.js rowProps).
     onToggleFav는 가게를 받아요: onToggleFav(store)
   - distText: 내 위치 기준이면 위치가 바뀔 때마다 거리가 달라져서, 보이는 거리 글자를 props로 받아 비교해요 */
/* maxBenefits: 지도 카드처럼 좁은 곳에서는 혜택을 이만큼만 보이고 나머지는 '혜택 N개 더'로 줄여요 (전부는 상세에서) */
const StoreRow = React.memo(function StoreRow({ store, base, isFav, favCount, onToggleFav, onOpen, cond = null, distText, q = null, flipKey, maxBenefits = 0 }) {
  const collegeOk = !cond || isEligible(store, cond);
  const shown = maxBenefits > 0 ? store.benefits.slice(0, maxBenefits) : store.benefits;
  const hidden = store.benefits.length - shown.length;
  return (
    <div
      className="store-row"
      data-flip={flipKey}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(store.id)}
      onKeyDown={(e) => (e.key === "Enter" ? onOpen(store.id) : null)}
    >
      <Thumb store={store} />
      <div className="info">
        <div className="name-line">
          <strong>
            <Hl text={store.name} q={q} />
          </strong>
          {store.pickOne && <span className="badge-pick">택 1</span>}
          <span className="meta">{distText || formatDistance(distanceOf(store, base))}</span>
        </div>
        {shown.map((b) => {
          const short = cond ? peopleShort(b, cond) : 0;
          const locked = !collegeOk || short > 0;
          return (
            <div className={`benefit-line ${locked ? "is-locked" : ""}`} key={b.title}>
              <span>
                <Hl text={b.title} q={q} />
              </span>
              {!collegeOk ? (
                <span className="tag is-need">{store.providerCollege} 전용</span>
              ) : short > 0 ? (
                <span className="tag is-need">{short}명 더 필요</span>
              ) : (
                b.tag && (
                  <span className="tag">
                    <Hl text={b.tag} q={q} />
                  </span>
                )
              )}
            </div>
          );
        })}
        {hidden > 0 && <div className="benefit-more">혜택 {hidden}개 더</div>}
      </div>
      <div className="save">
        <BookmarkButton on={isFav} onToggle={() => onToggleFav(store)} name={store.name} />
        {favCount > 0 && <span className="meta">{favCount}</span>}
      </div>
    </div>
  );
});

function SortButton({ sort, onClick, btnRef }) {
  return (
    <button className="sort-btn" onClick={onClick} ref={btnRef} aria-haspopup="menu">
      <Icon name="arrow-up-down" size={16} />
      {SORTS[sort].label}
      <Icon name="chevron-down" size={16} />
    </button>
  );
}

function SortBasis({ sort, base }) {
  return (
    <div className="sort-basis">
      <Icon name="map-pin" size={14} />
      {sort === "distance" ? `${BASES[base].label} 기준 · 가까운 순` : SORTS[sort].desc(base)}
    </div>
  );
}

/* 상단 UI
   variant="map"(지도 탭): 지도가 화면 전체를 쓰도록 지도 위에 뜬 얇은 머리로 바꿔요 (docs/ui-proposal U5)
   - 1줄: 로고 + 검색창 (로고는 목록 탭과 같은 자리에 있어 탭을 오가도 흔들리지 않아요)
   - 2줄: 조건 알약 + 업종 칩을 한 줄로, 넘치면 옆으로 넘겨요
   조건 알약 · 검색창 · 업종 칩은 두 모양이 같은 조각을 써요 (한쪽만 고치면 다른 쪽이 어긋나지 않게) */
function TopUI({ cond, onOpenCondition, query, setQuery, category, setCategory, categoryCounts = null, variant = "list" }) {
  const isMap = variant === "map";
  const chipsDrag = useDragScroll(); // 목록: 칩 줄 (좁은 화면에서만 넘쳐요)
  const filtersDrag = useDragScroll(); // 지도: 조건 알약 + 칩 줄
  const logo = <img className="logo" src="images/logo.svg" alt="제휴모아" />;
  const condPill = (
    <button className="cond-pill" onClick={onOpenCondition} aria-label={`조건 바꾸기: ${conditionLabel(cond)}`}>
      <Icon name="users" size={16} />
      {conditionLabel(cond, isMap)}
      <Icon name="chevron-down-blue" size={16} />
    </button>
  );
  const search = (
    <label className="search">
      <Icon name="search" size={20} />
      <span className="sr-only">가게 검색</span>
      {/* 휴대폰 키보드의 확인 키를 '검색'으로, 자동 고침 · 맞춤법 밑줄은 끄기 (가게 이름은 사전에 없어요) */}
      <input
        type="search"
        value={query}
        placeholder="매장 이름이나 메뉴로 찾기"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(e) => setQuery(e.target.value)}
        // 키보드의 '검색' 키: 결과는 이미 보이니 키보드만 내려요 (한글 조합 중 Enter는 글자 확정이라 그대로)
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
        }}
      />
      {query && (
        <button className="search-clear" onClick={() => setQuery("")} aria-label="검색어 지우기">
          <Icon name="x" size={16} />
        </button>
      )}
    </label>
  );
  /* 업종 칩: 지금 조건 · 검색어로 몇 곳인지 같이 보여요. 0곳이면 흐리게 (눌러도 돼요 · 눌러 보기 전에 결과를 알 수 있게, U7)
     '전체'는 목록 제목 · 지도 목록 버튼에 이미 'N곳'이 있어서 숫자를 빼요 */
  const chips = (
    <div className="chips drag-scroll" role="tablist" aria-label="업종" ref={isMap ? undefined : chipsDrag.ref} {...(isMap ? {} : chipsDrag.props)}>
      {CATEGORIES.map((c) => {
        const n = categoryCounts && c !== "전체" ? categoryCounts[c] || 0 : null;
        return (
          <button
            key={c}
            role="tab"
            aria-selected={category === c}
            aria-label={n === null ? undefined : `${c} ${n}곳`}
            className={`chip ${category === c ? "is-on" : ""} ${n === 0 ? "is-empty" : ""}`}
            onClick={() => setCategory(c)}
          >
            {c}
            {n !== null && <span className="chip-n">{n}</span>}
          </button>
        );
      })}
    </div>
  );
  if (isMap) {
    return (
      <div className="top-ui is-map">
        <div className="logo-row">
          {logo}
          {search}
        </div>
        <div className="map-filters drag-scroll" ref={filtersDrag.ref} {...filtersDrag.props}>
          {condPill}
          <span className="map-filters-sep" aria-hidden="true" />
          {chips}
        </div>
      </div>
    );
  }
  return (
    <div className="top-ui">
      <div className="logo-row">
        {logo}
        {condPill}
      </div>
      {search}
      {chips}
    </div>
  );
}

function Toast({ toast, onAction }) {
  // 시간이 다 되면 바로 없애지 않고 아래로 짧게 사라져요 (M5)
  const { item, leaving } = usePresence(toast, 160);
  if (!item) return null;
  return (
    <div className={`toast ${leaving ? "is-leaving" : ""}`} role="status" aria-live="polite" key={item.id}>
      <span>{item.message}</span>
      {item.action && (
        <button className={item.tone === "fav" ? "is-fav" : ""} onClick={onAction} disabled={leaving}>
          {item.action}
        </button>
      )}
    </div>
  );
}

/* 겹친 창(모달 · 시트 · 메뉴)의 포커스
   - 열리면 포커스를 창 안으로 옮겨요: 화면 읽기 프로그램이 새 창을 읽고, 키보드 Tab이 뒤 화면으로 새지 않아요
   - Tab · Shift+Tab은 창 안에서만 돌아요
   - 닫히면 창을 연 버튼으로 포커스를 돌려줘요 (키보드로 쓰던 자리를 잃지 않게)
   쓰는 법: const ref = useRef(null); useDialogFocus(ref); <div role="dialog" tabIndex={-1} ref={ref}>
   - pageKey: 한 창 안에서 내용이 통째로 바뀌면(조건 모달 → 내 소속 고르기) 넘겨서 다시 맞춰요
   - first: 처음 포커스를 줄 요소의 선택자. 없으면 창 자체(tabIndex={-1})로 옮겨요.
     입력칸에 바로 포커스를 주면 휴대폰 키보드가 갑자기 올라오니 입력칸은 고르지 않아요 */
const DIALOG_FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialogFocus(ref, pageKey = null, first = null) {
  // 연 버튼은 처음 열릴 때 한 번만 기억해요 (아래 효과보다 먼저 실행돼서 창 안으로 옮기기 전 자리예요)
  useEffect(() => {
    const opener = document.activeElement;
    return () => {
      if (opener && opener !== document.body && opener.isConnected && opener.focus) opener.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const target = (first && box.querySelector(first)) || box;
    if (target.focus) target.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== "Tab") return;
      const list = Array.from(box.querySelectorAll(DIALOG_FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
      if (!list.length) return;
      const firstEl = list[0];
      const lastEl = list[list.length - 1];
      const now = document.activeElement;
      if (e.shiftKey && (now === firstEl || now === box)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && now === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    box.addEventListener("keydown", onKey);
    return () => box.removeEventListener("keydown", onKey);
  }, [pageKey]);
}

const TAB_ITEMS = [
  { key: "list", label: "목록", on: "list-on", off: "list-off" },
  { key: "map", label: "지도보기", on: "map-on", off: "map-off" },
  { key: "favorites", label: "즐겨찾기", on: "bookmark-tab-on", off: "bookmark" },
  { key: "my", label: "마이 페이지", on: "user-on", off: "user-off" },
];

/* 하단 탭
   - 위쪽 파란 막대가 고른 탭으로 옮겨 가요: 어느 탭에서 어느 탭으로 왔는지 이어서 보여 줘요 (M10)
   - 지금 탭을 한 번 더 누르면 맨 위로 (iOS · Android 탭 바와 같은 약속) */
function TabBar({ tab, setTab, onReselect }) {
  const index = Math.max(0, TAB_ITEMS.findIndex((t) => t.key === tab));
  return (
    <nav className="tabbar" aria-label="하단 탭">
      <span className="tab-ink" style={{ transform: `translateX(${index * 100}%)` }} aria-hidden="true" />
      {TAB_ITEMS.map((t) => (
        <button
          key={t.key}
          className={`tab ${tab === t.key ? "is-on" : ""}`}
          aria-current={tab === t.key ? "page" : undefined}
          onClick={() => (tab === t.key ? onReselect && onReselect(t.key) : setTab(t.key))}
        >
          <Icon name={tab === t.key ? t.on : t.off} size={24} />
          {t.label}
        </button>
      ))}
    </nav>
  );
}

/* 화면 하나가 그리다 오류를 내도 앱 전체(탭 · 상세)가 하얗게 멈추지 않게 그 화면만 안내로 바꿔요 */
class ScreenBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    console.error("[제휴모아] 화면 오류:", error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="screen">
        <div className="empty">
          <div className="empty-icon gray">
            <Icon name="info" size={28} />
          </div>
          <h2>이 화면을 보여 주지 못했어요</h2>
          <p>잠시 후 다시 시도해 주세요. 계속되면 마이 페이지에서 제보해 주세요.</p>
          <button className="btn-primary" onClick={() => this.setState({ error: null })}>
            다시 시도
          </button>
        </div>
      </div>
    );
  }
}
