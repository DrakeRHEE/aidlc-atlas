# 코드 품질 평가 — AIDLC Atlas

> 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`, 2026-11-09 차분 갱신(U15~U21). 시험·빌드는 실행하지 않았다. 파일 수·린트 수치는 파일을 읽어 센 것이고, 커버리지·시험 수 실측은 직전 인텐트(261107-screen-plugins)의 Build and Test 기록(커밋 `4311326`) 값이다: **Vitest 306파일 1,787개, 끝-끝 133개, 줄 커버리지 96.74%(기준 80%), 경로별 95% 기준 32곳, `npm audit`(high 이상) 0, 진입 묶음 703,390B / 한도 709,610B** — 실패·건너뜀 0.

## 요약 평가

| 항목 | 평가 | 근거 |
|---|---|---|
| 이름 짓기 | good | 영어 식별자, 단위 접두(`u4-*`, `u4.` 문구 키), 역할이 드러나는 파일 이름(`gantt-rows.ts`, `representative.ts`) |
| 함수 크기 | fair | 순수 계산은 작게 나뉘어 있으나 450줄 넘는 파일 13개(아래; U15~U21로 6개 추가) |
| 오류 처리 | good | 출처 하나의 실패는 결과 값(`failed` + 이유), 파일 하나의 문제는 `ReadIssue`, HTTP는 C1 모양, 500은 이름·코드만 로그, 저장은 원자 쓰기 + 실패 시 임시 파일 삭제 |
| 시험 유무 | good | 단위마다 `tests/u<n>-*/`, 시험 파일 306개(1,787 시험), e2e 명세 21개(133 시험), 경로별 95% 목표 32개 |
| 중복 | fair | 숫자 카드는 U18로 `MetricCard` 한 규격으로 일원화됨. 남은 중복은 단위마다 `use-load`/`use-request` 비슷한 훅(U3 `use-request.ts`, U4·U6 `slots/use-load.ts`, U9 `api.ts` `useLoad`, U1 `panel-request.ts`, U5·U8 차트 요청 훅) |
| 죽은 코드 | good | `TODO`/`FIXME`/`HACK` 0건, 주석 처리된 코드 덩어리 안 보임. `selectedPlugins`는 읽지만 쓰이지 않는 필드(의도적, 주석에 밝힘) |

## 시험

- **구성**: Vitest 4개 프로젝트(`server`: node, 화면 쪽 순수 `.ts` 시험도 여기서 / `git`: forks + 가짜 HTTPS 서버 + 시험 CA / `memory`: forks + `--expose-gc`, 120초 / `web`: jsdom + Testing Library, `tests/u1-walking-skeleton/web/setup.ts`). Playwright는 chromium 하나, 작업자 1, 재시도 0, 실패 시 trace 보관, 실제 빌드 + 서버(`ATLAS_DEMO_SELF=off`, 임시 앱 데이터 폴더, 포트 4781), `locale: ko-KR`, 1280×720.
- **커버리지 설정**: v8, `src/**/*.{ts,tsx}`, 전체 줄 80%, 경로별 95% 32개(`PATH_TARGETS`: time-rules, u5 ledger, u6 rules, u8 calc, u8 export 형식 4개, U11 cluster·viewport·gantt-rows, U12 value-metrics·hero-format·onboarding, U9 trace.ts·chain·tree-model, U13 donut-slices·trend-format·heat-model, U14 progress·title·list-model, **U15 record-reader plugins·harness-plugins, U16 adoption/judge.ts, U17 plugin-attribution·gantt-groups, U18 MetricCard.tsx, U19 explorer-panel-state·split-panel-owner, U20 trace-state.ts, U21 plugin-spread.ts** — 새 10곳 전부 소유 단위 시험만으로 95~100%). 단위 범위 실행은 그 단위가 소유한 목표만 본다. `export/render.ts`는 제외(그리기는 e2e).
- **e2e 명세**(21개): `skeleton`, `ingestion`, `hierarchy`, `decisions`, `cost`, `governance`, `demo`, `reports`, `trace`, `detail-tabs`, `graph-zoom`, `dashboard-hero`, `charts`, `polish`에 U15~U21의 `plugin-records`, `plugin-adoption`, `gantt-plugin-stages`, `metric-cards-dashboard`, `explorer-master-detail`, `trace-chain`, `polish-spread`가 더해짐. axe 위반은 등급과 관계없이 0건이어야 하고 밝은·어두운 테마 둘 다 본다(team.md). U21부터 콘솔 오류·페이지 오류·4xx/5xx도 0 단언(`tests/e2e/helpers/problems.ts`), 기본 1280px 뷰포트가 접힌 사이드바로 시작해 사이드바 링크 사용 전 `ensureNavigationOpen`(helpers/navigation.ts).
- **샘플 데이터**: 실제 AI-DLC 형식의 지어낸 기록(`demo/workspaces/`, U15 `studio` — 일곱 채택 상태, `demo/plugins/` 샘플 플러그인 폴더)과 `real-shape/` fixture. 감사 기록은 `scripts/make-demo-audit.mjs`가 고정 시드로 만들고 `verify`가 같은지 확인한다.
- **시간 제한 시험**: CI에서 흔들리면 제한 값을 올리지 않고 측정을 안정화한다(예열·중앙값·시험 분리; U15 메모리 측정 안정화 커밋, U19 PANEL_MS 첫 로드/데움 분리가 선례). CI 여유 배수는 2배. 한 번의 예외: U15 플러그인 메모리 상한 40MB는 요청자 승인으로 NFR을 고친 것(플랫폼별 보존량 차이).

## 린트·형식

- ESLint flat config(`eslint.config.js`): typescript-eslint, react, react-hooks, prettier 호환. **구조 규칙이 린트로 강제된다**(경계 34개 메시지; U18이 VisualKit 밖 `awsui-value-large` 리터럴 금지를 추가 — 실제 설정을 읽는 자기 시험 포함): record-reader 진입 하나, fs는 `safe-fs.ts`만, 쓰기 fs는 두 폴더만, 프로세스·스레드 금지, 런타임 RegExp 금지(U3·U4·U5·U6·U7·U8·U9), 순수 폴더(`adoption/` 포함)의 시계·fs 금지, 단위 순서, 마크다운·내보내기 라이브러리 위치, VisualKit 경계, U4 화면의 U5·U6·U9 금지, U9 화면 격리, U14 순수 파일의 React 금지.
- Prettier(`singleQuote`, `trailingComma: all`, `printWidth: 100`, `semi`). `demo/`와 `real-shape/` fixture는 AI-DLC 원래 형식을 지키려고 형식 검사에서 뺀다(`.prettierignore`).
- 억제: `eslint-disable` 6건(`http/app.ts:50` `no-explicit-any` — 라우트 옵션 통과; `exhaustive-deps` 5건: `DecisionGraph.tsx:193`, `u9-traceability/api.ts:67`·`TraceListPage.tsx:170`(U20), `u1-walking-skeleton/ExplorerPage.tsx:122`(U19), `app-shell/ShellLayout.tsx:125`(U19/U21)).

## CI/CD

- `.github/workflows/ci.yml`: `main` 푸시·수동 실행, Node 22·24 매트릭스, `npm ci` → Playwright 브라우저 캐시 → `npm run verify`, 실패 시 `playwright-report/`·`test-results/` 7일 보관. 별도 작업 `npm audit --audit-level=high`(Node 24). 30분 제한, `contents: read`, 같은 ref 동시 실행 취소.
- 병합 전 검사는 로컬 `npm run verify`가 맡고 CI는 푸시 뒤 다시 확인한다(team.md, fix-forward). 배포 단계는 없다(로컬 실행만).

## 문서

- `README.md`(한국어, 약 43KB): 준비, 실행, 앱 데이터 폴더, 화면, 시연 전 점검, 플러그인·버전·비용·상세·내보내기·산출물 안전·조직 지정·매핑표·출처·토큰·인증서·다시 읽기·환경 변수·검사 명령·폴더·알려진 한계·되돌리기.
- 소스마다 영어 머리 주석이 있고 BR·NFR·ADR·계약 번호로 설계 문서를 가리킨다. 계약의 확장 이력(어느 단위가 무엇을 더했는지)이 주석에 남아 있다.

## 기술 부채·위험 신호

| 신호 | 위치 | 영향 |
|---|---|---|
| 450줄 넘는 파일 13개 | `server/u6-governance/index.ts` **1,242**(U16 지연 판정 합류), `server/u9-traceability/index.ts` 647, `server/record-reader/plugins.ts` 611(U15 신규), `shared/contracts/governance.ts` 604, `web/u4-decisions-time/graph/DecisionGraph.tsx` 568, `graph/layout.ts` 566, `web/u3-hierarchy-people/PeoplePage.tsx` 559, `server/u8-reports-analytics/value-metrics/index.ts` 538, `server/record-reader/trace.ts` 537, `web/u4-decisions-time/timeline/GanttTimeline.tsx` 522(U17), `server/u5-cost/ledger/summary.ts` 494, `server/u3-hierarchy-people/directory/build.ts` 492, `web/u6-governance/messages.ts` 453 | U6 index가 가장 큼 — 다음 U6 변경 때 나눌 후보 |
| 탐색 트리 요청 수 = 1 + 조직 수 + 프로젝트 수 | `web/u1-walking-skeleton/use-explorer-data.ts` `loadTree` | 프로젝트가 많으면 첫 표시가 느려짐(U19 뒤에도 그대로) |
| 화면 단위 사이 양방향 가져오기 | U1 `IntentDetailHeader.tsx` → U3 `ProgressCell.tsx`, U3 → U1 `scope.ts` | 탐색 화면을 바꿀 때 U1·U3를 함께 봐야 함 |
| 비슷한 요청 훅 여러 벌 | U3 `use-request.ts`, U4·U6 `slots/use-load.ts`, U9 `api.ts` `useLoad`, U1 `panel-request.ts`(U19, 의도적 변형 — 오류를 패널 안에만), U5 `charts/use-chart-request.ts`, U8 `chart-request.ts`·`use-report-request.ts` | 동작(dataVersion, 오류 보고)이 미묘하게 다를 수 있음 |
| 사내 도구 판정의 `selectedPlugins` 미사용 | `server/u6-governance/rules/status.ts` | AI-DLC 판정(U16 `adoption/judge.ts`)은 `harness.json` 선택을 쓰므로 이제 사내 도구 쪽 한정 |
| Construction 판별 고정 목록 | `server/u4-decisions-time/timeline/runs.ts` `CONSTRUCTION_STAGES` | 상태 파일에 페이즈가 없는 단계의 페이즈 추정(플러그인 단계는 U17 귀속의 노드 phase가 보완) |
| 시연 장면이 다른 화면 test id에 기댐 | `web/u7-demo/scenes.ts` | 화면 재배치 때 장면·e2e가 함께 깨질 수 있음(U18·U19에서 실제로 같이 고침) |
| 추적되지 않는 `.DS_Store` | 저장소 루트 | `.gitignore`에 없음(사소함) |
| 하드코딩 값 | `u7-demo/highlight.ts` `HIGHLIGHT_OUTLINE = '3px solid #ec7211'`(의미 색 밖의 색 하나), `plugin-spread.ts` `NO_ORG_NAME = '조직 없음'`(서버 쪽 한국어 라벨 — '미분류' 선례를 따름, 주석에 근거), 한도 상수들(주석으로 근거 밝힘) | 대부분 의도된 상수 |
| 비밀 값 | 없음. 토큰은 환경 변수 이름만 저장하고 값은 저장 거부(플러그인 폴더 출처는 토큰 자체를 거부) | — |

(해소된 신호: "분할 패널 하나·등록 하나" → U19 C36, "숫자 카드 두 갈래" → U18, "플러그인 판정 범위 좁음" → U15·U16.)
