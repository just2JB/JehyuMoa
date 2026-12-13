/* 모션 도우미
   근거와 목록은 docs/motion.md. 여기에는 CSS만으로 안 되는 두 가지가 있어요.
   - usePresence: 닫힐 때 바로 사라지지 않고 퇴장 모션을 보여 준 뒤 빼기
   - useFlip: 정렬이 바뀌면 줄이 예전 자리에서 새 자리로 미끄러져 가기 (FLIP) */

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
