# 논리 구성 요소 — U40 u40-screens-intent-detail

> 입력: `construction/u40-screens-intent-detail/nfr-requirements/*.md`(검토 반영판), `functional-design/{functional-spec,rules,frontend-components}.md`, `nfr-design/{performance-design,security-design}.md`, 지금 코드(`vitest.config.ts` PATH_TARGETS 69, `eslint.config.js` 경계 메시지 52).

## 1. 구성 요소

| 구성 요소 | 파일 | 자리 | 바뀜 | 실패 범위 |
|---|---|---|---|---|
| 페이즈 맞춤(새, 순수) | `src/web/app-shell/visual/phase-progress.ts` | 진입 | `PHASE_IDS`(다섯), `canonicalPhase(name): PhaseId \| null`(trim·소문자), `phaseStripModel(phaseProgress)` → `{ items: { phase, status }[] (다섯, 없음 = Skipped), dropped: number }` | 순수, 예외 없음 |
| 단계 띠(새) | `src/web/u1-walking-skeleton/PhaseStrip.tsx` | 진입 | `ul`/`li`, 색 점·이름·글자 아이콘은 `aria-hidden`, 숨긴 글자 하나, 좁으면 `flex-wrap` | 빈 맵이면 "—" |
| 머리 | `src/web/u1-walking-skeleton/IntentDetailHeader.tsx` | 진입 | `KeyValuePairs columns={4}`(상태 · 플랜 · 현재 단계 · 시작), 아래에 `PhaseStrip`, Container 감싸개 `data-testid="intent-detail-header-card"` | 지금 그대로 |
| 간트 머리 | `src/web/u4-decisions-time/timeline/GanttTimeline.tsx` | 진입 | Container + Header(h2, 선택 안내, [선택 해제], `TableViewToggle controls="u4-gantt-body"`) + 몸통 감싸개 `div#u4-gantt-body` 안의 `LazyPlace`. `load`를 감싸 부른 횟수를 ref에 셈(다시 시도 포커스) | 몸통 실패는 몸통 자리만 |
| 간트 몸통(새) | `timeline/GanttBody.tsx` + `gantt-rows`·`gantt-groups`·`rows`·`StageTimeline` + `gantt.css` | 청크 `gantt` | 모델·빈 상태·차트·범례(아래, 페이즈 색 → 기타 → 승인 대기 → 진행 중)·표 보기. 표 보기일 때 차트는 `hidden`(상태 유지). 묶음 머리 색 점, `Icon caret-*-filled`. `gantt-groups`는 `canonicalPhase`를 가져다 씀 | 청크 실패 → `u4-gantt-failed` + [다시 시도] |
| 그래프 눈금(새, 순수) | `src/web/u4-decisions-time/graph/axis-ticks.ts` | 청크 `decision-graph` | `axisTicks(a, b, x, lang)` → ¼·½·¾ 눈금 `{ x, label, title }`. 꼴은 48시간 이상 날짜, 미만 시각, 미만인데 날짜가 바뀌면 날짜+시각. 겹침은 `labelWidth`(label-visibility.ts)로 판정해 겹치면 ½만 | 순수 |
| 그래프 | `graph/layout.ts`, `graph/DecisionGraph.tsx` | 청크 `decision-graph` | `layout.ticks`를 `axisTicks`로. 세로 점선 `line`을 라벨 줄의 8단위 실선(y 12→20)으로. `SegmentedControl` → `TableViewToggle` | 지금 그대로 |
| 피드 | `feed/DecisionFeed.tsx`(`RowHeader`), `feed/FeedGroupRow.tsx`, `u4.css` | 진입 | `Box fontWeight="normal"` + grid 머리(배지 → 사람 → 단계 → 시각). 묶음 단추 클래스 `u4-feed-group-toggle`(normal), 개수 `TintedBadge`, `Icon` | 지금 그대로 |
| KPI 줄 | `src/web/u4-decisions-time/SummaryTab.tsx`, `format.ts`, `messages.ts` | 진입 | `ColumnLayout text-grid columns={n} minColumnWidth={160}`, 칸: 경과 · 대기 · [비용] · 사람 결정(보조 줄 참여자, `u4-summary-participants`) · [지렛대 자리 `intent.detail.leverage`] · [추적 자리]. 모든 칸 `numberSize="metric"`, `secondaryLines={2}`. 줄 아래에 규모 줄 자리 `intent-summary.extra-line`, 그 아래 버전 자리 | 칸마다 따로 |
| MetricCard | `src/web/app-shell/visual/MetricCard.tsx`, `visual-kit.css` | 진입 | `numberSize?: 'display' \| 'metric'`과 `secondaryLines?: number`. `metric`이면 `.atlas-metric--metric`(숫자 metric 크기). 이 규칙은 `@container (max-width: 211px)` 블록 뒤에 둔다(같은 우선순위라 순서로 이김). `secondaryLines`면 보조 줄 자리를 그 줄 수로 고정하고 자른다. `metric`이면 `testids.value`는 숫자 `span`에 붙고 단위 `span`은 그 옆(형제)이다. 속성이 없으면 지금 DOM 그대로다 | 순수 표시 |
| 추적 칸 | `src/web/u9-traceability/TraceSummaryLine.tsx`, `tree-model.ts`, `messages.ts` | 진입 | `summaryText`를 `summaryCell(gauges, brokenCount, traceState)` → `{ top, rest }`(순수)로 바꿈. 칸: 라벨 `u9.summary.label`이 추적 탭 링크(`href` + `onFollow` `replaceLocation`, 지금처럼 추적 값이 있을 때만 링크), 숫자 top 비율 + 단위 "상위 FR", 보조 줄 하나 `u9.summary.rest`("하위 FR {sub} · NFR Met {nfr} · 끊김 {broken}") 또는 `u9.summary.restNotYet`. 불러오는 중은 칸 모양 스켈레톤, 없음 `u9.none`, 실패 `u9.failed` + [다시 시도] | 이 칸만 |
| 지렛대 칸(새 자리) | `src/web/u10-value-insights/LeverageLine.tsx`(청크 `value-insights`), `insights-view.ts`, `boundary.tsx`·`register.ts`(진입) | 청크 + 진입 | 새 자리 `intent.detail.leverage`(문맥 `{ intentKey }`, U10 등록). `leverageCell(leverage, t, lang)` → `{ multiplier, hours } \| null`(순수, `leverageText` 옆). 칸: 라벨, 숫자 ×n(없으면 "—"), 보조 줄 시간 글자만. 404 → "—" + "정보 없음", 실패 → "—" + 실패 + [다시 시도]. `boundary.tsx`에 `PlaceKind 'cell'`(칸 모양 스켈레톤·실패) | 이 칸만 |
| 규모 줄 | 같은 파일(청크 `value-insights`), 자리 `intent-summary.extra-line`(그대로) | 청크 + 진입 | 지금 지렛대 줄에서 지렛대 조각을 뺀 규모 글자 한 줄(보조 색, small). 규모가 없으면 줄을 그리지 않음(지금 규칙). 같은 C40 요청을 지렛대 칸과 나눠 씀 | 이 줄만 |
| 버전 줄 | `src/web/u6-governance/slots/GovernanceSlots.tsx` | 진입 | `Box variant="strong"` → `Box color="text-body-secondary"` | 지금 그대로 |
| 청크 설정 | `vite.config.ts`, `scripts/check-bundle.mjs` | 빌드 | `isGanttModule`, 청크 규칙 `gantt`, `GANTT_CHUNK`·`GANTT_LIMIT_BYTES` | 빌드 실패로 드러남 |

