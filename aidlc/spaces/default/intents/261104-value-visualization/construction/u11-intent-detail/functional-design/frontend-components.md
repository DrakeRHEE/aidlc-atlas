# 화면 부품 — U11 인텐트 상세 재구성

> 입력: `functional-spec.md`·`rules.md`(이 단계), `inception/refined-mockups/{mockups.md, interaction-spec.md}`, `construction/u10-visual-kit/`(C25 공개 문 `src/web/app-shell/visual/index.ts`), 지금 코드 `src/web/u4-decisions-time/`(IntentDetailPage, timeline/StageTimeline, graph/DecisionGraph·layout, feed/DecisionFeed, outputs/StageOutputs, detail-context, register), `src/web/u3-hierarchy-people/slots.tsx`, `src/web/u5-cost/register.ts`, `src/web/u7-demo/scenes.ts`.

## 1. 부품 계층

```
IntentDetailPage (바뀜: 탭 틀)
├─ IntentDetailHeader (U1, 그대로)
├─ DetailTabs (새, Cloudscape Tabs + ?tab=)
│  ├─ SummaryTab (새)
│  │  ├─ SummaryNumbers (새: 경과·대기·사람 결정·참여자 + 자리 intent.detail.cost)
│  │  ├─ NumberSlot intent.detail.traceSummary (U9가 채움)
│  │  └─ NumberSlot intent.detail.version (U6, 그대로)
│  ├─ TimelineTab
│  │  ├─ GanttTimeline (새, 자리 intent.detail.timeline을 이 부품으로 바꿔 채움)
│  │  └─ StageTimeline (지난 단계 표, [표로 보기] 안으로)
│  ├─ DecisionsTab
│  │  ├─ DecisionGraph (바뀜: 범위·묶음·경계선·미니맵·버튼 줄)
│  │  │  ├─ GraphToolbar (새)
│  │  │  └─ GraphMinimap (새)
│  │  └─ DecisionFeed (바뀜: 사람 결정만 기본)
│  ├─ OutputsTab
│  │  ├─ StageOutputs (그대로, u4-outputs)
│  │  └─ NumberSlot intent.detail.documents (U6, 그대로)
│  └─ TraceTab → NumberSlot intent.detail.trace (U9가 채움, 없으면 탭 없음)
└─ OutputPanel (그대로)
```

- 지금 `IntentDetailPage`가 세로로 그리던 자리 여섯(`version, timeline, graph, feed, outputs, documents`)을 탭 안으로 나눠 넣는다. U4가 채우는 자리(timeline·graph·feed·outputs)는 `register.ts`에서 그대로 등록하고, 탭 안에서 `NumberSlot`으로 그린다(자리 방식 유지 — 다른 단위의 자리와 같은 길).
- 새 순수 함수: `graph/cluster.ts`(BR86.1 `clusterLane`), `graph/viewport.ts`(BR86.2·86.4 범위 계산), `timeline/gantt-rows.ts`(BR85.1 줄 만들기). 화면 시험과 따로 순수 시험을 둔다.

## 2. props와 상태

| 부품 | props | 상태 |
|---|---|---|
| DetailTabs | `tab`, `hasTraceSlot`, `onChange(tab)` | 없음(주소가 원본) |
| SummaryNumbers | DetailContext(runs, events, segments, now) | 없음 |
| GanttTimeline | DetailContext(runs, checklist, now, selection, select) | `expandedStages: Set<string>`, `focusedBar`, `tableOpen` |
| DecisionGraph | DetailContext(events, runs, selection, openEvent) + `focus` | `GraphViewport { rangeStart, rangeEnd, focusedMarkId }`, `openId` |
| GraphToolbar | `viewport`, `onZoomIn/Out/Left/Right/Reset` | 없음 |
| GraphMinimap | `events`, `full`, `viewport`, `onChange(range)` | 끌기 중 상태 |
| DecisionFeed | DetailContext | `scope: 'human' \| 'all'`(기본 human) + 지난 kind·person·limit |

## 3. 상호작용 흐름

| 사용자 | 결과 | 규칙 |
|---|---|---|
| 탭 누름·좌우 키 | `?tab=` 바뀜, 탭 내용 | BR84.1 |
| 간트 막대 Tab·마우스 | 툴팁 | BR85.2 |
| 간트 막대 누름 | `?stage=&unit=`, 다른 탭도 걸러짐 | BR84.4 |
| 단위 줄 펼침 버튼 | 단위 줄 보임 | BR85.4 |
| 미니맵 끌기·손잡이 키 | 범위 바뀜, LiveRegion | BR86.2, BR86.5 |
| 묶음 Enter·누름 | 그 구간 확대 | BR86.2 |
| 점 Enter·누름 | 지난 상세 dialog | BR86.6 |
| 피드 "전체 보기" | 모든 이벤트 | BR87.1 |
| 시연 장면 3 | `?tab=decisions&focus=first-A`, 첫 A 강조 | BR86.4, BR87.2 |

