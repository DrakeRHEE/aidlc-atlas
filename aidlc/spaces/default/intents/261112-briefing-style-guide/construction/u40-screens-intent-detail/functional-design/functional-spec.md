# 기능 명세 — U40 u40-screens-intent-detail

> 입력:
> - `inception/units-generation/unit-of-work.md`(U40), `unit-of-work-story-map.md`
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US9.3·US9.4·US9.5·US9.6**(AC9.3.1~AC9.6.5)이다
> - `inception/requirements-analysis/requirements.md`(FR9.1, FR9.3), `inception/refined-mockups/mockups.md`(0.3, 4·7·8절), 스타일 가이드 `knowledge/documents/intent-briefs/2026-11-12-style-guide.md`(SG-3~6·17·22·24·29·33·34·38)
> - `functional-design-questions.md`(Q1 A, Q2 C, Q3 A), `rules.md`(BR401~BR404), `frontend-components.md`
> - 지금 코드 조사(3절)

## 1. 범위

- 머리: 키-값 4열(상태 · 플랜 · 현재 단계 · 시작) + 가로 단계 띠, 높이 절반 이하(US9.3).
- 요약 탭: KPI 줄 하나(경과 · 대기 · 비용 · 사람 결정 · 지렛대 · 추적, 참여자는 사람 결정의 보조 줄), 버전 줄 굵기 없앰(US9.4).
- 타임라인 탭: 범례(페이즈 색, 차트 아래), Cloudscape 확장 아이콘, `TableViewToggle`(US9.5).
- 의사결정 탭: 축 가운데 눈금, 세로 점선 없앰(라벨 줄 눈금), `TableViewToggle`, 피드 줄 굵기 없앰·시각 오른쪽, 묶음 개수 칩(US9.6).
- 이 단위가 만들지 않는 것: 브리핑 카드(U33·U36), 다른 화면의 MetricCard 숫자 크기(U41·U42), 산출물·추적 탭 모양.

## 2. 요청서·목업과 다른 점