- 경계(NFR11.401): U1은 app-shell만 가져온다(`phase-progress.ts`, `semanticColor`, 문구). U4 `gantt-groups.ts`는 app-shell을 가져온다(지금도 허용). U4는 U9·U10·U6을 가져오지 않는다. 새 ESLint 경계 메시지는 없다(52 그대로).
- 문구: 새 키는 `u1.phase.strip.*`(숨긴 글자 꼴 하나), `u4.summary.wait`(대기 칸 라벨), `u4.summary.participantsLine`, `u4.gantt.legend.approval`(승인 대기), `u9.summary.topUnit`·`rest`·`restNotYet`, `u10.value.leverage.label`·`hours`·`none`이다. 이름 바꿈은 `u4.graph.retry` → `u4.retry` 하나다(사용처는 `LazyDecisionGraph.tsx` 하나). 지우는 키는 `u4.gantt.tableHide`, 그래프 SegmentedControl 두 낱말, `u9.summary.text`·`textNotYet`(사용처는 `TraceSummaryLine`뿐임을 확인함), 쓰지 않게 되면 `u9.summary.link`다. `u4.hours.elapsed`는 지우지 않는다. `elapsedText`가 대시보드 `NumberSlots.tsx`, 그래프, `StageTimeline`에서도 쓰기 때문이다. 요약 탭만 경과·대기 두 칸으로 바뀐다. 이름은 코드 생성에서 지금 규칙으로 확정한다.
- 자리: 새 자리 id `intent.detail.leverage` 하나를 `SLOT_OWNERS`(`u3-hierarchy-people/slots.tsx`)에 U10 주인으로 더한다. 계약 C59에 변경 메모를 남긴다(`inception/contract-design/contract-summary.md`).

## 2. 시험 배치와 커버리지 (NFR9.401~9.403)

