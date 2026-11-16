# 화면 부품 — U40 u40-screens-intent-detail

> 입력: `functional-spec.md`(2~5절), `rules.md`(BR401~BR404), `inception/refined-mockups/mockups.md`(0.3, 4·7·8절), 지금 코드(functional-spec.md 3절), U38 부품(`MetricCard`, `TableViewToggle`, `TintedBadge`, `DecisionKindBadge`), U37 토큰.

## 1. 부품과 바뀜

| 부품 | 위치(소유) | 바뀜 | 규칙 |
|---|---|---|---|
| 머리 | `src/web/u1-walking-skeleton/IntentDetailHeader.tsx`(U1) | `KeyValuePairs columns={4}`(상태 · 플랜 · 현재 단계 · 시작), 단계 진행 칸 빼고 아래에 `PhaseStrip`, 머리 카드 시험 id `intent-detail-header-card` | BR401.1·401.4 |
| 단계 띠 (새) | `src/web/u1-walking-skeleton/PhaseStrip.tsx` | `ul`: 페이즈 다섯(고정 순서) × [색 점(`semanticColor('phase-…')`) + 이름(`u10.visual.meaning.phase.*`) + 상태 아이콘, 셋 모두 `aria-hidden`] + 화면 읽기 글자 "<페이즈>: <상태>" 하나(시각적으로 숨김). 좁으면 페이즈 단위로 줄넘김. 없는 페이즈는 건너뜀, 빈 맵은 "—" | BR401.2·401.3 |
| 페이즈 맞춤 (새, 순수, 공용) | `src/web/app-shell/visual/phase-progress.ts` | `canonicalPhase(name)`(trim·소문자, 다섯 밖은 `null`), `phaseStripModel(phaseProgress)` → 다섯 항목 `{ phase, status }`(없음 = Skipped, 다섯 밖 이름은 버림 + 개수). U4 `gantt-groups.ts`도 `canonicalPhase`를 쓴다. PATH_TARGETS 한 줄 | BR401.2·401.3 |
| 요약 탭 | `src/web/u4-decisions-time/SummaryTab.tsx`, `format.ts`, `messages.ts` | KPI 줄 하나: `ColumnLayout variant="text-grid" columns={칸 수} minColumnWidth={160}`. 경과 · 대기(두 칸) · 비용 자리 · 사람 결정(보조 줄 참여자) · 지렛대 자리 · 추적 자리. 칸 수는 `useFilledSlots`의 등록으로 정함(최대 6). `numberSize="metric"`. 버전 자리는 KPI 줄 아래 | BR402.1·402.2·402.7 |
| 지렛대 칸 | `src/web/u10-value-insights/LeverageLine.tsx`(U10, 자리 `intent-summary.extra-line`) | 줄 → MetricCard 칸(라벨 "지렛대", 숫자 ×n, 보조 줄 사람·전체 시간 · 규모). 불러오는 중·없음·실패도 칸 모양으로 그림(`null` 돌려주지 않음) | BR402.3·402.7 |
| 추적 칸 | `src/web/u9-traceability/TraceSummaryLine.tsx`(U9, 자리 `intent.detail.traceSummary`) | MetricCard 숫자 = 상위 FR met/total, 보조 줄 1 = 하위 FR · NFR Met, 보조 줄 2 = 끊김 · 추적 보기 링크(not-yet은 "아직 추적 전 · 추적 보기"). 불러오는 중은 칸 모양 스켈레톤(숫자 자리 Spinner 아님), 없음·실패는 "—" + 보조 줄 | BR402.4·402.7 |
| 버전 줄 | `src/web/u6-governance/slots/GovernanceSlots.tsx` `IntentVersion`(U6) | `Box variant="strong"` → 보조 색 본문 | BR402.5 |
| MetricCard | `src/web/app-shell/visual/MetricCard.tsx`(U38 부품) | 선택 속성 `numberSize?: 'display' \| 'metric'`(기본 display). metric이면 단위는 body 크기·normal 굵기·본문 색. 숫자 test id 요소는 숫자 글자만 | BR402.6 |
| 간트 | `src/web/u4-decisions-time/timeline/GanttTimeline.tsx`, `gantt-groups.ts`, `u4.css` | 범례를 차트 아래로, 항목은 나온 페이즈 색 → 기타(중립, 있을 때만) → 승인 대기 → 진행 중. 묶음 머리·단위 펼침의 ▾/▸ → Cloudscape `Icon`, 묶음 머리에 페이즈 색 점(기타는 중립). "표로 보기" → `TableViewToggle` | BR403.1~403.4 |
| 그래프 | `src/web/u4-decisions-time/graph/{DecisionGraph.tsx,layout.ts}`(지연 청크) | 눈금 ¼·½·¾, 꼴(48시간 이상 날짜, 미만이면 시각, 미만인데 날짜가 바뀌면 날짜+시각), `title`에 전체 날짜·시각, 겹침은 `label-visibility.ts` 글자 폭 어림으로 판정해 겹치면 가운데만. 세로 점선 없앰, 라벨 줄 8단위 눈금. `SegmentedControl` → `TableViewToggle` | BR404.1~404.3·404.6 |
| 피드 줄 | `src/web/u4-decisions-time/feed/DecisionFeed.tsx` | 머리(`RowHeader`): 배지 → 사람 → 단계(보조 색) → 시각(오른쪽). CSS grid(열 auto auto 1fr auto, U37 간격 토큰). `ExpandableSection` 변형 그대로, `RowHeader`를 `Box fontWeight="normal"`로 감쌈 | BR404.4 |
| 피드 묶음 | `src/web/u4-decisions-time/feed/FeedGroupRow.tsx`, `u4.css` | 개수 `TintedBadge`(중립, "{count}건"), normal 굵기, 확장 아이콘 | BR404.5 |

