## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-13
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/app-shell/visual/style-rules.ts > `declarationFindings`, `checkSource` | 판정 함수에 빠져나갈 구멍이 남아 있다. 직접 돌려 확인했다. (1) CSS: `grid-gap`·`scroll-margin`은 간격 속성으로 읽히지 않는다. `color: red`, `hwb()`, `oklch()`, `text-shadow: 1px 1px black` 같은 이름 색·다른 색 함수는 걸리지 않는다. `--u3-x: 13px`처럼 `--u<n>-*` 변수 정의는 검사하지 않으면서 간격 값으로는 fallback 없이 쓰는 것을 허용한다. `font: 700 var(--foo) serif`도 통과한다. (2) TS/TSX 인라인: `padding: size`, `margin: n * 2`처럼 글자 상수가 없는 식, `{...} as React.CSSProperties`, `Record<string, CSSProperties>`, `style={getStyle()}`는 읽지 않는다. 인라인 `transition`·`boxShadow`·`linear-gradient(red, blue)`는 motion 규칙 밖이다. (3) 거짓 양성: `url(#abcd)`의 조각 식별자가 16진 색으로 걸린다. 지금 저장소에는 이런 코드가 없어 정적 시험은 통과한다. | 구멍을 막거나(이름 색·`grid-gap`·`scroll-*`·`as CSSProperties` 추가, 인라인 객체의 motion 검사) 설계의 판정 범위가 거기까지라고 기능 설계·코드 요약에 적는다. 최소한 `--u<n>-*` 정의 값에 대한 한계는 한 줄로 남긴다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/code-generation/source-manifest.json > `writes` | 매니페스트에 없는 파일이 실제로 바뀌었다. e2e 명세 7개(`tests/e2e/u14-polish-fixes/polish.spec.ts`, `u16-plugin-adoption/adoption.spec.ts`, `u18-metric-cards-dashboard/dashboard.spec.ts`, `u21-polish-spread/spread-polish.spec.ts`, `u25-report-chips/report-chips.spec.ts`, `u6-governance/governance.spec.ts`, `u7-demo/demo.spec.ts`)다. 코드 요약 5절은 이 파일들의 단언 수(전후 동일)를 적었으나, 매니페스트만 보고 차분을 읽는 사람은 놓친다. 단언 수는 유지됐다(내가 `expect(` 개수를 HEAD와 비교해 확인: 줄어든 파일 0, 늘어난 파일은 plugins-tabs +1, format +1, trace-tab +1로 요약과 일치). 저장소 밖 `.DS_Store`가 untracked로 보이는데 이 단위 것이 아니다. | `source-manifest.json`에 7개 e2e 명세를 더한다. `.DS_Store`는 커밋에 넣지 않는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/code-generation/code-summary.md > 4절 `npm run verify` 줄 | 요약은 verify가 끝까지 통과했다고 적는다. 이번 검토에서 같은 명령을 돌리자 단위·통합 단계에서 1건 실패하고 종료 코드 1로 끝났다(`tests/u15-plugin-records/server/perf/plugin-read.perf.test.ts`의 200개 플러그인 재읽기 209.8ms > 200ms). U37이 건드리지 않은 U15 서버 시험이다. 이 파일만 다시 돌리면 통과(중앙값 175.2ms, 한도 200ms)한다. 같은 시각에 내 검토 도구가 CPU를 나눠 쓴 영향이 있었을 수 있지만, 여유가 12% 정도라 이 단위의 변경과 무관하게 흔들릴 수 있다. verify가 거기서 멈춰 그 뒤 `test:e2e` 전체는 이 검토에서 돌지 못했다. 대신 `npm run build` 뒤 `check:bundle`을 따로 돌려 통과를 확인했다. | 단위 승인 전에 `npm run verify`를 한 번 더 한가한 상태에서 돌려 종료 코드 0을 확인한다. 이 시험이 또 흔들리면 팀 규칙대로 한도를 올리지 말고 측정을 안정시키는 별도 수정으로 다룬다. | New |
| R-04 | Minor | src/web/u9-traceability/TraceTree.tsx > 목록 행 `style` | 행 위아래 padding이 `2px`에서 `var(--atlas-space-xxs)`(4px)로 바뀌어 트리 행 높이가 4px 늘었다. 코드 요약 8절 편차 1은 들여쓰기 `calc`만 적고 이 변화는 적지 않았다. 들여쓰기는 20px 단위로 같다. | 의도한 눈금 맞춤(BR372.3)이면 코드 요약 편차에 한 줄 더하고, Build and Test 캡처 전후 표에서 트리 화면을 확인한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/nfr-requirements/tech-stack-decisions.md > NFR3.371 실측 | 문서는 "8색끼리 ≥ 16.623, 플러그인과 ≥ 23.012"라고 적었지만 실측은 16.622948과 23.011859라서 문서 값이 올림이다(`≥`로 읽으면 참이 아니다). 코드 요약과 시험은 내림한 16.622·23.011을 쓰므로 시험은 맞다. 사람 레인 대비 최솟값 3.0101도 문서에서 올림에 가깝다(고정 값 3.0100). | NFR 문서의 두 숫자를 내림 값으로 고치거나 "올림 표기"라고 주석을 단다. 시험 값은 그대로 둔다. | New |
| R-06 | Minor | src/web/u2-ingestion/TopBar.tsx > SettingsMenu, src/web/u7-demo/TopBarControls.tsx | 설정 버튼의 `<Icon name="settings" />`는 글자 옆에 직접 둔 것이고(`iconName`은 아이콘 전용 변형에만 적용됨), 상단 시연 버튼은 기본 HTML 버튼에 `caret-right-filled`를 앞에 둔다. 코드 요약 편차 2에 이유가 적혀 있고 axe는 라이트·다크 모두 0건이다. 다만 어두운 상단 막대에서 아이콘 색이 `currentColor`로 상속되는지, 글자와 아이콘 사이 간격이 일반 공백 하나에 기대는지는 시험이 보지 않는다. | Build and Test의 상단 막대 캡처(라이트·다크)에서 아이콘 색과 간격을 확인하고, 문제가 있으면 간격을 토큰 gap으로 옮긴다. | New |
| R-07 | Minor | src/web/app-shell/visual/tokens.css, src/web/u4-decisions-time/u4.css:236, src/web/app-shell/visual/visual-kit.css:17,66 | `--atlas-font-*-line-height` 토큰 네 개가 정의돼 있지만 CSS의 `line-height: 20px` 같은 값은 그대로이고 정적 시험도 줄 높이를 보지 않는다. 코드 요약 편차 3이 배지·간트의 높이용 값이라 남겼다고 밝혔다. 토큰이 있는데 쓰는 곳이 없는 상태는 나중에 어긋날 수 있다. | 줄 높이 토큰의 사용처를 정하거나(`.visual-kit` 본문 등), 레이아웃 높이라 토큰화하지 않는다는 결정을 deferred-backlog에 올린다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u37-style-foundation` | 8 files, 48 tests passed | 코드 요약과 같다. |
| `npx vitest run --project web tests/u37-style-foundation` | 2 files, 12 tests passed | 코드 요약과 같다. |
| `npx vitest run --coverage tests/u37-style-foundation` | 10 files, 60 tests passed. `style-rules.ts` 줄 100%, 구문 99.42%, 분기 97.19%. 전역 줄 13.43% < 80% 오류 | 예상된 단위 한정 임계값 실패다. 시험은 모두 통과. 출력에서 `tokens.ts` 행은 필터에 잡히지 않아 직접 확인하지 못했다(요약은 100% 10/10). |
| `npx playwright test tests/e2e/u37-style-foundation` | 4 passed(간격 20px 라이트·다크, axe 위반 0건 라이트·다크) | 통과. |
| `npm run verify` (전경 실행) | 종료 코드 1. 371/372 파일, 2301/2302 시험 통과. 실패 1건은 `tests/u15-plugin-records/.../plugin-read.perf.test.ts` 재읽기 209.8ms > 200ms | U37 변경과 무관한 시간 시험 흔들림으로 보인다. 단독 재실행은 통과(175.2ms). verify가 그 단계에서 멈춰 `test:e2e` 전체는 이 검토에서 돌지 못했다(위 Minor 3). |
| `npm run build` 후 `node scripts/check-bundle.mjs` (verify의 마지막 단계를 따로 실행) | 통과. 진입 701,283B(Node 26, 한도 709,610B), `decision-graph` 9,270B(한도 30,720B), 정적 도달 없음, 진입 금지 문자열 2개 0건, export 경로 131.5 KB(한도 150 KB) | 코드 요약의 측정과 일치. 한도는 바뀌지 않았다. 여유가 크니 Node 22 재측정 규칙(여유 1,000B 미만)에는 걸리지 않는다. |
| `aidlc engine sensor-traceability --stage code-generation ...` | `pass: true`, gaps·orphans·invalid 모두 0, findings 0 | 통과. |
| 단언 수 비교(HEAD 대 작업 트리, 변경된 시험 33개) | 줄어든 파일 0. 늘어난 파일 3(plugins-tabs 44→45, u5 format 34→35, trace-tab 22→23). 표 밖 10개 파일 포함 | 코드 요약 5절과 일치. 단언을 잃은 파일 없음. |
| 정적 시험 범위 | `src/web`·`src/shared`의 ts/tsx/css 269개(CSS 10개), 허용 목록 비어 있고 승인 문구가 파일 머리에 있음 | 250개 이상 조건 충족. 여유는 19개. |

### Summary

설계한 대로 만들어졌다. 토큰·판정 함수·색 값(NFR3.371~3.373의 이름·순서, 고정 hex가 설치된 테마와 같은지 확인하는 시험)·`decision-graph` 지연 분리(기본 래퍼, 등록, vite 그룹, check-bundle 조건, 문구, 실패 시 다시 시도, 진입에서 정적 도달 없음)는 모두 맞고 단언 수도 줄지 않았다. 막을 만한 지적은 없다. 판정 함수의 빠져나갈 구멍, 매니페스트 누락, 내 verify 실행의 U15 시간 시험 실패(단독 통과), 몇 가지 눈에 안 띄는 시각 변화는 승인 전에 저울질할 만한 Minor다. 처리 편차(`node -e` 편집, 지워진 verify 출력, Playwright가 지운 임시 팔레트 스크립트)는 결과에 영향이 없다. 색 값은 시험 안에서 U28 도우미로 다시 재고, 편집 결과 차이는 `git diff`로 읽을 수 있다. (이 검토 중 판정 함수를 직접 시험하느라 프로젝트 밖 임시 파일 한 개를 쓴 것은 검토자 쪽 절차 편차다. 어느 산출물에도 영향이 없다.)
