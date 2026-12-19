/* 저장
   새로고침해도 남는 상태 (localStorage) */

function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem("jehyumoa:" + key);
      return saved !== null ? JSON.parse(saved) : initial;
    } catch (e) {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("jehyumoa:" + key, JSON.stringify(value));
    } catch (e) {
      /* 저장 공간을 쓸 수 없으면 메모리에서만 유지 */
    }
  }, [key, value]);
  return [value, setValue];
}

/** 화면 모드: "system"(기기 설정 따르기) | "light" | "dark".
    <html data-theme>에 실제로 쓸 색("light" | "dark")을 붙이고 주소창 색(theme-color)도 맞춰요.
    "system"이면 기기 설정이 바뀔 때(저녁에 자동 다크 등) 바로 따라가요. 첫 그림은 index.html 머리 스크립트가 같은 규칙으로 정해요 */
function useTheme() {
  const [theme, setTheme] = usePersistentState("theme", "system");
  useEffect(() => {
    const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const apply = () => {
      const dark = theme === "dark" || (theme !== "light" && !!mq && mq.matches);
      const next = dark ? "dark" : "light";
      const changed = document.documentElement.getAttribute("data-theme") !== next;
      document.documentElement.setAttribute("data-theme", next);
      // 네이버 지도는 스타일을 지도를 만들 때 정해서, 바뀌면 지도 화면에 알려 새로 만들게 해요 (src/lib/maps.js useMapTheme)
      if (changed) window.dispatchEvent(new Event("jehyu:theme"));
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? "#15171c" : "#ffffff");
    };
    apply();
    if (theme !== "system" || !mq) return;
    // 예전 Safari(13 이하)는 addEventListener 대신 addListener만 있어요
    if (mq.addEventListener) mq.addEventListener("change", apply);
    else mq.addListener(apply);
    return () => (mq.removeEventListener ? mq.removeEventListener("change", apply) : mq.removeListener(apply));
  }, [theme]);
  return [theme, setTheme];
}