- 모든 글자는 React 글자 자식이다. 새 색·간격 값은 없고 U37 토큰과 Cloudscape 부품만 쓴다(NFR12).
- 경계: U4는 U9·U10·U6을 가져오지 않는다(자리로 받음, 지금 그대로). U1의 `PhaseStrip`과 U4 `gantt-groups.ts`는 app-shell(`semanticColor`, `phase-progress.ts`, 문구)만 가져온다.

## 2. 상태와 데이터

- 머리: 지금 요청(`IntentDetail`, C29 진행) 그대로다. 단계 띠는 `phaseProgress`를 순수 함수로 다섯 항목으로 바꾼다.
- 요약 탭: 지금 요청 그대로다. 칸 수는 등록으로 정한다(응답이 온 뒤 칸 수·폭이 바뀌지 않음). 등록된 자리는 값이 없어도 칸을 그린다. 칸마다의 상태는 아래 표다(BR402.7).

| 칸 | 불러오는 중 | 없음 | 실패 |
|---|---|---|---|
| 경과·대기·사람 결정 | U4 요청의 지금 스켈레톤 | 숫자 "—", 보조 줄 지금 문구 | U4 요청 실패(지금 그대로) |
| 비용(U5) | U5 pending 표시를 보조 줄에 | 숫자 "—", U5 none 문구를 보조 줄에 | U5 표시를 보조 줄에 |
| 지렛대(U10) | 칸 모양 스켈레톤 | 숫자 "—", 보조 줄 "정보 없음" | 숫자 "—", 보조 줄 실패 문구 + [다시 시도] |
| 추적(U9) | 칸 모양 스켈레톤 | 숫자 "—", 보조 줄 `u9.none` | 숫자 "—", 보조 줄 실패 문구 + [다시 시도] |

- 숫자 자리에는 숫자나 "—"만 들어간다. 칸 높이는 MetricCard 최소 96px이고 한 줄의 칸은 같은 높이다.
- 간트·그래프: 데이터 그대로다. 표 보기 상태는 각 부품 안의 상태 하나다(화면을 떠나면 차트로 돌아감).

## 3. 상호작용

