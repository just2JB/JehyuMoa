/* PC 시연 패널
   넓은 화면(PC)에서 앱 화면 바깥 오른쪽에만 보여요. 휴대폰 폭에서는 CSS로 숨겨요.
   - 화면 바로 가기 · 가게 상세 열기 · 뒤로
   - 가상 내 위치: 방향 버튼 · 키보드 화살표로 움직이기 (PC는 GPS가 없거나 학교와 멀어서)
   - 모션 느리게 (발표에서 모션 근거를 설명할 때)
   - 시연 데이터 초기화 */

const DEMO_STEPS = [10, 50];

function movePoint(p, dx, dy) {
  // dx: 동쪽(+) m, dy: 북쪽(+) m
  return {
    lat: p.lat + dy / 111320,
    lng: p.lng + dx / (111320 * Math.cos((p.lat * Math.PI) / 180)),
  };
}

function DemoPanel({ stores, tab, myPos, demoLoc, setDemoLoc, onMove, onUseAsBase, openStore }) {
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState(DEMO_STEPS[0]);
  const [pick, setPick] = useState("");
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
  const target = stores.find((s) => s.id === pick) || stores[0];

  const move = (dx, dy) => {
    if (!demoLoc) setDemoLoc(true);
    moveBy(dx * step, dy * step);
  };
  const jump = (p) => {
    if (!demoLoc) setDemoLoc(true);
    onMove({ lat: p.lat, lng: p.lng });
  };

  // 키보드 화살표 (입력칸에 쓰는 중이 아닐 때만)
  useEffect(() => {
    if (!demoLoc) return;
    const onKey = (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.altKey || e.ctrlKey || e.metaKey) return;
      const dir = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (!dir) return;
      e.preventDefault();
      const mult = e.shiftKey ? 5 : 1;
      moveBy(dir[0] * step * mult, dir[1] * step * mult);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [demoLoc, step]);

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

  const reset = () => {
    if (!window.confirm("즐겨찾기 · 최근 본 가게 · 조건 · 제보 기록을 처음 상태로 되돌릴까요?")) return;
    Object.keys(localStorage)
      .filter((k) => k.startsWith("jehyumoa:"))
      .forEach((k) => localStorage.removeItem(k));
    window.location.hash = "#/list";
    window.location.reload();
  };

  if (!open) {
    return (
      <button className="demo-fab" onClick={() => setOpen(true)} aria-label="시연 패널 열기">
        시연 패널
      </button>
    );
  }

  const distGate = metersBetween(pos, BASES.gate);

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
        <h3>화면</h3>
        <div className="demo-grid">
          {TAB_ITEMS.map((t) => (
            <button key={t.key} className={tab === t.key ? "is-on" : ""} onClick={() => navigate("/" + t.key)}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="demo-row">
          <select value={target ? target.id : ""} onChange={(e) => setPick(e.target.value)} aria-label="열 가게">
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button onClick={() => target && openStore(target.id)}>상세 열기</button>
        </div>
        <div className="demo-row">
          <button onClick={() => target && navigate("/map/" + encodeURIComponent(target.id))}>지도에서 이 가게</button>
          <button onClick={() => window.history.back()}>← 뒤로</button>
        </div>
      </section>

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
          <button className="up" onClick={() => move(0, 1)} aria-label="북쪽으로">
            ↑
          </button>
          <button className="left" onClick={() => move(-1, 0)} aria-label="서쪽으로">
            ←
          </button>
          <span className="mid">{step}m</span>
          <button className="right" onClick={() => move(1, 0)} aria-label="동쪽으로">
            →
          </button>
          <button className="down" onClick={() => move(0, -1)} aria-label="남쪽으로">
            ↓
          </button>
        </div>
        <div className="demo-grid two">
          {DEMO_STEPS.map((m) => (
            <button key={m} className={step === m ? "is-on" : ""} onClick={() => setStep(m)}>
              한 번에 {m}m
            </button>
          ))}
        </div>
        <p className="demo-note">키보드 화살표로도 움직여요 · Shift를 누르면 5배</p>
        <div className="demo-grid three">
          <button onClick={() => jump(BASES.gate)}>정문</button>
          <button onClick={() => jump(BASES.back)}>후문</button>
          {/* 가게 앞: 가게 핀과 겹치지 않게 남쪽으로 15m */}
          <button onClick={() => target && jump(movePoint(target, 0, -15))}>가게 앞</button>
        </div>
        <p className="demo-note">
          {demoLoc ? (
            <>
              {pos.lat.toFixed(5)}, {pos.lng.toFixed(5)}
              <br />
              정문에서 {formatDistance(Math.round(distGate / 10) * 10)}
            </>
          ) : (
            "켜면 지도에 파란 점이 생기고 움직일 때 지도가 따라가요"
          )}
        </p>
        <button className="demo-wide" disabled={!demoLoc} onClick={onUseAsBase}>
          이 위치 기준으로 가까운 순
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

      <section>
        <button className="demo-wide danger" onClick={reset}>
          시연 데이터 처음 상태로
        </button>
      </section>
    </aside>
  );
}
