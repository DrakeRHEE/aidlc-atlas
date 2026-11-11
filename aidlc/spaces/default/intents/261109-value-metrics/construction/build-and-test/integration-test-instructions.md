# 통합 시험 안내 — 가치 파생 지표 + 화면 다듬기 인텐트 (Standard)

> 입력: `inception/contract-design/contract-summary.md`(C19 확장·C40~C47), U22~U28 `code-generation/{unit-test-instructions,code-summary}.md`, team.md Testing Posture.

## 도구와 설정

- 단위·통합: Vitest. 순수·서버는 `server` 프로젝트(Node), 부품은 `web` 프로젝트(jsdom + Testing Library), 시간 실측은 `perf` 프로젝트(한 파일씩), 힙은 `memory` 프로젝트(`--expose-gc`).
- 끝-끝: Playwright(Chromium)와 실제 빌드 서버(`npm run serve`), `@axe-core/playwright`. 공용 헬퍼는 `tests/e2e/helpers/`(`watchProblems`·`ensureNavigationOpen`·`axe`·`csp`·`settings`)다. 콘솔 감시 명세는 `channel: 'chromium'`.
- 시험 데이터는 지어낸 값만 쓴다. 샘플(데모) 기록, 저장소 밖 임시 작업 공간, `page.route` 응답 치환이다. 실제 사내 데이터는 쓰지 않는다(project.md Forbidden).

## 단위 사이 경계와 그것을 확인하는 시험

| 경계(계약) | 만드는 쪽 → 쓰는 쪽 | 확인하는 시험 | 어디서 |
|---|---|---|---|
| C40 `/value/insights` 응답(지렛대·규모·리드 조각·보증·절감) | U23 server-u10 → U24 web-u10 | U23 `tests/u23-value-server/server/*`(계산·캐시 키·닫힌 스키마), U24 `tests/u24-value-dashboard/web/*`(insights-view·카드·폼), e2e `tests/e2e/u24-value-dashboard/value-dashboard.spec.ts`(네 절감 상태·기준선 저장 왕복·빈 띠·axe) | Node·jsdom·Chromium |
| C41 `/value/baseline` GET·PUT | U23 → U24 설정 폼 | U23 baseline-store 시험(임시 데이터 폴더), U24 baseline-form 시험, e2e 저장 왕복(임시 작업 공간) | Node·jsdom·Chromium |
| C44 히어로와 U23의 같은 창·같은 계산 | U23 `coreMetrics()` ↔ U12 히어로 | U23 히어로-U23 일치 시험 3개(code-summary 기록) | Node |
| C19 확장 히어로 `delta` | server-u8 히어로(U25) → web-u8 히어로 칩(U25) | U25 server 시험(비교 창 56일·DST·pp), web hero-chips·hero-slot, e2e `tests/e2e/u25-report-chips/report-chips.spec.ts`(칩 상태·옛 응답) | Node·jsdom·Chromium |
| C47 `PeriodDelta.goodDirection?` | server-u8 보고 추이 → 보고 카드(U25) | U25 good-direction·trend-view 시험, e2e 결정표 행(응답 치환), 옛 응답 중립 폴백 | Node·jsdom·Chromium |
| C43 visual-kit 부품(DeltaChip·EmptyStateKit·값 형식) | U22 → U24·U25·U28 | U22 부품 시험, 가져오기 경로 규칙 시험(U25 static-check, U28 check-bundle-empty·check-bundle-theme-values) | Node·jsdom |
| C42 슬롯(대시보드 리드·오른쪽 열·요약 줄·규모 행) | app-shell 등록 → U24 부품 | U24 dashboard-layout 시험, e2e 재배치·1440 가운데 | jsdom·Chromium |
| C46 `traceState` "도입 전" 값 | U26 판정 → 네 경로(요약·캐시·상세·목록) | `tests/u26-trace-before/server/four-path-consistency.test.ts`, `tests/u20-trace-chain/server/trace-state.test.ts`, e2e `tests/e2e/u26-trace-before/before-tracing.spec.ts` | Node·Chromium |
| C25 공용 색(의미 색·모델 9색·에이전트 8색) | visual-kit `colors.ts`·`theme-values.ts` → 비용 막대·도넛·간트·배지 | U10 semantic-colors(테마 값·CSS 일치·대비·겹침), U28 agent-colors·meaning-colors, U13 donut-slices, U14 share-bars-color, e2e `tests/e2e/u28-visual-polish/visual-polish.spec.ts`(비용 도넛·막대) | Node·jsdom·Chromium |
| 진입 묶음 경계(지연 조각 `value-insights`·`delta-chip`·`empty-states`) | vite 그룹 → `check-bundle.mjs` | `npm run check:bundle`(정적으로 닿지 않음·경로 한도·진입 금지 문구), U13·U24·U25·U28 묶음 검사 시험 | Node(빌드 산출물) |
| C45 스냅샷 시험 지표 | (U29 미룸) | 없음 — 미룬 항목 | — |

## 끝-끝 흐름(샘플 모드, 실제 빌드)

1. 대시보드: 리드 문장 → 히어로 칩(비교 기간 문장) → 오른쪽 열 보증·절감 카드 → 조직 표(옮김만). 1440 가운데 정렬, 빈 띠 없음(U24·U25).
2. 설정: 기준선 입력 → 저장 → 대시보드 절감 카드 갱신(U24, 임시 작업 공간).
3. 보고: 여섯 변화 카드의 현재 값·칩·좋은 방향 색(U25).
4. 추적 목록: "도입 전" 행과 접힌 행의 게이지(U26).
5. 결정 피드: 답변 묶음 펼치기(마우스·키보드), 그래프 라벨 그룹(U27).
6. 비용·사람·조직 탐색·여덟 표: 에이전트 8색과 빈 상태 부품, 묶음 적재 차단 시 대체 줄(U28).
7. 각 화면에서 axe 등급 무관 0건(라이트·다크), 콘솔 오류·4xx/5xx 0건(`watchProblems`).

## 돌리기

```bash
npm run build
npm run test:e2e
npx vitest run --project server tests/u26-trace-before tests/u20-trace-chain/server/trace-state.test.ts
npx vitest run --project perf tests/u23-value-server
npx vitest run --project perf tests/u25-report-chips/server/perf
node scripts/check-bundle.mjs
```

묶음 숫자는 Node 버전마다 다르게 재진다. 한도 판정은 CI(Node 22·24) 숫자로 한다(`build-instructions.md`).

## Assumptions & Open Questions

- 없음.