| 동작 | 결과 |
|---|---|
| 간트·그래프 [표로 보기] | 같은 자리에서 표로 바뀜. 포커스는 단추에 남고 알림 한 줄(U38) |
| 간트 묶음 머리 단추 | 펼침·접힘(지금 그대로, 아이콘만 바뀜) |
| 그래프 눈금에 마우스 | 전체 날짜·시각(`title`) |
| 그래프 단계 라벨 | 지금 그대로(숨긴 라벨은 툴팁, ←→, Esc) |
| 피드 줄 | 펼침·접힘(지금 그대로) |
| 추적 칸 링크 | 추적 탭(지금 링크 목적지) |
| 지렛대·추적 칸 [다시 시도] | 그 칸의 요청만 다시 보냄. 포커스는 단추에 남음 |

## 4. 접근성

- 단계 띠의 상태는 아이콘·색만으로 전하지 않는다. 보이는 이름·아이콘·색 점은 `aria-hidden`이고, 페이즈마다 화면 읽기 글자 하나("<페이즈>: <상태>")가 있다. 그래서 한 번만 읽힌다. 띠 전체에는 이름 "단계 진행"(지금 칸 라벨 문구)이 있다.
- KPI 칸의 숫자와 단위는 한 덩어리로 읽힌다(지금 MetricCard 규칙). 칸의 불러오는 중 스켈레톤은 장식이고, 칸 라벨은 보인다.
- 간트·묶음의 확장 아이콘은 장식이고, 단추의 `aria-expanded`가 상태를 전한다(지금 그대로).
- 그래프 눈금의 `title`은 보조이고, 범위는 지금 범위 글자(`u4-graph-range`)가 전한다.
- 피드 줄의 시각은 지금 상대 시각 부품 그대로다(전체 시각 보조 글자).
- axe는 등급과 상관없이 0건이다(라이트·다크).

## 5. 문구 (ko / en, 새 것과 바뀐 것)

| 자리 | ko | en |
|---|---|---|
| KPI 대기 칸 라벨 | 대기 | Waiting |
| 참여자 보조 줄 | 참여자 {count}명 | {count} participants |
| 지렛대 칸 라벨 | 지렛대 | Leverage |
| 범례 승인 대기 | 승인 대기 | Waiting for approval |
| 추적 칸 라벨 | 추적 | Traceability |
| 추적 칸 숫자 | {met}/{total} | {met}/{total} |
| 추적 보조 줄 1 | 하위 FR {sub} · NFR Met {nfr} | Sub-FR {sub} · NFR Met {nfr} |
| 추적 보조 줄 2 | 끊김 {broken} · 추적 보기 | {broken} broken · View traceability |
| 추적 보조 줄 2 (not-yet) | 아직 추적 전 · 추적 보기 | Not traced yet · View traceability |
| 지렛대 없음 | 정보 없음 | No data |
| 칸 실패 | 불러오지 못했습니다 | Couldn't load |
| 칸 다시 시도 | 다시 시도 | Retry |

- 그대로 쓰는 문구: 머리 칸 라벨(`u1.detail.*`), 상태(`u1.phase.*`), 페이즈 이름(`u10.visual.meaning.phase.*`), 경과(`u4.summary.title`), 사람 결정, 비용, 추적 없음(`u9.none`), 지렛대 글자(`u10.value.leverage.*`), 간트 묶음(`u4.gantt.group*`)과 기타, 피드 개수(`u4.feed.groupCount`), 표로 보기(U38).
- 추적 영어 문구는 지금 `u9.summary.text` 영어 꼴의 낱말을 그대로 쓴다(위 표의 영어는 어림이고 코드 생성에서 맞춤). 지렛대 없음·실패·다시 시도에 이미 같은 뜻의 키가 있으면 그것을 쓴다.
- 지금 문구 가운데 쓰지 않게 되는 것(`u4.hours.elapsed`의 "(대기 …)" 꼴, 간트 "표 숨기기", 그래프 SegmentedControl 두 낱말, `u9.summary.text`·`textNotYet`)은 다른 곳에서 쓰지 않으면 지운다(ko·en 쌍 시험도 맞춤). `u9.summary.text`는 `tree-model.ts`도 쓰므로 그 사용처가 남으면 둔다. 키 이름은 코드 생성에서 지금 규칙대로 정한다.
