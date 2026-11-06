# 코드 요약 — U14 화면 다듬기·동작 수정

> 입력: `code-generation-plan.md`(Step 1~21, 승인됨), `unit-test-instructions.md`, `construction/u14-polish-fixes/functional-design/`·`nfr-requirements/`·`nfr-design/`·`infrastructure-design/`, `inception/contract-design/contract-summary.md`(C25, C27, C29). 커밋·푸시는 하지 않았다(지휘자가 커밋한다).

## 만든 것·바꾼 것

| 구분 | 파일 |
|---|---|
| 공유 계약(C29) | `src/shared/contracts/progress.ts`(새 — `IntentProgress`, `INTENT_PROGRESS_REQUIRED_FIELDS`, `MAX_PROGRESS_KEYS` 50, `MAX_PROGRESS_KEYS_LENGTH` 8,000), `index.ts` |
| U3 서버 | `directory/progress.ts`(새 — `recordsByIntentKey` WeakMap 조회표, `stageProgress`, `splitProgressKeys`, `intentProgressRows`), `directory/base.ts`(`spaceKeyOf`·`intentKeyOf` 내보냄), `routes.ts`(`GET /intents/progress`) |
| 앱 틀 | `title.ts`(새, 순수 — `matchesRoute`·`routeFor`·`screenKeyFor`·`documentTitle`), `document-title.tsx`(새 — `TitleTargetProvider`·`useTitleTarget`·`DocumentTitle`), `now.tsx`(새 — `NowProvider`·`useNow`, 1분 틱 하나), `App.tsx`, `ShellLayout.tsx`(앱 이름 링크, `topBarOrder` 순 칸, 사이드바 머리 없앰), `registry.ts`(`topBarOrder`·`titleKey` 선택 필드), `router.ts`(`matchesRoute`를 title.ts에서 다시 내보냄), `top-bar.css` |
| 공용 부품(C25) | `visual/MetricCard.tsx`(새), `visual/RelativeTime.tsx`(새), `Avatar.tsx`·`Skeleton.tsx`(구현 바꿈, props 그대로), `HeroMetricCard.tsx`(MetricCard 틀 위), `DecisionKindBadge.tsx`(글자 사이 띄어쓰기), `index.ts`, `visual-kit.css` |
| 파비콘 | `src/web/favicon.svg`(새, 지어낸 지구본 도형), `src/web/index.html`(icon 링크) |
| U1 | `IntentDetailHeader.tsx`(진행률 칸, 앱 언어 시각), `format.ts`(고정 ko-KR 없앰 → C25 formatDateTime, `catalogLang`), `IntentList.tsx`, `messages.ts`(`u1.lang`) |
| U2 | `TopBar.tsx`(⚙ 설정 ButtonDropdown), `messages.ts`, `register.ts`(topBarOrder 20), `u2.css` |
| U3 | `list-model.ts`(새, 순수), `ProgressCell.tsx`(새 — `useIntentProgress`·`ProgressCell`), `IntentTable.tsx`(이름 → 상세, 경로 링크 셋, 진행률, 상대 시간), `IntentListPage.tsx`(필터 접힘 칸), `Dashboard.tsx`(MetricCard·스켈레톤), `PeoplePage.tsx`(아바타), `SpaceDetailPage.tsx`·`ProjectDetailPage.tsx`(진행률·제목 대상), `OrgAssignmentsPage.tsx`(앱 언어 시각), `api.ts`(`fetchIntentProgress`), `paths.ts`(`intentDetailPath`), `messages.ts`, `register.ts` |
| U4 | `DecisionKind.tsx`(새 — 배지 + D 개수, 아바타 + 이름), `feed/DecisionFeed.tsx`(줄 머리·본문 첫 줄 절대 시각), `graph/GraphParts.tsx`(점 상세), `graph/DecisionGraph.tsx`·`DecisionSearchPage.tsx`·`slots/NumberSlots.tsx`(앱 언어 시각, 배지, 카드·스켈레톤), `SummaryTab.tsx`(MetricCard), `IntentDetailPage.tsx`(제목 대상), `format.ts`(`localDateTime(iso, lang)`), `messages.ts`, `register.ts`(titleKey) |
| U5 | `share-colors.ts`(새 — 도넛과 같은 색 번호 규칙), `ShareBars.tsx`(줄마다 모델·에이전트 색), `charts/donut-slices.ts`(같은 개수 상수 공유), `CostPage.tsx`·`slots/CostSlots.tsx`(MetricCard·스켈레톤) |
| U7·U8 | `u7-demo/register.ts`(topBarOrder 30), `u8-reports-analytics/SummaryTab.tsx`(MetricCard, `SummarySkeleton`), `ReportsPage.tsx`(불러오는 중 스켈레톤) |
| 설정 | `vitest.config.ts`(include 셋, 경로 기준 셋 95%·소유자 u14), `eslint.config.js`(title.ts·list-model.ts의 React·Cloudscape 금지 블록) |
| 새 시험 | `tests/u14-polish-fixes/server/`(7 파일), `tests/u14-polish-fixes/web/`(13 파일 + `helpers.tsx`), `tests/e2e/u14-polish-fixes/polish.spec.ts`, `tests/e2e/helpers/settings.ts`(설정 메뉴 여는 도우미) |