## 4. 검증·오류

- 이 단위에는 입력 양식이 없다. 주소 query만 입력이고 모르는 값은 기본값(BR84.1).
- 데이터 오류·불러오기는 지난 U4 그대로(`u4-not-found`, 불러오는 중). 자리 부품은 자기 오류를 스스로 그린다.

## 5. API 연결

새 API 없음. 지난 C5 네 요청을 그대로 쓴다. 비용 자리는 U5가 기존 `/cost/summary?level=intent&key=`로 채운다(functional-spec Assumptions).

## 6. 이 단위가 바꾸는 다른 단위·공통 파일

| 파일 | 바꿈 |
|---|---|
| `src/web/app-shell/router.ts` | `replaceLocation(href)` 더함(history.replaceState + 구독자 알림, BR84.1) |
| `src/web/u4-decisions-time/paths.ts` | `intentDetailHref`가 `tab`·`focus`도 받음 |
| `src/web/u4-decisions-time/IntentDetailPage.tsx`·`outputs/OutputPanel.tsx` | 이동 때 지금 tab을 넘김 |
| `src/shared/time-rules/index.ts` | `isHumanDecision` 내보냄(segments.ts 안 함수, 결과 그대로) |
| `src/web/u3-hierarchy-people/slots.tsx` | `'intent.detail.cost': 'u5-cost'` 더함 |
| `src/web/u5-cost/register.ts` + 부품 `IntentCostSlot.tsx` | `intent.detail.cost` 채움(BR84.6) |
| `src/web/u7-demo/scenes.ts` | 장면 3·4·6 경로 query |
| `scripts/make-demo-audit.mjs`(필요할 때만) | 대표 인텐트 첫 A 주변 간격(BR87.2 시험이 실패할 때만) |
| `aidlc/.../inception/contract-design/contract-summary.md` C26 | 자리 id `intent.detail.cost` 기록 |

## 7. 바뀌는 기존 시험 (기대값만, 확인 수 유지)

| 시험 | 지금 확인 | 바뀐 뒤 |
|---|---|---|
| `tests/u4-decisions-time/web/graph.test.tsx` 점마다 Tab | Tab으로 점을 차례로 이동 | 그래프 Tab 한 번 + →로 차례로 이동(같은 점 수만큼 확인) |
| `tests/u4-decisions-time/web/graph.test.tsx` 위치(POINT_GAP 16 밀림) | 밀린 x 값 | 묶음·합침 뒤 x 값(같은 점 수) |
| `tests/u4-decisions-time/web/graph.test.tsx`·`decisions.spec.ts` 점 수 = 표 줄 수(AC2.13.4) | 전체 점 | 그대로(기본은 전체 범위) |
| `tests/e2e/u4-decisions-time/decisions.spec.ts` Tab 후 Space로 상세 | 첫 점에 Tab | 그래프 영역에 Tab(첫 표시가 roving 대상) 후 Space |
| `tests/u4-decisions-time/web/detail.test.tsx` 한 화면에서 간트·그래프·피드·요약 찾기 | 세로 배치 | 해당 탭으로 바꾸며 찾기(같은 단언 수) |
| `tests/e2e/u4-decisions-time/decisions.spec.ts` 1초 안에 다섯 영역 | 한 화면 | 요약 탭 1초 + 각 탭 열기(같은 영역 수) |
| `tests/e2e/u4-decisions-time/decisions.spec.ts` 결정 찾기 → 상세 피드 행(AC2.11.3) | 상세의 피드 | `?event=`로 의사결정 탭이 열림(BR84.1) — 기대값 그대로 |
| `tests/u5-cost/web/*` 등록 자리 수 | 넷 | 다섯(intent.detail.cost) |
| `tests/e2e/u7-demo/demo.spec.ts` 장면 주소 일치 | 장면 3·4·6 주소 | query 붙은 주소(focus는 주소에 남음 — 일치 그대로) |

`data-testid` `u4-summary`·`u4-summary-value`·`u4-timeline`·`u4-outputs`·`u4-graph-point`는 그대로 둔다.
