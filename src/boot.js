/* 시작 준비 (JSX가 아닌 일반 스크립트)
   index.html에서 Babel 바로 다음에 defer로 실행돼요. Babel은 HTML을 다 읽은 뒤(DOMContentLoaded)
   text/babel 파일들을 받아 변환하는데, 그보다 먼저 아래 일을 해 둬요.

   1) Babel 프리셋 "jsx" 등록
      Babel Standalone의 기본 설정(react + env)은 모든 파일을 옛 브라우저용 문법까지 바꿔 보느라 느려요.
      요즘 브라우저는 ?. ?? async 같은 문법을 그대로 실행하니 JSX만 바꾸면 돼요.
      index.html의 모든 JSX 태그에 data-presets="jsx"가 붙어 있어요.
      runtime: "classic" → JSX를 React.createElement로 바꿔요 (import가 생기지 않게 · 이 프로젝트는 모듈 없이 전역 React를 써요)
      배포 주소에서는 소스맵을 만들지 않아요 (아래 no-inline-maps · Live Server에서는 그대로)
   2) 열리지 않을 때 안내
      라이브러리(React · ReactDOM · Babel)를 못 받았거나, 앱이 15초가 지나도 그려지지 않으면
      스플래시에 '앱을 열지 못했어요 · 다시 시도'를 보여 줘요 (계속 로고만 보고 기다리지 않게).
      앱이 그려지면 src/components/Splash.js가 window.JEHYU_BOOT.mounted = true 로 알려 줘요.
   3) 서비스 워커(sw.js) 등록
      페이지를 다 불러온 뒤에 등록해요 (첫 화면을 그리는 데 쓸 인터넷 · 시간을 나눠 쓰지 않게).
      한 번 연 뒤에는 인터넷이 약하거나 끊겨도 마지막으로 받은 제휴 정보로 목록 · 상세가 열려요.
      https 주소나 내 컴퓨터(localhost · 127.0.0.1 · Live Server)에서만 동작해요. */
(function () {
  var boot = (window.JEHYU_BOOT = window.JEHYU_BOOT || { mounted: false });

  function showFailure() {
    if (boot.mounted) return;
    var splash = document.getElementById("splash");
    if (splash) splash.classList.add("is-failed");
  }

  if (!window.React || !window.ReactDOM || !window.Babel) {
    // CDN이 막혔거나 무결성 값(SRI)이 맞지 않아 실행되지 않은 라이브러리가 있어요
    showFailure();
    console.error("[제휴모아] React · ReactDOM · Babel 중 불러오지 못한 것이 있어요. 인터넷 연결이나 index.html의 주소 · integrity 값을 확인하세요.");
  } else {
    var preset = {
      presets: [[window.Babel.availablePresets.react, { runtime: "classic" }]],
    };
    // 배포(내 컴퓨터가 아닌 주소)에서는 소스맵을 만들지 않아요.
    // Babel의 script 태그 변환은 늘 inline 소스맵을 붙여서 변환 시간이 늘고(느린 휴대폰에서 약 0.3초) 코드가 3배 넘게 커져요.
    // JSX만 바꾸니 변환한 코드가 원래 파일과 거의 같아서, 줄 번호를 그대로 두고(retainLines) 파일 이름(sourceURL)만 붙여도
    // 오류 위치를 찾을 수 있어요. Live Server(localhost · 127.0.0.1)에서는 개발용으로 소스맵을 그대로 둬요.
    // Babel 내부 값(file.opts)을 바꾸는 방법이라 Babel 버전을 올리면 다시 확인해 주세요 (8.1.8에서 확인)
    var dev = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (!dev) {
      preset.plugins = [
        {
          name: "no-inline-maps",
          pre: function (file) {
            file.opts.sourceMaps = false;
            file.opts.generatorOpts.sourceMaps = false;
            file.opts.generatorOpts.retainLines = true;
          },
          visitor: {
            Program: {
              exit: function (path, state) {
                // Babel이 주소를 파일 경로처럼 바꿔요 ("/https:/주소/...") → 원래 주소로 되돌려 붙여요
                var name = String(state.filename || "").replace(/^\/?(https?):\/+/, "$1://");
                if (name) path.addComment("trailing", "# sourceURL=" + name, true);
              },
            },
          },
        },
      ];
    }
    window.Babel.registerPreset("jsx", preset);
    setTimeout(showFailure, 15000);
  }

  var local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if ("serviceWorker" in navigator && (location.protocol === "https:" || local)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker
        .register("sw.js")
        .then(function () {
          return navigator.serviceWorker.ready;
        })
        .then(function (reg) {
          // 서비스 워커가 생기기 전에 이미 받은 파일(아이콘 · 사진 · 라이브러리)도 오프라인용으로 담아 두라고 알려요
          var urls = performance.getEntriesByType("resource").map(function (e) {
            return e.name;
          });
          if (reg.active) reg.active.postMessage({ type: "cache-urls", urls: urls });
        })
        .catch(function (err) {
          console.warn("[제휴모아] 서비스 워커를 등록하지 못했어요. 오프라인에서는 열리지 않아요.", err);
        });
    });
  }
})();
