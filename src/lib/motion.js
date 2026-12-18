/* 모션 도우미
   근거와 목록은 docs/motion.md. 여기에는 CSS만으로 안 되는 두 가지가 있어요.
   - usePresence: 닫힐 때 바로 사라지지 않고 퇴장 모션을 보여 준 뒤 빼기
   - useFlip: 정렬이 바뀌면 줄이 예전 자리에서 새 자리로 미끄러져 가기 (FLIP)
   - useSheetDrag(맨 아래): 아래 시트를 손잡이로 끌어 내려 닫기 */

const EASE_OUT = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** 시연 패널의 '모션 느리게'가 켜지면 4 (퇴장 · FLIP 시간도 같이 늘려요) */
function motionScale() {
  return window.JEHYU_MOTION_SCALE || 1;
}

function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

/** value가 null이 돼도 ms 동안은 마지막 값을 계속 돌려줘요 (그동안 leaving = true)
    값이 다른 값으로 바로 바뀌면 퇴장 없이 새 값으로 바꿔요 (예: 정렬 메뉴 → 거리 기준 모달) */
function usePresence(value, ms) {
  const [shown, setShown] = useState(value);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (value) {
      setShown(value);
      setLeaving(false);
      return;
    }
    if (!shown) return;
    if (prefersReducedMotion()) {
      setShown(null);
      return;
    }
    setLeaving(true);
    const t = setTimeout(() => {
      setShown(null);
      setLeaving(false);
    }, ms * motionScale());
    return () => clearTimeout(t);
  }, [value]);
  return { item: value || shown, leaving: !value && leaving };
}

/** 목록 줄 FLIP
    boxRef 안의 자식들은 data-flip="고유 키"를 가져요. order(키를 이은 글자)가 바뀔 때마다
    - 원래 있던 줄: 예전 위치 → 새 위치로 0.32초 동안 이동 (어디로 갔는지 눈으로 따라갈 수 있게)
    - 새로 생긴 줄: 제자리에서 살짝 올라오며 나타남 (위에서부터 조금씩 늦게, 최대 0.12초)
    - 처음 그릴 때는 움직이지 않아요 (탭 전환 모션이 따로 있어요) */
function useFlip(boxRef, order) {
  const prev = useRef(null);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) {
      // 결과가 0곳이 돼 목록이 사라졌으면, 다시 생길 때 줄이 나타나는 모션을 보여 줘요
      if (prev.current) prev.current = new Map();
      return;
    }
    const kids = Array.from(box.children);
    const next = new Map(kids.map((el) => [el.dataset.flip, el.offsetTop]));
    const before = prev.current;
    prev.current = next;
    if (!before || prefersReducedMotion() || !kids[0] || !kids[0].animate) return;

    // 화면에 보이는 범위 밖에서 밖으로 가는 줄은 움직여도 안 보이니 건너뛰어요
    const scroller = box.closest(".screen") || box;
    const viewTop = scroller.scrollTop - 80;
    const viewBottom = scroller.scrollTop + scroller.clientHeight + 80;
    let entering = 0;
    kids.forEach((el) => {
      const key = el.dataset.flip;
      const to = next.get(key);
      const from = before.get(key);
      el.getAnimations().forEach((a) => a.cancel());
      if (from === undefined) {
        el.animate(
          [
            { opacity: 0, transform: "translateY(8px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 220 * motionScale(), delay: Math.min(entering++, 6) * 20 * motionScale(), easing: EASE_OUT, fill: "backwards" }
        );
        return;
      }
      const dy = from - to;
      if (Math.abs(dy) < 1) return;
      const visible = (y) => y > viewTop && y < viewBottom;
      if (!visible(from) && !visible(to)) return;
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 320 * motionScale(), easing: EASE_OUT });
    });
  }, [order]);
}

/** 숫자가 바뀌는 순간에만 class를 붙여 한 번 톡 (같은 자리 숫자 변화는 눈에 잘 안 띄어요) */
function Bump({ value, children, className = "" }) {
  const first = useRef(true);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setOn(true);
  }, [value]);
  return (
    <span className={`bump-num ${on ? "is-bump" : ""} ${className}`} onAnimationEnd={() => setOn(false)}>
      {children}
    </span>
  );
}

