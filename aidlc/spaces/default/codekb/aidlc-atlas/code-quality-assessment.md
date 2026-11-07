# 코드 품질 평가 — AIDLC Atlas

> 기준: 커밋 `b4c9bec7905b79d70bd2d6aab6a88e6a4e7414b8`, 2026-11-07. 시험·빌드는 실행하지 않았다. 아래 수치는 파일을 읽어 센 것이고, 커버리지 실측값은 담지 않는다(마지막 실측은 직전 인텐트의 Build and Test 기록이 가진다).

## 요약 평가

| 항목 | 평가 | 근거 |
|---|---|---|
| 이름 짓기 | good | 영어 식별자, 단위 접두(`u4-*`, `u4.` 문구 키), 역할이 드러나는 파일 이름(`gantt-rows.ts`, `representative.ts`) |
| 함수 크기 | fair | 순수 계산은 작게 나뉘어 있으나 450줄 넘는 파일 7개(아래) |
| 오류 처리 | good | 출처 하나의 실패는 결과 값(`failed` + 이유), 파일 하나의 문제는 `ReadIssue`, HTTP는 C1 모양, 500은 이름·코드만 로그, 저장은 원자 쓰기 + 실패 시 임시 파일 삭제 |
| 시험 유무 | good | 단위마다 `tests/u<n>-*/`, 시험 파일 257개, e2e 14개, 경로별 95% 목표 22개 |
| 중복 | fair | 숫자 카드 그리기(MetricCard vs 직접 Box), 단위마다 `use-load`/`use-request` 비슷한 훅(U3 `use-request.ts`, U4·U6 `slots/use-load.ts`, U9 `api.ts` `useLoad`, U5·U8 차트 요청 훅) |
| 죽은 코드 | good | `TODO`/`FIXME`/`HACK` 0건, 주석 처리된 코드 덩어리 안 보임. `selectedPlugins`는 읽지만 쓰이지 않는 필드(의도적, 주석에 밝힘) |

## 시험

- **구성**: Vitest 4개 프로젝트(`server`: node, 화면 쪽 순수 `.ts` 시험도 여기서 / `git`: forks + 가짜 HTTPS 서버 + 시험 CA / `memory`: forks + `--expose-gc`, 120초 / `web`: jsdom + Testing Library, `tests/u1-walking-skeleton/web/setup.ts`). Playwright는 chromium 하나, 작업자 1, 재시도 0, 실패 시 trace 보관, 실제 빌드 + 서버(`ATLAS_DEMO_SELF=off`, 임시 앱 데이터 폴더, 포트 4781), `locale: ko-KR`, 1280×720.
- **커버리지 설정**: v8, `src/**/*.{ts,tsx}`, 전체 줄 80%, 경로별 95% 22개(`PATH_TARGETS`: time-rules, u5 ledger, u6 rules, u8 calc, u8 export 형식 4개, U11 cluster·viewport·gantt-rows, U12 value-metrics·hero-format·onboarding, U9 trace.ts·chain·tree-model, U13 donut-slices·trend-format·heat-model, U14 progress·title·list-model). 단위 범위 실행은 그 단위가 소유한 목표만 본다. `export/render.ts`는 제외(그리기는 e2e).
- **e2e 명세**: `skeleton`, `ingestion`, `hierarchy`, `decisions`, `cost`, `governance`, `demo`, `reports`, `trace`, `detail-tabs`, `graph-zoom`, `dashboard-hero`, `charts`, `polish`. axe 위반은 등급과 관계없이 0건이어야 하고 밝은·어두운 테마 둘 다 본다(team.md).
- **샘플 데이터**: 실제 AI-DLC 형식의 지어낸 기록(`demo/workspaces/`)과 `real-shape/` fixture. 감사 기록은 `scripts/make-demo-audit.mjs`가 고정 시드로 만들고 `verify`가 같은지 확인한다.
- **이번 인텐트 관련 빈칸**: 샘플에 `harness.json`·`plugin-compose-*.json`·`stage-graph.json`·플러그인 폴더가 없어, 새 채택 근거와 플러그인 단계는 시험 입력부터 만들어야 한다.

## 린트·형식

- ESLint flat config(`eslint.config.js`): typescript-eslint, react, react-hooks, prettier 호환. **구조 규칙이 린트로 강제된다**(경계 33개 메시지): record-reader 진입 하나, fs는 `safe-fs.ts`만, 쓰기 fs는 두 폴더만, 프로세스·스레드 금지, 런타임 RegExp 금지(U3·U4·U5·U6·U7·U8·U9), 순수 폴더의 시계·fs 금지, 단위 순서, 마크다운·내보내기 라이브러리 위치, VisualKit 경계, U4 화면의 U5·U6·U9 금지, U9 화면 격리, U14 순수 파일의 React 금지.
- Prettier(`singleQuote`, `trailingComma: all`, `printWidth: 100`, `semi`). `demo/`와 `real-shape/` fixture는 AI-DLC 원래 형식을 지키려고 형식 검사에서 뺀다(`.prettierignore`).
- 억제: `eslint-disable` 3건(`http/app.ts:50` `no-explicit-any` — 라우트 옵션 통과, `DecisionGraph.tsx:193`, `u9-traceability/api.ts:67` — `exhaustive-deps`).