새 실행 의존 0개(`package.json`·`package-lock.json` 무변경, `git diff`로 확인). CSP·`127.0.0.1` 바인딩·`main.ts`·`ci.yml`·`vite.config.ts`·`scripts/check-bundle.mjs` 무변경. 지난 API 응답 값 무변경(진행률은 새 경로). 샘플 데이터 무변경. 지운 파일 없음.

## 첫 화면 콘솔 오류의 실제 원인과 고친 방법 (Step 1, AC8.4.1)

- 확인 방법: `npm run build && npm run serve`(4780 포트는 이 컴퓨터에서 이미 다른 앱 인스턴스가 쓰고 있어 그 인스턴스는 건드리지 않았다), 그리고 같은 실제 빌드를 Playwright e2e 서버(`npm run serve`, 4781, 임시 데이터 폴더)로 띄워 샘플 모드 대시보드를 열었다.
- 원인: **`GET /favicon.ico` → 404**. `index.html`에 icon 링크가 없어 브라우저가 `/favicon.ico`를 따로 부르고, 서버는 점이 든 경로에 JSON 404를 준다. 콘솔에 `Failed to load resource: the server responded with a status of 404 (Not Found) @ /favicon.ico` 한 줄. 다른 오류·pageerror·4xx/5xx는 없었다.
- 참고: Playwright 기본 headless shell은 파비콘을 부르지 않아 이 오류가 보이지 않는다. 그래서 U14 끝-끝은 설치된 Playwright Chromium의 새 headless 모드(`channel: 'chromium'`, 실제 탭처럼 파비콘을 부름)로 돈다 — 고치기 전에는 실패, 고친 뒤 통과를 확인했다.
- 고침: `src/web/favicon.svg`(스크립트·이벤트 속성·foreignObject·외부 참조 없음) + `index.html`의 `<link rel="icon" type="image/svg+xml" href="./favicon.svg" />`. Vite가 `assets/favicon-<hash>.svg`(빌드 예: `favicon-DHGSVu25.svg`)로 내보내 1년 불변 캐시와 맞고, CSP(`img-src 'self'`)는 그대로. 끝-끝이 첫 화면 콘솔 오류·pageerror·4xx/5xx 0건과 파비콘 200(`image/svg+xml`)을 지킨다.

## 주요 결정과 계획·설계와 다른 점