- **머리 칸은 목업의 넷이 아니다(Q1 A).** 목업은 상태 · 범위 · 시작 · 프로젝트·팀이었다. 지금의 "현재 단계(끝난 단계 n/m)"를 남기고, 프로젝트·팀은 이동 경로에 있어 넣지 않는다.
- **참여자는 칸이 아니라 사람 결정의 보조 줄이다(Q2 C).** 목업 KPI 줄에는 참여자가 없었다.
- **단계 경계는 세로선이 아니라 라벨 줄 눈금이다(Q3 A).** SG-33의 "점선 세로줄은 대기에만"은, 대기가 이미 가로 점선이라 세로 점선이 그래프에서 아예 없어지는 것으로 읽는다.
- **간트 막대와 범례 글자는 이미 규격 안이다.** 스타일 가이드 관찰(막대 4~6px, 범례 11px)과 달리 지금 막대는 20px이고 범례는 12px다(U37 뒤). 그래서 막대는 시험으로 고정만 하고, 범례는 색·위치만 고친다.
- **추적 줄의 크기는 28px가 아니라 32px다.** 지금 추적 글자 전체가 MetricCard 숫자 자리에 있어 display 32px로 그려진다(U37 뒤). 칸으로 바꾸면 metric 24px의 짧은 숫자와 보조 줄이 된다.
- **머리는 U1 부품이다.** 이 단위의 경계(web-u4)에 없지만, 인텐트 상세 머리는 U1 `IntentDetailHeader`이고 조직 탐색 상세 판(U19)도 같은 부품을 쓴다. 그래서 두 곳이 함께 바뀐다. 요약 탭의 지렛대(U10)·추적(U9)·버전(U6) 부품과 `MetricCard`(app-shell)도 이 단위가 고친다. `unit-of-work.md`에 경계 변경 메모를 남긴다.
- **다섯 페이즈 밖의 이름은 띠에 그리지 않는다.** 지금 세로 목록은 `phaseProgress`의 모든 이름을 그렸다. AI-DLC 페이즈는 다섯으로 고정이라 데모·이 저장소 기록에 다섯 밖의 이름은 없다(코드 생성 첫머리에 확인). 있으면 코드 요약에 적고 요청자에게 알린다.
- **`MetricCard` 숫자 크기는 선택 속성으로만 바꾼다.** SG-4("display는 히어로 줄에만")를 모든 화면에 한꺼번에 적용하지 않는다. 대시보드 "자세한 숫자" 카드(U39에서 위치만 옮김)도 아직 display다. 이 점은 Build and Test의 캡처 점검 목록에 남긴다.
- **머리 높이는 카드만 재고, 판정은 135px 고정이다(AC9.3.2 해석).** AC는 "머리 높이가 지금(약 270px)의 절반 이하"다. 이 단위는 h1·이동 경로를 빼고 머리 카드(키-값 + 단계 띠)만 잰다. 스타일 가이드가 "머리 카드가 화면 높이의 1/3"이라고 카드를 짚었고, h1·이동 경로는 U38 PageHeader가 모든 화면에 같은 모양으로 그리기 때문이다. 판정 값은 기준선을 잰 값의 절반이 아니라 270 ÷ 2 = 135px로 고정한다. 기준선은 코드 생성 첫 단계에서 재서 코드 요약에 적기만 한다. 기준선이 270px보다 작게 나와도 판정 값이 흔들리지 않게 하려는 것이다.
- **KPI 칸 수는 데이터가 아니라 등록으로 정한다.** 지금 지렛대·추적 부품은 값이 없거나 404면 `null`을 돌려 칸이 사라진다. 그러면 응답이 온 뒤 칸 수와 폭이 바뀐다. 이 단위는 두 부품이 칸 모양을 늘 그리고, 없음·실패를 칸 안에 보이도록 바꾼다(BR402.7). 이것은 화면 모양만 바꾸는 것이고 값·API는 그대로다.
- **페이즈 이름 맞춤은 app-shell 공용 순수 파일 하나에 둔다.** 지금 U4 간트 묶음(`gantt-groups.ts`)이 페이즈 이름을 다섯에 맞추는 코드를 갖고 있다. U1은 U4를 가져올 수 없어(경계), 맞춤 함수를 `src/web/app-shell/visual/phase-progress.ts`로 옮기고 U1·U4가 함께 쓴다. PATH_TARGETS에 한 줄 는다(69 → 70).
- **추적 칸은 한 문장 메시지를 셋으로 나눈다.** 지금 `u9.summary.text`는 네 값을 한 문장에 담는다. 칸의 숫자·보조 줄 두 줄로 나누려면 새 키가 셋 든다(BR402.4). 옛 키를 쓰는 곳이 `TraceSummaryLine.tsx` 밖에도 있다(`tree-model.ts`). 코드 생성 첫머리에 사용처를 확인하고, 남은 사용처가 있으면 옛 키를 지우지 않는다.

## 3. 지금 코드 (조사 결과)