/* ---------- 아래 시트 끌어서 닫기 (docs/motion.md M13) ----------
   손잡이 · 시트 머리를 잡고 아래로 끌면 시트가 손가락을 따라 내려오고,
   80px 넘게 내리거나 아래로 빠르게 튕기면 닫혀요. 덜 끌면 제자리로 돌아가요.

   쓰는 법 (지도 목록 시트 · 제보 시트):
     const drag = useSheetDrag({ onClose: () => setOpen(false) });
     <div className="my-sheet" ref={drag.sheetRef}>               ← 움직일 시트
       <div className="my-sheet-head" {...drag.handleProps}>     ← 잡고 끌 곳 (손잡이 · 제목). 안의 버튼도 그대로 눌려요
         <button className="…" onClick={close} aria-label="닫기"><span className="sheet-grip" /></button>
         <h2>제목</h2>
       </div>
       <div className="my-sheet-body">…스크롤되는 내용…</div>      ← 내용 쪽은 끌지 않아요 (스크롤과 다투지 않게)
     </div>
   - handleProps는 style(touch-action: none · 글자 선택 막기)을 같이 줘요. 끄는 동안 화면이 스크롤 · 확대되지 않게요.
     style을 더 줘야 하면 style={{ ...drag.handleProps.style, … }} 처럼 합쳐 주세요.
   - 시트의 들어오기 · 나가기 애니메이션은 transform을 쓰므로, 끌기는 겹치지 않게 CSS 'translate' 속성을 써요.
     그래서 닫히면 나가기 애니메이션(usePresence + .is-leaving)이 손을 뗀 자리에서 이어져 내려가요.
   - 6px 넘게 움직이면 끌기로 보고, 그 뒤 따라오는 클릭(손잡이 버튼 등)은 버려요. 덜 움직이면 그냥 누른 거예요.
   - 손가락을 따라 움직이는 건 애니메이션이 아니라 직접 조작이라 움직임 줄이기에서도 따라와요.
     제자리로 돌아가는 움직임만 움직임 줄이기면 바로 돌아가요.
   - 키보드 · 화면 읽기 사용자는 손잡이 버튼 · ESC로 닫아요 (끌기는 덤이에요). */
const SHEET_CLOSE_PX = 80; // 이만큼 내리면 닫기
const SHEET_FLING = 0.5; // px/ms: 이보다 빠르게 아래로 튕기면 조금만 끌어도 닫기
const SHEET_TAP_PX = 6; // 이보다 덜 움직이면 끌기가 아니라 누르기

function useSheetDrag({ onClose, closeAt = SHEET_CLOSE_PX } = {}) {
  const sheetRef = useRef(null);
  const drag = useRef(null);
  const dragged = useRef(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose; // 늘 최신 onClose를 불러요

  const moveTo = (y, ms) => {
    const el = sheetRef.current;
    if (!el) return;
    el.style.transition = ms ? `translate ${ms}ms ${EASE_OUT}` : "none";
    el.style.translate = y ? `0 ${y}px` : "";
  };

  const onPointerDown = (e) => {
    dragged.current = false;
    if (e.button !== 0 || !sheetRef.current) return;
    drag.current = { id: e.pointerId, y0: e.clientY, y: 0, lastY: e.clientY, lastT: e.timeStamp, v: 0, on: false };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const raw = e.clientY - d.y0;
    if (!d.on) {
      if (Math.abs(raw) < SHEET_TAP_PX) return;
      d.on = true;
      dragged.current = true;
      e.currentTarget.setPointerCapture(d.id);
    }
    // 아래로는 손가락 그대로, 위로는 더 열릴 곳이 없으니 조금만(1/5) 따라와요
    d.y = raw > 0 ? raw : raw / 5;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.v = 0.7 * ((e.clientY - d.lastY) / dt) + 0.3 * d.v;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    moveTo(d.y, 0);
  };
  const settle = (e, canClose) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.on) return;
    const fling = d.v > SHEET_FLING && d.y > 16;
    if (canClose && (d.y > closeAt || fling)) {
      // 시트를 이 자리에 둔 채 닫아요: 나가기 애니메이션이 여기서 이어져요
      if (closeRef.current) closeRef.current();
    } else {
      moveTo(0, prefersReducedMotion() ? 0 : 200 * motionScale());
    }
  };
  const onClickCapture = (e) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.stopPropagation();
    e.preventDefault();
  };

  return {
    sheetRef,
    handleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e) => settle(e, true),
      // 브라우저가 손가락을 가져가면(전화 · 알림 등) 닫지 않고 제자리로
      onPointerCancel: (e) => settle(e, false),
      onClickCapture,
      style: { touchAction: "none", userSelect: "none", WebkitUserSelect: "none" },
    },
  };
}