- **intentKey 조립 위치**: 계획은 `directory/build.ts`라고 했지만 실제 조립은 `directory/base.ts`에 있어 거기서 `intentKeyOf`(·`spaceKeyOf`)를 내보내고 진행률 조회표가 같은 함수를 쓴다. 중복 프로젝트는 디렉터리처럼 첫 워크스페이스를 쓴다.
- **완료 판정**: C29의 공통 정의대로 `toStatusGroup(status) === 'complete'`(공백·대소문자 무시).
- **모르는 쿼리 400**: Fastify 기본 설정(removeAdditional)은 `additionalProperties: false`여도 모르는 쿼리를 지우고 통과시킨다(U5 경로 시험이 그 동작을 기대). NFR2.51대로 400을 주려고 처리기에서 원래 쿼리 이름을 한 번 더 보고 `keys` 말고는 `details.fields [{field:'query'}]`로 거절한다(값은 되돌리지 않음). keys 조각 오류는 `fields [{field:'keys', reason}]`, 8,001자는 스키마 오류 `/keys`.
- **경로 찾기 한 곳**: 라우트 패턴 매칭을 순수 `title.ts`로 옮기고 `router.ts`가 다시 내보낸다. `RouteOutlet`과 문서 제목이 같은 `routeFor`를 써서 어긋날 수 없다.
- **문서 제목 대상**: `useTitleTarget`이 알린 이름은 알린 경로에 묶여, 라우트가 바뀌면 같은 그리기에서 빠진다. 화면 이름 표(라우트 등록에서 확정): `/` 대시보드, `/explore` 조직 탐색, `/intents` 인텐트, `/intents/:intentKey` 인텐트(`u4.title.intent`), `/projects/:projectKey` 프로젝트(`u3.title.project`), `/spaces/:spaceKey` 팀(`u3.title.space`), `/settings/orgs` 조직 지정(`u3.crumb.orgs`, 설계의 `/people/org-assignments`는 실제 경로가 아님), `/decisions` 의사결정 찾기, `/cost` 비용, `/reports` 보고, `/trace` 추적, `/plugins` 플러그인, `/documents` 사내 문서, `/people` 사람, `/settings` 설정. 대상 이름을 알리는 화면: 인텐트 상세, 프로젝트 상세, 팀 상세.
- **위 표시줄 순서**: U3 검색(10) · 앱 틀의 데이터 모드 글자(15, `top-bar-data-mode` 그대로) · U2(20: 실제 데이터 전환 · ⚙ 설정 · 마지막 읽기·읽지 못한 기록 작은 글자) · U7(30). 기능 명세 1.1의 "검색 · 데이터 모드 글자" 순서를 지키려고 앱 틀 글자를 칸 순서 15에 넣었다.
- **설정 메뉴 expandToViewport 뺌(BR99.1과 다름)**: 화면 기준으로 펼치면 Cloudscape가 메뉴를 `<body>` 바로 아래 그려 axe `region`(moderate, 라이트·다크) 위반이 났다. 위 표시줄은 아무것도 잘라내지 않아 메뉴를 `<header>` 안에서 펼쳐도 잘리지 않는다 — 끝-끝이 메뉴 항목 넷이 화면 너비 안에 있는지 확인한다.
- **상대 시간 툴팁 위치(performance-design 3절과 다름)**: body 포털도 같은 axe `region` 위반을 냈다. 툴팁을 칸 바로 옆에 두고 `position: fixed`로 칸 아래 2px 겹쳐 그려(표 칸·overflow에 잘리지 않음) 랜드마크 안에 남게 했다. 끝-끝이 툴팁 위치(칸 아래 2px)를 확인한다.
- **종류 배지 글자 띄어쓰기(계획 Touches 밖, `DecisionKindBadge.tsx`)**: C25 배지의 기호·코드·이름이 붙은 span이라 글자·접근 가능한 이름이 "R변경 요청"이었다. props는 그대로 두고 span 사이에 공백 글자를 넣어 "■ R 변경 요청"으로 읽히게 했다(flex 간격이라 모양은 같음). 피드 줄 버튼 이름과 지난 끝-끝의 `hasText: 'R 변경 요청'`이 그대로 맞는다.
- **D 개수 순서(BR102.1과 다름)**: 배지가 코드와 이름을 한 덩어리로 그리고 C25 props를 바꿀 수 없어 "D 3 지적 처리" 대신 "◆ D 지적 처리 3건"으로 개수를 배지 뒤에 둔다.
- **아바타 원의 글자**: 원의 이니셜은 CSS `content: attr(data-initial)`로 그리고 원은 `aria-hidden`이다. 원이 글자를 더하지 않아 이름 칸의 글자(`people-name` 등)가 이름 그대로다. 미확인은 이름과 상관없이 "?".
- **U1 → U3 가져오기(새로 생긴 방향)**: U1 `IntentDetailHeader`(인텐트 상세·탐색 둘에서 씀)가 U3 `ProgressCell.tsx`(`useIntentProgress`·`ProgressCell`)를 가져온다. 진행률 요청과 글자를 한 곳에 두기 위함이고 모듈 순환은 없다(ProgressCell은 U3 api·list-model과 앱 틀만 씀). 웹 ESLint 규칙에 걸리지 않는다.
- **진행률 실패**: 앱 알림 없이 "✓ 완료"만, 콘솔에 `console.warn('u14-progress-failed', <오류 이름>)` 한 줄(경고라 첫 화면 콘솔 오류 검사와 겹치지 않음).
- **필터 칸**: 걸린 필터 수에서 시작일 범위(from·to)는 하나로 센다. 사용자가 펼치거나 접은 상태는 그 화면 안에서 유지된다.
- **비용 합계 카드**: 지난 "합계" 컨테이너 머리(h2)를 카드 라벨로 옮기되 h2 태그(키 라벨 모양)는 유지했다 — 처음에 머리를 없앴더니 차트 제목 h3가 h1 바로 뒤에 와 axe heading-order(moderate)가 났다.
- **스켈레톤을 쓴 자리**: 대시보드 카드 여섯, U4 대시보드·프로젝트 숫자 칸, 최근 결정(줄), U5 비용 칸·비용 합계, U8 보고 요약 카드 다섯, 핵심 지표(지난 그대로). 카드 스켈레톤 높이 96px = MetricCard 최소 높이 96px.
- **다른 단위 파일의 작은 호출부 변경(계획 Touches 밖)**: U1 `format.ts`의 시그니처가 언어를 받게 되어 `IntentList.tsx`·`OrgAssignmentsPage.tsx`, U4 `localDateTime`이 언어를 받게 되어 `DecisionGraph.tsx`를 고쳤다. U8 보고 요약 스켈레톤을 그리려고 `ReportsPage.tsx`를, 진행률을 팀 표에도 보이려고 `SpaceDetailPage.tsx`·`ProjectDetailPage.tsx`를 고쳤다.
- **U1 `IntentList`의 언어**: 이 부품은 앱 틀 상태 없이도 그려지므로(지난 시험) `useShell` 대신 문구 목록의 `u1.lang`으로 언어를 읽는다.
- **"추적 목록의 시각"(BR101.2)**: 해당 없음 — U9 추적 목록(`src/web/u9-traceability/`)은 시각을 보이지 않는다(시각 필드·고정 ko-KR 형식 없음, 코드 리뷰에서 확인).
- **끝-끝 "쪽 바꿈 → 진행률 1초"**: 샘플 데이터는 인텐트가 9개라 쪽이 하나다. 대신 메뉴 [인텐트]를 눌러 목록을 연 뒤 진행률 칸이 보일 때까지를 쟀다(쪽 바꿈 때의 늦은 응답 버림은 화면 시험이 44개 지어낸 인텐트로 확인).

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u14-polish-fixes` | 20 파일, 99개 통과 |
| `npx vitest run tests/u14-polish-fixes --coverage` | 시험 모두 통과. 범위 실행이라 전체 80%(25.93%)로 끝남 — 안내문대로 시험 실패 아님. 경로 기준 셋: `directory/progress.ts` 100%, `app-shell/title.ts` 100%, `u3-hierarchy-people/list-model.ts` 100%(줄). 새 부품: now·MetricCard·RelativeTime·Skeleton·Avatar·ProgressCell·DecisionKind·share-colors 100%, document-title 96.87%, HeroMetricCard 94.44% |
| `npx playwright test tests/e2e/u14-polish-fixes` | 7개 통과(라이트·다크 axe 테마별 시험 둘 포함) |
| 끝-끝 전체 | 92개 통과 |
| `npm run verify` | **통과, 250초**(257 파일 1,455개, 끝-끝 92개, 묶음 검사). 전체 줄 커버리지 96.47%, 경로 기준 스물 모두 통과 |

시험 수(U14): server — contracts 3, records-lookup 4, stage-progress 8, split-keys 5, progress-route 7, progress-scale 2, lint-boundaries 3; web(.ts, node) — title 8, list-model 7, i18n 2, favicon 2; web(.tsx) — app-shell 6, settings-menu 6, relative-time 7, relative-time-tick 2, parts 8, intent-list 8, detail-header 3, kind-badge 5, share-bars-color 3. 끝-끝 7. 보안 에이전트 때문의 준비·정리 훅 시간 초과는 이번 실행에서 없었다.

## 규모·화면 측정값 (로컬, `CI` 아님)

| 항목 | 측정 | 한도 |
|---|---|---|
| `/intents/progress` 첫 요청(조회표 만들기 포함, 인텐트 2,000·단계 줄 60,000) | 2.3~2.5ms | 200ms |
| 이후 key 50개 요청 중앙값(예열 1 + 5) | 0.4~0.5ms | 50ms |
| 틱 한 번 다시 그리기(피드 200 + 목록 50) | 24.1~30.7ms | 50ms |
| [⚙ 설정] 키보드로 열기(페이지 안 keydown → 항목 등장) | 3.3ms | 100ms |
| 필터 칸 펼침(click → aria-expanded) | 2.5~2.6ms | 100ms |
| 목록 열기 → 진행률 칸 | 104~113ms | 1,000ms |

## 진입 묶음 (NFR10.51)

| 항목 | 바이트(gzip) |
|---|---|
| U14 전(Step 1, U13 뒤 `main`) | 703,016 |
| U14 뒤 | 707,776 |
| U14 증가분 | **+4,760**(상한 5,000 안, 대체 방안 불필요) |
| `ENTRY_GZIP_LIMIT`(709,610)까지 남은 여유 | 1,834(다음 인텐트 몫) |

`button-dropdown`·`expandable-section`은 이미 진입에 있었다(app-layout이 씀). 파비콘은 별도 파일이다.

## 기존 시험 기대값 변경과 이유 (team.md — 값만, 단언 수 그대로)

| 시험 | 바뀐 것과 이유 | 단언 수 |
|---|---|---|
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 전체 기준 17 → 20(U14 경로 기준 셋, NFR9.52), 제목 "seventeen" → "twenty". U14 범위 시험 1개 더함 | 3 → 3, + 6 |
| `tests/u10-visual-kit/web/avatar-skeleton.test.tsx` | Avatar가 `role=img`의 글자 원이 아니라 장식 원(data-initial) + 이름 글자가 되어 이름 글자로 찾고 이니셜은 `data-initial`로 봄. 미확인은 이름이 있어도 "?"(BR104.1, 'P' → '?'). Skeleton은 Spinner 대신 자리 막대 셋(BR103.2) | 같음 |
| `tests/u10-visual-kit/web/decision-kind-badge.test.tsx` | 배지 글자 사이 공백: '●A승인' → '● A 승인' 등 | 같음 |
| `tests/u1-walking-skeleton/web/intent-list.test.tsx` | 시작 시각의 기대 형식을 고정 ko-KR 숫자 형식에서 C25 형식(dateStyle medium·timeStyle short, 앱 언어)으로(BR101.2) | 같음 |
| `tests/u2-ingestion/web/first-run-i18n.test.tsx` | 다시 읽기·언어·테마 앞에 [⚙ 설정] 여는 단계, `aria-pressed` → 메뉴 항목 `menuitemcheckbox`의 `aria-checked`(BR99.1) | 같음 |
| `tests/u2-ingestion/web/top-bar.test.tsx` | 다시 읽기 앞에 메뉴 여는 단계(BR99.1) | 같음 |
| `tests/u4-decisions-time/web/detail.test.tsx` | 피드 줄 찾기 `'D 5'` → `'D 지적 처리 5건'`(배지 + 개수, BR102.1) | 같음 |
| `tests/u11-intent-detail/web/graph-a11y.test.tsx` | `localDateTime(at)` → `localDateTime(at, 'ko')`(앱 언어 인자, BR101.2) | 같음 |
| 끝-끝 `skeleton`·`ingestion`·`hierarchy`·`decisions`·`cost`·`governance`·`demo`·`reports` spec | 테마·언어·다시 읽기 버튼 누르기 → `chooseSetting(page, id)`(메뉴를 연 뒤 같은 testid 항목). `ingestion.spec.ts` 키보드 시험은 Tab 대상이 [⚙ 설정], 화살표로 항목(BR99.1) | 같음 |

지난 끝-끝의 이름 링크 시험(`hierarchy.spec.ts`)은 인텐트 상세 머리·빵부스러기가 같아 바꾸지 않고 통과했다. 계획이 예상한 U3 `details.test.tsx`·`intent-filters.test.tsx`, U13 차트 시험, U7 역할 시험은 기대값을 바꾸지 않고 통과했다(접힌 필터의 내용도 DOM에 있고, 사이드바 링크 수는 처음 수와 비교). 시연 장면 선택자(`dashboard-card-orgs`, `u5-share-model`, `u4-graph-point`·`data-letter`, `u4-timeline`, `u4-outputs`, `project-space-table`, `u6-*`)와 `top-bar-data-mode`·`u7-demo-start` 글자는 그대로이며 시연 끝-끝이 통과했다.

## 추적

`traceability.json`: 업스트림 53개(AC 14, NFR 상세 25, BR 14) 모두 OK, reverse 없음. `source-manifest.json`: 쓴 경로 목록.

## 리뷰 반영 (코드 리뷰 READY, Minor 6)

1. **상대 시간 툴팁**: 열린 채 스크롤하거나 창 크기가 바뀌면 닫는다(fixed 상자가 칸에서 떨어지지 않게). 오른쪽 끝 칸에서는 툴팁을 창 안으로 옮긴다(`clampTooltipLeft`, 오른쪽 여백 8px). 시험 `relative-time.test.tsx`에 둘을 더함(7 → 9개).
2. **CSS 주석**: "document.body의 툴팁" → "칸 옆, position: fixed(포털 없음)".
3. **설계 문서 정정 메모**: rules.md BR99.1(expandToViewport 뺌)·BR102.1(D 개수는 배지 뒤 "지적 처리 3건"), nfr-design performance-design.md 3절(포털 없음)에 실제 구현과 이유를 적었다.
4. **U1 → U3 가져오기**: 지금은 그대로 둔다. 다음 정리 후보 — 진행률 훅·칸(`useIntentProgress`·`ProgressCell`)을 앱 틀이나 공용 위치로 옮겨 U1 → U3 방향을 없앤다.
5. **추적 목록 시각 사유**: 위 "주요 결정" 절의 사유를 "해당 없음(시각을 보이지 않음)"으로 고쳤다.
6. **미확인 아바타 'P' → '?', Skeleton Spinner → 막대 셋**: BR104.1·BR103.2에 따른 의도된 뜻 변경이다(단언 수 같음).

## 작업 중 지킨 것과 어긴 것

- 셸로 파일을 쓰지 않는다는 규칙을 한 번 어겼다: Step 20 첫 `verify` 실행에서 stderr를 프로젝트 루트 `verify-stderr-discard.tmp`로 보냈다. 바로 그 실행을 멈추고 파일을 지운 뒤 리다이렉트 없이 다시 돌렸다(위 250초가 그 실행).
- 4780 포트에서 이미 돌고 있던 앱 인스턴스(실제 모드)는 건드리지 않았다.