| 대상 | 지금 | 위치 |
|---|---|---|
| 머리 | U1 `IntentDetailHeader`: PageHeader(h1 + 설명) + Container 안 `KeyValuePairs columns={3}` 다섯 칸(플랜, 상태, 현재 단계 `ProgressCell`, 시작일, 단계 진행). 단계 진행은 "Phase: 상태" 글줄 다섯(아이콘·색 없음, 영어 이름 그대로) | `src/web/u1-walking-skeleton/IntentDetailHeader.tsx:39-85`, 조직 탐색 `ExplorerDetailPanel.tsx:175` |
| 페이즈 상태 | 상태 파일 `## Phase Progress`의 `- **Name**: Status`(Pending·Active·Verified·Skipped만), `IntentDetail.phaseProgress` | `src/server/record-reader/state.ts:74-113`, `shared/contracts/hierarchy.ts:105-107` |
| 요약 탭 | 브리핑 자리 → U4 숫자 카드(Container + ColumnLayout 4/3: 경과(대기 포함)·비용 자리·사람 결정·참여자) → U10 지렛대 줄 자리 → U9 추적 줄 자리(MetricCard 숫자 자리에 글자 전체, 32px) → U6 버전 줄(굵게) | `u4-decisions-time/SummaryTab.tsx:53-120`, `u10-value-insights/LeverageLine.tsx`, `u9-traceability/TraceSummaryLine.tsx`, `u6-governance/slots/GovernanceSlots.tsx:142-177` |
| 간트 | 막대 20px·페이즈 색, 범례 12px 위쪽(중립 회색 견본), 묶음 머리·단위 펼침은 날 단추 + ▾/▸ 글자, "표로 보기"는 Cloudscape Button | `u4-decisions-time/timeline/GanttTimeline.tsx`, `u4.css:60-273` |
| 그래프 | 눈금 다섯(시작·끝 포함, 날짜+시각), 단계 시작마다 세로 점선, 대기는 가로 점선 구간, 라벨 숨김·툴팁, `SegmentedControl` 표 전환, 지연 청크 `decision-graph` | `u4-decisions-time/graph/{DecisionGraph,layout,label-visibility}.ts(x)` |
| 피드 | 줄은 `ExpandableSection`(기본 변형, 머리 굵게), 머리 "배지 · 사람 · 상대 시각 · 단계", 묶음 개수는 글자 "{count}건"(굵은 간트 클래스) | `u4-decisions-time/feed/{DecisionFeed,FeedGroupRow}.tsx` |
| 공용 부품 | U38 `MetricCard`(hero 속성, 숫자는 display, 좁으면 metric), `TableViewToggle`(U39에서 `otherView` 더함), `TintedBadge`, `DecisionKindBadge` | `app-shell/visual/` |
| 진입·청크 | 머리·요약·간트·피드는 진입, 그래프는 `decision-graph` 청크(경로 약 9.3KB / 30,720B). 남은 진입 여유 2,433B, U40 몫 +500B(U39 코드 요약 몫 표) | `vite.config.ts`, `scripts/check-bundle.mjs` |

## 4. 화면

### 4.1 머리 (1440px)

```
| 대시보드 > acme > billing-core > payments-v2                             |
| payments-v2                                                     (h1)   |
| 한 줄 설명                                                             |
| +-- 머리 카드 ---------------------------------------------------------+ |
| | 상태        | 플랜      | 현재 단계                 | 시작          | |
| | 진행 중     | classic   | code-generation           | 11-03 09:12   | |
| | * 초기화 ✓   * 아이디어 —   * 인셉션 ✓   * 컨스트럭션 ●   * 운영     | |
| +---------------------------------------------------------------------+ |
```

완료 인텐트의 현재 단계 칸은 "✓ 완료 · 끝난 단계 12/12"다(`stageCellText`, 지금 규칙).

<!-- Text fallback: 머리는 이동 경로, h1 제목과 한 줄 설명, 그리고 머리 카드다. 머리 카드에는 상태·플랜·현재 단계·시작의 키-값 4열 한 줄과, 그 아래 페이즈 다섯을 색 점·이름·상태 아이콘으로 한 줄에 그린 단계 띠가 있다. 진행 중 인텐트의 현재 단계 칸은 지금 단계 이름이고, 완료 인텐트는 끝난 단계 수다. -->

### 4.2 요약 탭

```
| [브리핑 자리 — U32·U33, 그대로]                                        |
| +-- KPI 줄 ------------------------------------------------------------+ |
| | 경과    | 대기   | 비용    | 사람 결정  | 지렛대        | 추적          | |
| | 38.4 h  | 4.8 h  | $41.20  | 12 건      | ×3.6          | 6/7           | |
| | (보조)  |        |         | 참여자 3명 | 사람 155h →   | 하위 FR 20/20 | |
| |         |        |         |            | 561h · 단위 4 | · NFR Met 5   | |
| |         |        |         |            |               | 끊김 2 · 추적 | |
| |         |        |         |            |               | 보기 →        | |
| +---------------------------------------------------------------------+ |
| 버전 정보 없음 · 하니스 모름                       (보조 색, 굵지 않음) |
```

칸이 값을 갖지 못하면 숫자 자리에 "—", 보조 줄에 이유를 둔다(BR402.7). 1440px에서는 여섯 칸이 한 줄이고, 좁으면 칸 폭 160px 아래로 줄지 않게 다음 줄로 넘어간다.

