# 논리 구성 요소 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/nfr-design/{performance-design.md, security-design.md}`, `construction/u11-intent-detail/nfr-requirements/`(NFR9.11, NFR9.12, NFR10.12), `construction/u11-intent-detail/functional-design/frontend-components.md`(부품 계층, 바뀌는 파일·시험), `vitest.config.ts`(U10이 만든 PATH_TARGETS 소유자 목록).

## 1. 조각과 장치

| 조각 | 위치 | 실패가 미치는 범위 | 장치 |
|---|---|---|---|
| 주소 해석 | `src/web/u4-decisions-time/detail-query.ts`(parseDetailQuery), `paths.ts`, `app-shell/router.ts`(replaceLocation) | 상세 화면 진입 | 순수 시험, 끝-끝(결정 찾기 → 피드 행) |
| 탭 틀 | `IntentDetailPage.tsx`, `DetailTabs.tsx`, `SummaryTab.tsx`(SummaryNumbers) | 상세 화면 | 화면 시험, 끝-끝 탭별 1초·axe |
| 간트 | `timeline/gantt-rows.ts`(순수), `timeline/GanttTimeline.tsx` | 타임라인 탭 | 순수·성능 시험(경로 기준 95%), 화면·키보드 시험 |
| 그래프 | `graph/layout.ts`(범위 입력·연결선 색인), `graph/cluster.ts`·`graph/viewport.ts`(순수), `DecisionGraph.tsx`, `GraphToolbar.tsx`, `GraphMinimap.tsx` | 의사결정 탭 | 순수·성능 시험(95%), 화면·끝-끝 성능·키보드 시험 |
| 피드 | `feed/DecisionFeed.tsx` | 의사결정 탭 | 화면 시험(기본 사람 결정만, 목표 행 예외) |
| 사람 결정 판정 | `src/shared/time-rules/index.ts`(isHumanDecision 내보내기) | 피드·요약 숫자 | 서버 함수와 같은 결과 시험 |
| 비용 자리 | `src/web/u5-cost/IntentCostSlot.tsx`, `u5-cost/register.ts`, `u3 slots.tsx` | 요약 탭 비용 한 칸 | U5 화면 시험(자리 수 다섯) |
| 시연 경로 | `src/web/u7-demo/scenes.ts` | 시연 장면 3·4·6 | 끝-끝 장면 1~8, 대표 인텐트 첫 A 시험 |
| 시험 설정 | `vitest.config.ts` | 커버리지 판정 | 설정 시험(U10 파일에 줄 더함) — **U11 코드 생성 첫 단계** |

## 2. 시험 설정 (NFR9.11, NFR9.12)

- `vitest.config.ts`: server 프로젝트 include에 `tests/u11-intent-detail/server/**/*.test.ts`, web 프로젝트에 `tests/u11-intent-detail/web/**/*.test.tsx`.
- `PATH_TARGETS`에 세 줄: `src/web/u4-decisions-time/graph/cluster.ts`, `src/web/u4-decisions-time/graph/viewport.ts`, `src/web/u4-decisions-time/timeline/gantt-rows.ts` — 각각 95%, 소유자 [u11-intent-detail]만(U4 범위 실행은 이 새 파일을 채우지 않으므로 걸지 않음).
- U11 범위 실행에는 소유자 목록에 u11이 든 `src/shared/time-rules/**` 95%도 걸린다. U11 시험은 그 폴더를 다 채우지 않으므로, U11 몫의 경로 기준 확인은 전체 `npm run verify`(전체 시험) 한 번으로 정한다. 범위 실행은 세 새 파일의 줄 커버리지를 코드 요약에 적는 데만 쓴다.
- 바뀌는 기존 단언: `tests/u10-visual-kit/server/vitest-config.test.ts`의 "전체 실행에 기준 다섯"(`toHaveLength(5)`) → 여덟(이유: U11 경로 기준 셋 더함). 확인 수 그대로.
- `tests/u10-visual-kit/server/vitest-config.test.ts`에 줄 더함: u11 범위에서 세 기준이 걸림, include에 u11 글롭이 있음.
- 끝-끝 새 spec은 `tests/e2e/u11-intent-detail/`(Playwright 설정은 `tests/e2e/**` 전체를 이미 읽음 — 코드 생성 때 확인).

## 3. 공유 자원

| 자원 | 같이 쓰는 단위 | 규칙 |
|---|---|---|
| `router.ts`(replaceLocation 더함) | 모든 화면 | 더하는 변경, 지난 navigate 그대로 |
| `isHumanDecision` 내보내기 | U12(히어로 추적률)·U13 | 결과 그대로(서버와 같은 정의) |
| `slots.tsx`(intent.detail.cost) | U5 | C26 기록 |
| `vitest.config.ts` | 모든 단위 | 나중 단위가 먼저 들어간 main 위에서 다시 검사 |
| 새 실행 의존 | — | 0개(NFR10.12) |

## 4. 새 파일 목록 (코드 계획에서 확정)

새로: `src/web/u4-decisions-time/{detail-query.ts, DetailTabs.tsx, SummaryTab.tsx, timeline/gantt-rows.ts, timeline/GanttTimeline.tsx, graph/cluster.ts, graph/viewport.ts, graph/GraphToolbar.tsx, graph/GraphMinimap.tsx}`, `src/web/u5-cost/IntentCostSlot.tsx`, `tests/u11-intent-detail/**`, `tests/e2e/u11-intent-detail/**`. `register.ts`는 `intent.detail.timeline` 자리를 `GanttTimeline`로 바꿔 채우고 나머지 자리는 그대로(탭 안에서 `NumberSlot`으로 그림). 바뀌는 기존 파일은 frontend-components.md 6절과 이 문서 1절.
