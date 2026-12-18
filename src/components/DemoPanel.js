/* PC 시연 패널
   넓은 화면(PC)에서 앱 화면 바깥 오른쪽에만 보여요. 휴대폰 폭에서는 CSS로 숨겨요.
   앱 안에서 할 수 있는 일(화면 이동 · 가게 열기 · 데이터 지우기)은 앱으로 시연하고, 여기에는 PC에 없는 것만 둬요.
   - 가상 내 위치: PC는 GPS가 없거나 학교와 멀어서 방향 버튼 · 키보드 화살표로 내 위치를 움직여요
     (화살표는 앱 안의 아무것도 고르지 않았거나 이 패널을 누른 뒤에만: 정렬 메뉴 · 상세 스크롤 · 지도 핀의 화살표를 빼앗지 않게)
   - 모션 느리게(×4): 발표에서 모션 근거(docs/motion.md)를 설명할 때 */

const DEMO_STEP = 10; // 한 번에 10m, Shift를 누르면 5배

function movePoint(p, dx, dy) {
  // dx: 동쪽(+) m, dy: 북쪽(+) m
  return {
    lat: p.lat + dy / 111320,
    lng: p.lng + dx / (111320 * Math.cos((p.lat * Math.PI) / 180)),
  };
}

function DemoPanel({ myPos, demoLoc, setDemoLoc, onMove, onUseAsBase }) {
  const [open, setOpen] = useState(true);
  const [slow, setSlow] = useState(false);
  const pos = myPos || BASES.gate;
  // 화살표를 빨리 여러 번 눌러도(키 누르고 있기) 앞 이동이 반영된 위치에서 이어 가게
  const posRef = useRef(pos);
  posRef.current = pos;
  const moveBy = (dx, dy) => {
    const next = movePoint(posRef.current, dx, dy);
    posRef.current = next;
    onMove(next);
  };

  const move = (dx, dy, mult = 1) => {
    if (!demoLoc) setDemoLoc(true);
    moveBy(dx * DEMO_STEP * mult, dy * DEMO_STEP * mult);
  };
  const jump = (p) => {
    if (!demoLoc) setDemoLoc(true);
    onMove({ lat: p.lat, lng: p.lng });
  };

  // 키보드 화살표: 포커스가 아무 데도 없거나(body) 이 패널 안일 때만.
  // 앱 안(정렬 메뉴 · 상세 · 목록 · 지도 핀)에 포커스가 있으면 화살표는 그곳의 것이에요 (메뉴 이동 · 스크롤 · 지도 이동)
  useEffect(() => {
    if (!demoLoc) return;
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t !== document.body && t !== document.documentElement && !(t.closest && t.closest(".demo"))) return;
      const dir = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (!dir) return;
      e.preventDefault();
      const mult = e.shiftKey ? 5 : 1;
      moveBy(dir[0] * DEMO_STEP * mult, dir[1] * DEMO_STEP * mult);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [demoLoc]);

  // 모션 느리게: CSS 애니메이션 · 전환이 시작될 때 재생 속도를 1/4로, JS 모션은 motionScale()로
  useEffect(() => {
    window.JEHYU_MOTION_SCALE = slow ? 4 : 1;
    if (!slow) return;
    const slowDown = (e) => {
      if (!e.target.getAnimations) return;
      e.target.getAnimations().forEach((a) => {
        if (a.playbackRate === 1) a.playbackRate = 0.25;
      });
    };
    document.addEventListener("animationstart", slowDown, true);
    document.addEventListener("transitionrun", slowDown, true);
    return () => {
      window.JEHYU_MOTION_SCALE = 1;
      document.removeEventListener("animationstart", slowDown, true);
      document.removeEventListener("transitionrun", slowDown, true);
    };
  }, [slow]);

  if (!open) {
    return (
      <button className="demo-fab" onClick={() => setOpen(true)} aria-label="시연 패널 열기">
        시연 패널
      </button>
    );
  }

  const distGate = Math.round(metersBetween(pos, BASES.gate) / 10) * 10;

  return (
    <aside className="demo" aria-label="시연 패널">
      <div className="demo-head">
        <b>시연 패널</b>
        <small>PC에서만 보여요</small>
        <button onClick={() => setOpen(false)} aria-label="시연 패널 접기">
          <Icon name="x" size={16} />
        </button>
      </div>

      <section>
        <h3>
          가상 내 위치
          <button
            role="switch"
            aria-checked={demoLoc}
            className={`demo-switch ${demoLoc ? "is-on" : ""}`}
            onClick={() => {
              if (!demoLoc) onMove(pos);
              setDemoLoc(!demoLoc);
            }}
          >
            {demoLoc ? "켜짐" : "꺼짐"}
          </button>
        </h3>
        <div className="demo-pad">
          <button className="up" onClick={(e) => move(0, 1, e.shiftKey ? 5 : 1)} aria-label="북쪽으로 10m">
            ↑
          </button>
          <button className="left" onClick={(e) => move(-1, 0, e.shiftKey ? 5 : 1)} aria-label="서쪽으로 10m">
            ←
          </button>
          <span className="mid" aria-hidden="true">
            10m
          </span>
          <button className="right" onClick={(e) => move(1, 0, e.shiftKey ? 5 : 1)} aria-label="동쪽으로 10m">
            →
          </button>
          <button className="down" onClick={(e) => move(0, -1, e.shiftKey ? 5 : 1)} aria-label="남쪽으로 10m">
            ↓
          </button>
        </div>
        <p className="demo-note">패널을 누른 뒤에는 키보드 화살표로도 움직여요. Shift를 누르면 50m씩 가요.</p>
        <div className="demo-grid">
          <button onClick={() => jump(BASES.gate)}>정문으로</button>
          <button onClick={() => jump(BASES.back)}>후문으로</button>
        </div>
        <p className="demo-note" aria-live="polite">
          {demoLoc ? `정문에서 ${formatDistance(distGate)}` : "켜면 지도에 파란 점이 생기고, 움직이면 지도가 따라가요"}
        </p>
        <button className="demo-wide" disabled={!demoLoc} onClick={onUseAsBase}>
          이 위치 기준 가까운 순
        </button>
      </section>

      <section>
        <h3>
          모션 느리게 (×4)
          <button role="switch" aria-checked={slow} className={`demo-switch ${slow ? "is-on" : ""}`} onClick={() => setSlow(!slow)}>
            {slow ? "켜짐" : "꺼짐"}
          </button>
        </h3>
        <p className="demo-note">발표에서 모션 근거(docs/motion.md)를 설명할 때 써요</p>
      </section>
    </aside>
  );
}