<!-- Text fallback: 요약 탭은 맨 위 브리핑 자리, 그 아래 KPI 줄 하나, 그 아래 버전 줄이다. KPI 줄은 경과·대기·비용·사람 결정·지렛대·추적 칸이고, 칸마다 라벨·metric 숫자와 단위·보조 줄이다. 사람 결정의 보조 줄은 참여자 수다. 지렛대 보조 줄은 사람·전체 시간과 규모다. 추적 칸의 숫자는 상위 FR 충족 수이고, 보조 줄 첫째는 하위 FR과 NFR Met, 둘째는 끊김과 추적 보기 링크다. 값이 없는 칸은 숫자 자리에 줄표, 보조 줄에 이유를 보인다. 버전 줄은 보조 색 보통 굵기다. -->

### 4.3 타임라인 탭

```
| +-- 단계 타임라인 ------------------------------------- [표로 보기] --+ |
| | [모두 접기]                                                        | |
| | (v) * 인셉션 (5)                                                   | |
| |     requirements-analysis  ################                         | |
| | (>) * 컨스트럭션 (9) · 경과 20.1h                                    | |
| | 11-03 09:12                                          11-12 18:40    | |
| | 범례: * 인셉션  * 컨스트럭션  //// 승인 대기  → 진행 중              | |
| +-------------------------------------------------------------------+ |
```

<!-- Text fallback: 단계 타임라인 컨테이너의 머리 오른쪽에 표로 보기 단추가 있다. 페이즈 묶음 머리는 Cloudscape 확장 아이콘, 페이즈 색 점, 지금 문구다. 막대는 페이즈 색이다. 차트 아래에 범례가 있고, 이 간트에 나온 페이즈의 색 점과 이름, 승인 대기 빗금, 진행 중 표시를 보인다. -->

### 4.4 의사결정 탭

```
| +-- 의사결정 그래프 ---------------------------------- [표로 보기] --+ |
| |            11-05          11-07          11-10                     | |
| | requirements |  user-stories |   (라벨 줄의 짧은 눈금, 세로 점선 없음)| |
| |   o----o--------o   - - 대기 - -   o---o                            | |
| +-------------------------------------------------------------------+ |
| +-- 의사결정 피드 ----------------------------------------------------+ |
| | (A 승인)  사람 1  requirements-analysis                  2시간 전  | |
| | [R 변경 요청]  사람 2  code-generation                     3시간 전  | |
| |    (>) (a 답변) (4건) — user-stories                               | |
| +-------------------------------------------------------------------+ |
```

<!-- Text fallback: 의사결정 그래프 컨테이너의 머리 오른쪽에 표로 보기 단추가 있다. 축 날짜는 가운데 눈금 셋뿐이다. 단계 경계는 라벨 줄의 짧은 눈금이고 세로 점선은 없다. 승인 대기는 가로 점선 구간이다. 피드 줄은 배지, 사람, 보조 색 단계, 오른쪽 정렬 시각이고 굵은 글자가 없다. 접힌 묶음은 들여쓰기와 개수 칩이다. -->

## 5. 시험에 주는 영향 (기존 시험 이동)