## CI/CD

- `.github/workflows/ci.yml`: `main` 푸시·수동 실행, Node 22·24 매트릭스, `npm ci` → Playwright 브라우저 캐시 → `npm run verify`, 실패 시 `playwright-report/`·`test-results/` 7일 보관. 별도 작업 `npm audit --audit-level=high`(Node 24). 30분 제한, `contents: read`, 같은 ref 동시 실행 취소.
- 병합 전 검사는 로컬 `npm run verify`가 맡고 CI는 푸시 뒤 다시 확인한다(team.md, fix-forward). 배포 단계는 없다(로컬 실행만).

## 문서

- `README.md`(한국어, 약 43KB): 준비, 실행, 앱 데이터 폴더, 화면, 시연 전 점검, 플러그인·버전·비용·상세·내보내기·산출물 안전·조직 지정·매핑표·출처·토큰·인증서·다시 읽기·환경 변수·검사 명령·폴더·알려진 한계·되돌리기.
- 소스마다 영어 머리 주석이 있고 BR·NFR·ADR·계약 번호로 설계 문서를 가리킨다. 계약의 확장 이력(어느 단위가 무엇을 더했는지)이 주석에 남아 있다.

## 기술 부채·위험 신호

| 신호 | 위치 | 영향 |
|---|---|---|
| 450줄 넘는 파일 | `server/u6-governance/index.ts` 653, `server/u9-traceability/index.ts` 602, `web/u4-decisions-time/graph/DecisionGraph.tsx` 568, `web/u4-decisions-time/graph/layout.ts` 566, `web/u3-hierarchy-people/PeoplePage.tsx` 559, `server/u8-reports-analytics/value-metrics/index.ts` 538, `server/record-reader/trace.ts` 537 | U6 index는 이번 인텐트가 고칠 곳이라 나눌지 검토할 만함 |
| 분할 패널 하나·등록 하나 | `web/app-shell/ShellLayout.tsx` `useSplitPanelProps`, `shell-context.tsx` `SplitPanelState` | 마스터-디테일과 시연 가이드가 같은 패널을 다툼 |
| 탐색 트리 요청 수 = 1 + 조직 수 + 프로젝트 수 | `web/u1-walking-skeleton/use-explorer-data.ts` `loadTree` | 프로젝트가 많으면 첫 표시가 느려짐 |
| 화면 단위 사이 양방향 가져오기 | U1 `IntentDetailHeader.tsx` → U3 `ProgressCell.tsx`, U3 → U1 `scope.ts` | 탐색 화면을 바꿀 때 U1·U3를 함께 봐야 함 |
| 숫자 카드 두 갈래 | `MetricCard` 미사용 5곳(component-inventory.md visual-kit) | "KPI 카드 규격 하나" 요구와 직접 닿음 |
| 비슷한 요청 훅 여러 벌 | U3 `use-request.ts`, U4·U6 `slots/use-load.ts`, U9 `api.ts` `useLoad`, U5 `charts/use-chart-request.ts`, U8 `chart-request.ts`·`use-report-request.ts` | 동작(dataVersion, 오류 보고)이 미묘하게 다를 수 있음 |
| 플러그인 판정 범위 | `server/u6-governance/rules/status.ts`(Claude Code만), `selectedPlugins` 미사용, "출처마다 다름"이 나타나지 않음(스냅샷이 primary만 남김) | 채택 현황 넓히기의 출발점 |
| Construction 판별 고정 목록 | `server/u4-decisions-time/timeline/runs.ts` `CONSTRUCTION_STAGES` | 상태 파일에 페이즈가 없는 플러그인 단계는 페이즈를 모름 |
| 시연 장면이 다른 화면 test id에 기댐 | `web/u7-demo/scenes.ts` | 화면 재배치 때 장면·e2e가 함께 깨질 수 있음 |
| 추적되지 않는 `.DS_Store` | 저장소 루트 | `.gitignore`에 없음(사소함) |
| 하드코딩 값 | `u7-demo/highlight.ts` `HIGHLIGHT_OUTLINE = '3px solid #ec7211'`(의미 색 밖의 색 하나), 한도 상수들(주석으로 근거 밝힘) | 대부분 의도된 상수 |
| 비밀 값 | 없음. 토큰은 환경 변수 이름만 저장하고 값은 저장 거부 | — |