| 경로 | 소유 | 목표 | 시험 |
|---|---|---|---|
| `src/web/app-shell/visual/phase-progress.ts`(새) | U40 | 95% | `tests/u40-screens-intent-detail/web/phase-progress.test.ts` |
| `src/web/u4-decisions-time/graph/axis-ticks.ts`(새) | U40 | 95% | `tests/u40-screens-intent-detail/web/axis-ticks.test.ts` |
| `timeline/gantt-groups.ts` | U17(그대로) | 95% | U17 `gantt-groups.test.ts` 그대로 녹색. 맞춤 분기가 빠져도 U17 단독 실행 95% 이상을 코드 요약에 적음 |
| `timeline/gantt-rows.ts` | U11(그대로) | 95% | 그대로 |
| `u9-traceability/tree-model.ts` | U9(그대로) | 95% | `summaryText` 단언을 `summaryCell` 단언으로 U9 시험 안에서 옮김(단언 수 유지 이상) |
| `u10-value-insights/insights-view.ts` | U24(그대로) | 95% | `leverageCell` 시험을 U24 `insights-view` 시험에 더함 |
| `app-shell/visual/MetricCard.tsx` | U18(그대로) | 95% | `numberSize`·`secondaryLines` 분기 단언을 U18 시험(`tests/u18-metric-cards-dashboard/web/`)에 더함. U18 단독 실행 값을 코드 요약에 적음 |
| `graph/label-visibility.ts`, `feed/feed-groups.ts` | U27(그대로) | 95% | 바뀌지 않음 |

- PATH_TARGETS 69 → **71**이다(NFR9.401의 "70"에 눈금 파일 하나를 더함, 그 문장의 "새 파일이면 NFR Design이 정함"에 따름). `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수 기대값도 함께 바꾼다.
- 화면 시험: `tests/u40-screens-intent-detail/web/`에 머리·단계 띠, KPI 줄(칸 수·상태 넷·숫자 크기·단위 형제), 간트 지연 자리(불러오는 중·실패·다시 시도 포커스), 범례·아이콘, 피드 머리(굵기·순서·칩), 시연 장면 6 청크 실패를 둔다.
- check-bundle 시험: `tests/u37-style-foundation/server/check-bundle-graph.test.ts` 방식으로 `gantt` 청크 줄 하나를 더한다(새 시험 파일 또는 같은 파일). `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`가 `CHART_CHUNKS` 길이를 단언하면 그 기대값도 바꾼다.
- 기존 시험 이동: 기능 설계 5절 표와 NFR9.403 목록에 다음을 더한다. 코드 계획 첫 단계가 파일별 `expect(` 수를 세고, 코드 요약에 전/후를 적는다.
  - `tests/u46-empty-states/web/intent-detail.test.tsx`: `GanttTimeline`을 직접 그린다. 빈 상태(`u4-gantt-empty`)가 몸통(청크)으로 옮겨 가므로 동기 `getByTestId`를 `findByTestId`로 바꾼다.
  - `u4-gantt-table-toggle` 사용처(`tests/u4-decisions-time/web/detail.test.tsx`, `tests/u11-intent-detail/web/gantt.test.tsx`, `tests/u46-empty-states/web/intent-detail.test.tsx`, e2e `u46-empty-states/empty-states.spec.ts`): `TableViewToggle`의 고정 test id(`table-view-toggle-button`)를 `u4-timeline` 안에서 찾는 것으로 바꾼다. 단언 수는 그대로다.
  - 지렛대 줄 시험(U24 `cards`·`dashboard-layout`, e2e `value-dashboard.spec.ts`): 지렛대 글자는 칸으로, 규모 글자는 규모 줄로 나눠 옮긴다.
  - 추적 링크 시험(`u9-summary-link`): 라벨 링크로 옮긴다. test id는 MetricCard `testids.link`에 그대로 붙인다.

## 3. 기능 설계와 다른 점 (NFR Design에서 정함)

- 간트를 머리(진입)와 몸통(청크)으로 나눈다(Q1 A, 기능 설계에는 없음).
- 그래프 눈금 계산을 새 순수 파일 `axis-ticks.ts`로 둔다. U27 소유 `label-visibility.ts`에 더하면 U27 단독 실행의 95%가 깨지기 때문이다. PATH_TARGETS가 하나 더 는다.
- 추적 칸의 링크는 칸 라벨이다(security-design.md 4절). 숫자 옆 단위 "상위 FR"을 새 키로 둔다. 숫자 "6/7"만으로는 무엇의 비율인지 알 수 없기 때문이다(AC9.4.3 뜻 유지).
- 지렛대의 규모 글자는 KPI 줄 아래 한 줄이고, 지렛대 칸은 새 자리 `intent.detail.leverage`다(Q1 A).
- KPI 칸은 보조 줄 두 줄로 높이를 고정한다(performance-design.md 4절, NFR1.402).
- 표 보기에서 간트 차트는 숨기기만 한다(상태 유지). 빈 간트 판정은 청크 안에서 한다.
- 단계 띠 아이콘은 글자다(security-design.md 4절).
- MetricCard `metric` 변형에서 `testids.value`가 숫자 `span`으로 옮긴다. `display` 변형은 DOM이 그대로라 다른 화면 시험은 바뀌지 않는다.