| 대상 | 파일 | 바뀜 |
|---|---|---|
| 머리 | `tests/u14-polish-fixes/web/detail-header.test.tsx`, `tests/u1-walking-skeleton/web/tree.test.tsx`, `tests/u2-ingestion/web/first-run-i18n.test.tsx`, `tests/u19-explorer-master-detail/web/explorer-master-detail.test.tsx`, e2e `u1-walking-skeleton/skeleton.spec.ts`(99~102행 근처, 'requirements-analysis' 글자), `u14-polish-fixes/polish.spec.ts`(166행 근처), `u3-hierarchy-people/hierarchy.spec.ts`(116·205행 근처), `u4-decisions-time/decisions.spec.ts`(212~214행 근처), `u38-shared-components/shared-components.spec.ts`(51·68~90행 근처), `u19-explorer-master-detail/explorer.spec.ts`(조직 탐색 상세 판) | 키-값 칸 넷과 단계 띠의 새 배치로 기대값을 옮긴다. 단계 진행 글자("Inception: 진행 중")는 띠의 화면 읽기 글자("인셉션: 진행 중")로 옮긴다 |
| 페이즈 맞춤 | `tests/u17-gantt-plugin-stages/web/gantt-groups.test.ts`, 새 `tests/u40-screens-intent-detail/web/phase-progress.test.ts` | 맞춤 함수(`gantt-groups.ts:19-51`의 `PHASES`·trim·소문자 비교)가 app-shell로 옮겨 가도 간트 묶음 결과는 그대로다 |
| 요약 탭 숫자 | `tests/u11-intent-detail/web/summary-tab.test.tsx`, `tests/u4-decisions-time/web/detail.test.tsx`('경과 4.1h (대기 1.6h)'), `tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx`, e2e `u18-metric-cards-dashboard/dashboard.spec.ts`(260~320행 근처, 요약 탭 글자 32·24px) | 경과·대기 두 칸, 참여자 보조 줄, metric 크기로 기대값을 옮긴다. "4.1h"는 숫자 "4.1"과 단위 "h" 두 단언이 된다 |
| 지렛대 | `tests/u24-value-dashboard/web/{cards,dashboard-layout}.test.tsx`, e2e `u24-value-dashboard/value-dashboard.spec.ts`(243~264행 근처, 지렛대 줄이 `u4-summary` 아래) | 줄 → KPI 칸으로 옮긴다("아래" 단언 → "KPI 줄 안의 칸"). 없음·404의 "그리지 않음" 단언은 "칸 안의 —와 이유"로 바꾼다 |
| 추적 | `tests/u9-traceability/web/summary-line.test.tsx`, `tests/u26-trace-before/web/unknown-fallback.test.tsx`, `tests/u20-trace-chain/web/not-yet-surfaces.test.tsx`, e2e `u9-traceability/trace.spec.ts`, `u6-governance/governance.spec.ts`(요약 탭 추적 줄 글자) | 글자 전체 → 숫자 + 보조 줄 두 줄 + 링크. not-yet·unknown 글자는 보조 줄 2로 옮긴다 |
| 버전 | `tests/u6-governance/web/slots.test.tsx` | 굵기 없음 |
| 간트 | `tests/u11-intent-detail/web/gantt.test.tsx`(묶음 머리 '▾ 아이디어 (1)'), `tests/u17-gantt-plugin-stages/web/gantt-plugin-stages.test.tsx`, e2e `u17-gantt-plugin-stages/gantt.spec.ts`, `u11-intent-detail/detail-tabs.spec.ts`(167~236행 근처) | ▾ 글자 → 아이콘, "표로 보기" 단추 이름, 범례 위치·항목 |
| 그래프 | `tests/u4-decisions-time/web/{graph,layout}.test.*`, `tests/u11-intent-detail/web/{graph-zoom,graph-a11y}.test.tsx`(경계 숨김), `tests/u27-feed-graph/web/graph-labels.test.tsx`, `tests/u37-style-foundation/web/lazy-decision-graph.test.tsx`, e2e `u27-feed-graph/feed-graph.spec.ts`(135~243행 근처) | 눈금 셋, 세로 점선 → 라벨 줄 눈금, SegmentedControl → 단추 |
| 피드 | `tests/u27-feed-graph/web/{decision-feed-groups,feed-group-row,feed-groups}.test.*`, `tests/u11-intent-detail/web/feed-default.test.tsx`, `tests/u14-polish-fixes/web/kind-badge.test.tsx` | 머리 요소 순서(시각 끝), 굵기, 개수 칩 |

- 기존 시험의 기대값이 바뀌면 이유를 코드 요약에 남기고 기대값만 고친다. 단언 수는 줄이지 않는다(팀 관행). 코드 계획 첫 단계가 위 파일의 단언 수를 센다.
- 그대로 녹색이어야 하는 것: 그래프 줌·팬·미니맵·키보드(U11·U27), 간트 키보드와 묶음 구조(U11·U17), 그래프 다시 그리기 시간(e2e `graph-zoom.spec.ts`), axe가 있는 명세들.

## 6. 시험 범위 (뒤 단계로 넘김)

| 대상 | 시험 | 스토리 |
|---|---|---|
| 머리 칸 넷·순서, 단계 띠 다섯·아이콘·화면 읽기 글자 한 번·색 토큰·ko·en, 빈 페이즈 건너뜀, 빈 맵, 좁은 폭 줄넘김, 맞춤 함수(순수) | 화면, 단위 | AC9.3.1·9.3.3·9.3.4·9.3.5 |
| 머리 카드 높이 ≤ 135px(1440×900, 카드만) | e2e | AC9.3.2 |
| KPI 칸 순서·수(등록으로 정함, 응답 뒤 바뀌지 않음), 칸마다 불러오는 중·없음·실패, 숫자 metric·단위 body, 참여자 보조 줄, 지렛대·추적 칸, 값 그대로, 버전 줄 굵기, 1440px 한 줄·900px 줄넘김 | 화면, e2e | AC9.4.1~9.4.3 |
| 간트 막대 ≥ 12px·페이즈 색, 범례 항목·위치·글자 크기, 확장 아이콘, 키보드 펼침, 묶음 구조 그대로, 표로 보기 전환 | 화면, e2e | AC9.5.1~9.5.4 |
| 그래프 눈금 셋·꼴·겹침 없음, 세로 점선 0, 라벨 겹침 없음 그대로, 표로 보기 전환, 줌·팬·미니맵·키보드 그대로 | 단위·화면, e2e | AC9.6.1~9.6.3·9.6.5 |
| 피드 줄 순서·굵기·배지 무게·시각 오른쪽, 묶음 개수 칩·들여쓰기 | 화면 | AC9.6.4 |
| axe 0건(라이트·다크): 머리, 요약 탭, 타임라인(펼침·표), 의사결정(그래프·표·피드 펼침) | e2e | (팀 관행) |
| 캡처 전/후(1440·900, 라이트·다크) | Build and Test | AC9.3.1·9.4.1·9.5.1·9.6.1 |

## Assumptions & Open Questions

- [assumption] 머리 카드 높이의 기준선은 코드 생성 첫 단계에서 지금 코드로 잰다. 스타일 가이드의 약 270px는 관찰 값이다. 판정은 135px 고정이다(2절). 새 높이 어림은 키-값 한 줄(약 40px) + 간격 12px + 단계 띠(약 24px) + 카드 안쪽 여백(약 40px) ≈ 116px다.
- [assumption] 1440px에서 KPI 칸 여섯은 칸마다 약 180px다(`minColumnWidth` 160px 위). MetricCard의 좁은 칸 규칙(211px 이하면 metric)과 상관없이 `numberSize="metric"`으로 늘 24px다.
- [assumption] 지렛대·추적 칸의 보조 줄은 두 줄까지다(SG-17). 추적 칸의 보조 줄 둘은 따로 된 두 요소라, 각각 한 줄을 넘으면 그 안에서 줄임표 없이 넘어간다(칸 높이는 줄에서 가장 높은 칸에 맞춤).
- [assumption] 진입 묶음: 머리·요약·간트·피드는 진입에 있다. 그래프 쪽 변경은 `decision-graph` 청크다. U40 몫은 +500B다(U39 몫 표). 늘어나는 것은 단계 띠, 공용 맞춤 파일, 칸 상태 표, 새 문구 약 8쌍이다. 넘칠 때 줄일 거리는 이렇다. (1) 쓰지 않게 된 문구 키 지우기(`u4.hours.elapsed`의 "(대기 …)" 꼴, 간트 "표 숨기기", 그래프 SegmentedControl 두 낱말, 남은 사용처가 없으면 `u9.summary.text`), (2) 단계 띠의 상태 아이콘을 `Icon` 부품 대신 글자(✓ — ●)로, (3) 간트·그래프 공용 표 전환 문구를 U38 것 그대로 쓰기. NFR 요구가 어림하고 정한다.
- [assumption] 피드 줄 머리: Cloudscape `ExpandableSection`의 머리 감싸개는 변형과 상관없이 굵게(700) 그린다(코드 조사). 그래서 변형은 그대로 두고 `RowHeader`를 Cloudscape `Box fontWeight="normal"`로 감싼다(직접 CSS 없음, BR404.4). 코드 생성에서 계산된 굵기 400을 시험으로 확인한다.
- [assumption] 그래프 눈금 글자 꼴(BR404.1)은 보이는 범위로 정하므로 줌·팬 뒤에 바뀔 수 있다. 바뀌어도 눈금 수(가운데 셋, 겹치면 하나)는 그대로다.
