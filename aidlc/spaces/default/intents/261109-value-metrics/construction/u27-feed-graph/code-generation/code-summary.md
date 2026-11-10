# 코드 요약 — u27-feed-graph

> 승인된 13단계 계획을 그대로 구현했다. 아래 "계획과의 편차"에 적은 것 말고는 계획·설계와 같다.
> 측정값은 모두 이 기계에서 실제로 돌려서 얻었다. 시험 데이터는 전부 지어낸 값이다(NFR4.271).

## 바꾼 파일

| 파일 | 성격 | 변경 |
|---|---|---|
| `src/web/u4-decisions-time/feed/feed-groups.ts` (신설) | 순수 | `buildFeedLines`(기본 제외 → (kind, stage, unit, personKey) 연속 2건 이상 묶음, A·R·D 비묶음, 1회 훑기), `sameRun`, `isGroupable`, `lineEvents`, `lineShown`(≥1 멤버 통과), `lineIndexOf`(표시 줄 순번). 빈 목록·`null`·`undefined`·null 키에서 던지지 않음 |
| `src/web/u4-decisions-time/feed/FeedGroupRow.tsx` (신설) | 화면 | 묶음 한 줄: `▸` + 종류 배지(답변 기록은 `u4.kind.answer-record` 문구) + `{count}건` + `— 단계명`. 네이티브 `button` + `aria-expanded` + `aria-controls`(멤버 영역은 항상 존재, 펼칠 때만 줄을 그림) |
| `src/web/u4-decisions-time/feed/DecisionFeed.tsx` | 화면 | 묶음 계산 memo는 `detail.events`에만 의존, 필터 memo는 그 위에서 줄 단위 표시 판정. 개별 줄 렌더를 `row()`로 묶어 단독 줄과 묶음 멤버가 같은 줄을 씀(testid·id·BR30.3 그대로). 묶음 펼침 상태 키 `group:<첫 eventId>`, `?event=` 대상을 담은 묶음은 펼침으로 시작, 대상 위치·더 보기 셈은 표시 줄 기준 |
| `src/web/u4-decisions-time/graph/label-visibility.ts` (신설) | 순수 | `labelWidth`(라틴 0.6em, 그 밖 1em), `labelVisibility(xs, names, {fontSize, gap})` 왼쪽부터 탐욕, 마지막으로 **보인** 라벨 기준 판정, 여유 `LABEL_GAP = 8` |
| `src/web/u4-decisions-time/graph/DecisionGraph.tsx` | 화면 | `BOUNDARY_CHAR`·`boundaryText`(room 잘림)·경계 `<g role="img">`·`<title>` 은퇴. 점선은 별도 `aria-hidden` 선, 라벨 레이어 = `role="group"`(안내 문구) 아래 경계마다 `role="button"` 히트 영역(투명 `rect`, 보이면 전체 이름 `text`). roving tabindex(경계 시각 `t`로 기억 → 범위 밖이면 첫 경계), ←→ 이동, Enter/Space 툴팁 열기, Esc 닫기, 줌 단축키는 처리하지 않음. 툴팁은 그래프 위 HTML 겹침 층(`role="tooltip"`, `aria-describedby`), 범위가 바뀌면(`go()`) 닫힘. 라벨 계산은 `applyRange` 밖 별도 `useMemo([layout, t])` |
| `src/web/u4-decisions-time/messages.ts` | 화면 | 추가: `u4.graph.labels`(ko "단계 라벨, 좌우 화살표로 이동" / en "Stage labels, move with the left and right arrow keys"), `u4.feed.groupCount`(ko "{count}건" / en "{count} entries"). 은퇴: `u4.graph.boundary`(role=img 이름이었음) |
| `src/web/u4-decisions-time/u4.css` | 화면 | `.u4-graph-canvas { position: relative }`, `.u4-feed-group` 위아래 여백, `.u4-feed-group-rows` 들여쓰기. **새 색 참조 없음** |
| `vitest.config.ts` | 품질 | server include `tests/u27-feed-graph/web/**/*.test.ts`, web include `tests/u27-feed-graph/web/**/*.test.tsx`, PATH_TARGETS 2곳 기존 형식(`['<경로>', ['u27-feed-graph']]`, 95% 일괄) 등재 → 39 → **41곳** |

서버·API·계약·다른 화면·visual-kit 변경 없음(BR253.1, NFR11.271). 새 의존 없음(`package.json`·`package-lock.json` 그대로, NFR10.271). 새 `dangerouslySetInnerHTML` 없음. 기록 글자는 모두 React 글자 자식이나 속성 값으로만 그린다(NFR2.271). 그래프 쪽 색 참조는 기존 `var(--atlas-g-neutral)` 하나뿐이고, 툴팁·묶음 토글은 기존 클래스(`.u4-gantt-tooltip`·`.u4-gantt-group-toggle`)를 다시 써서 새 색 값을 더하지 않았다.

## 구현 결정

1. **묶음 = 필터 전 판정**(BR251.1, NFR1.271): 기본 제외(question·awaiting-approval)도 순수 함수 안에서 적용한다. 제외한 이벤트는 피드 줄이 아니므로 묶음을 끊지 않는다. 그 대신 "사람 결정만" 범위에서 숨는 RV 같은 이벤트는 피드 줄이라서 묶음을 끊는다(R-03 의도, 시험 예시 포함).
2. **필터는 줄 단위**(BR251.3): `lineShown`에 기존 판정식을 그대로 넘긴다. 범위·선택·종류·사람 판정은 기존 식과 같다. 묶음 키에 사람·종류·단계·단위가 모두 있으므로 묶음 안에서는 판정 결과가 늘 같고, 펼치면 묶음 전체 줄이 나온다.
3. **펼침 상태 키 충돌 방지**: 묶음 키가 첫 이벤트의 eventId라서 그 이벤트 줄의 펼침 키와 같다. 그래서 `toggled` 맵 하나에 `group:` 접두어를 붙여 둘을 구분했다.
4. **툴팁 계층**(frontend-components의 "코드 계획이 확정"): SVG 안에 그리지 않고, 기존 간트 바 툴팁과 같은 HTML 툴팁(`.u4-gantt-tooltip`, 오른쪽 55% 너머는 `-end`)을 그래프 위에 겹쳐 놓았다. 포커스·호버로 열고 Esc로 닫는 방식이 간트 바와 같고, 라이트·다크 색은 이미 axe 검사를 통과한 쌍이다.
5. **히트 영역**: 보이는 라벨은 `LABEL_OFFSET + 추정 폭`, 숨긴 라벨은 경계 중심 8단위 폭. 숨긴 라벨이 DOM에서 뒤에 오므로 앞 라벨 영역보다 위에 놓여 호버가 닿는다(e2e로 확인).
6. **글자 폭 추정과 CI 글꼴**: 앱 글꼴 Open Sans가 `@cloudscape-design/global-styles`에 woff2 data URL로 묶여 있어 라틴 글자는 OS와 상관없이 같은 글꼴로 그려진다. 실제 getBBox 폭은 추정(0.6em)의 **최대 0.889배**였고(ko·en, 첫 화면·확대), 여기에 여유 8단위가 더해진다. 그래서 CI Linux에서도 교차가 생기지 않는다고 판단했다. 한글은 1em으로 셌다. 단, e2e의 ko·en 측정 대상은 같은 라틴 슬러그다(`stageText`가 단계 슬러그를 그대로 돌려주므로 두 언어의 라벨 글자가 같다). 한글 라벨 경로(`u4.noStage`의 "(단계 없음)" 등)는 단위 시험의 추정 검사(`label-visibility.test.ts`, `graph-labels.test.tsx`)로만 덮이고, 실제 글꼴 getBBox로는 재지 않았다(검토 R-03).
7. **지연 로드는 하지 않음**: 진입 묶음 몫이 +1,227B로 +1,500B 안이라 라벨 툴팁 계층을 떼어 낼 필요가 없었다.

## 실측값

- **단위 범위 실행**
  - `npx vitest run --project server tests/u27-feed-graph` → 2파일 · **23개 통과**(feed-groups 15 + label-visibility 8)
  - `npx vitest run --project web tests/u27-feed-graph` → 3파일 · **20개 통과**(feed-group-row 8 + decision-feed-groups 6 + graph-labels 6)
  - `npx playwright test tests/e2e/u27-feed-graph` → **6개 통과**(묶음 접힘/펼침·키보드·?event= 묶음 열림, getBBox ko·en 각 1, 라벨 그룹 키보드·호버, axe 라이트·다크 + CSP, 시연 장면)
- **순수 2파일 커버리지**(U27 범위 실행 `npx vitest run tests/u27-feed-graph --coverage`): `feed/feed-groups.ts`와 `graph/label-visibility.ts` 둘 다 **줄·분기·함수·문장 100%**. 경로 기준 95%를 충족한다. 범위 실행에서 전체 80% 임계값이 다른 단위 소스 때문에 미달로 나오는 것은 시험 안내대로 실패가 아니다. 전체 실행에서도 두 파일 모두 100%였고, `FeedGroupRow.tsx`도 100%였다.
- **getBBox 교차 검사**(1280px, 큰 시험 인텐트 15단계): ko·en 모두 첫 화면 숨김 9 · 보임 6, 확대 뒤 보임 5. 보이는 라벨끼리 교차 **0건**, '…' 0건. 실제/추정 폭 최대 0.889.
- **axe**: 묶음을 펼친 상태와 라벨 툴팁을 연 상태에서 라이트·다크 모두 **위반 0건**(등급 무관). CSP 위반 0건, `watchProblems` 0건(chromium 채널).
- **진입 묶음**: **704,947B** / 한도 709,610B. 직전 703,720B보다 **+1,227B**로 U27 몫 +1,500B 이하다. 남은 여유는 4,663B.
- **`npm run verify` — exit 0**(1회 실행). 린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지(전체 줄 **96.89%**, PATH_TARGETS 41곳 충족), 끝-끝 **144개 전부 통과**(직전 138 + 이 단위 6), 묶음 크기 검사를 모두 통과했다. 같은 상태에서 vitest만 다시 돌린 결과는 **329파일 · 2,002개 전부 통과**다.
- 기존 graph-perf(`applyRange` 중앙값 한도)는 손대지 않은 측정 구간 그대로 verify에서 통과했다(NFR1.273).
- 참고: 검증 전에 server·web 두 프로젝트를 커버리지 없이 함께 돌렸을 때, 이 단위와 무관한 시험 2건이 5초 제한을 넘었다(`tests/u18-metric-cards-dashboard/server/lint-rule.test.ts`, `tests/u4-decisions-time/web/outputs.test.tsx`). 둘 다 단독 실행과 verify 실행에서는 통과했다. 한도는 바꾸지 않았다.

## 피드 fixture 점검 (Step 10 — 같은 키 연속 2건 이상 여부)

| 시험 | 같은 (kind, stage, unit, personKey) 연속 2건+ | 조치 |
|---|---|---|
| `tests/u4-decisions-time/web/detail.test.tsx` | **있음** — `per-question-summary.md`의 Q1~Q3 답변(같은 사람·user-stories) | 아래 갱신 |
| `tests/u11-intent-detail/web/feed-default.test.tsx` | 없음(A·R·a·자동 A·RV 각 1) | 변경 없음, 녹색 |
| `tests/u11-intent-detail/web/detail-tabs.test.tsx` | 대상 줄은 승인(A, 비묶음) | 변경 없음, 녹색 |
| `tests/u14-polish-fixes/web/kind-badge.test.tsx` | 없음(A, Park의 a 1건) | 변경 없음, 녹색 |
| e2e `decisions.spec.ts`·`detail-tabs.spec.ts`·`polish.spec.ts`(피드 부분) | 시연 데이터. 확인 대상이 R·A 단독 줄과 `u4-feed-head` 첫 줄이라 영향 없음 | 피드 부분 변경 없음, 녹색. 그래프 Tab 경로만 아래 갱신 |

## 기존 시험 기대값 갱신과 이유 (단언 수는 줄이지 않음)

| 시험 | 이유 | 이전 → 이후 |
|---|---|---|
| `tests/u11-intent-detail/web/graph-a11y.test.tsx` "draws a stage boundary per run start…" | BR252.1~252.3, FD 검토 R-05: 붐비는 이름을 '…'로 자르지 않고 숨기며, `<title>`·role=img를 은퇴하고 히트 영역 이름은 단계명 그대로 쓴다 | 단언 4개(+getByText) → **6개**(+getByText): 경계 3개 / 첫 라벨 전체 이름 `intent-capture` / 붐빈 라벨 `data-visible="false"`(잘림 '…' 단언을 대체) / `<title>` 없음(전체 이름 title 단언을 대체) / `aria-label` = 단계명(`단계 시작: …`을 대체) / `role="button"` 추가. 제목·머리 주석도 새 규칙으로 바꿨다 |
| `tests/u4-decisions-time/web/detail.test.tsx` "shows a recorded <script> answer as text only" | BR251.1: Q1~Q3 답변이 한 묶음으로 접혀서, 묶음을 먼저 연 뒤 같은 줄을 확인한다 | 단언 2개 → **3개**(`openGroups()` > 0 추가). `<script>`를 글자로만 그린다는 확인 내용은 그대로다. 헬퍼 `openGroups` 추가 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 이 단위가 PATH_TARGETS 2곳을 더했다 | 전체 실행 기대 39 → **41곳**(단언 수 같음) + U27 범위 실행 시험 1개(단언 6개) 추가. 머리 주석·이유 주석을 기록했다 |
| e2e `tests/e2e/u4-decisions-time/decisions.spec.ts` "moves between graph points with Tab…" | BR252.4: 그래프 그림 안의 첫 Tab 정지점이 라벨 그룹이 되었고, 한 번 더 Tab하면 점 영역이다 | 점 영역 확인은 그대로 두고, "첫 정지점 = `u4-graph-boundary`" 단언 1개 + Tab 1회를 추가했다 |
| e2e `tests/e2e/u11-intent-detail/detail-tabs.spec.ts` "works the tabs, the Gantt and the graph with the keyboard only" | 같은 이유 | `tabTo(page, 'u4-graph-svg')` 두 곳을 헬퍼 `tabToMarks`로 바꿨다. 헬퍼는 라벨 그룹 단언 1개 + Tab 1회로 이루어진다. 클러스터·점·상세·미니맵 확인은 그대로다 |

모두 기대값·경로만 바꿨고, 기존 단언을 지우거나 약하게 하지 않았다(BR253.2, NFR7.271).

## 계획과의 편차

1. **PATH_TARGETS 수**: 계획에는 "34→36 등"이라고 적혀 있었지만, 지금 파일의 실제 값은 39곳(U23이 5곳 추가)이다. 그래서 **39 → 41**로 갱신했다. 등재 형식과 기준(95%, 소유 u27)은 계획과 같다.
2. **`u4.css` 변경**: 계획의 Touches 목록에 없던 파일이다. 툴팁 겹침 층의 위치 기준(`position: relative`)과 묶음 줄 여백·들여쓰기를 위해 web-u4 안의 기존 CSS에 규칙 3개를 더했다. 색 값은 없다.
3. **메시지 키 은퇴**: role=img 이름으로만 쓰이던 `u4.graph.boundary`(ko·en)를 지웠다. 히트 영역 이름은 설계대로 단계명 그대로다. ko·en 키 집합 일치 시험(`tests/u4-decisions-time/web/i18n.test.ts`)은 녹색이다.
4. **e2e 키보드 경로 갱신**: 계획 Step 10에서 e2e `decisions.spec.ts`·`detail-tabs.spec.ts`는 피드 영향 확인 대상이었다. 실제로 갱신이 필요했던 것은 피드가 아니라 그래프 Tab 경로(라벨 그룹 정지점 추가)였다. 위 표에 이유를 적었다.
5. **e2e 시험 데이터**: big-intent를 graph-zoom과 같은 임시 작업 공간 방식으로 썼지만, 사람 매핑 PUT은 하지 않았다. 묶음 키와 라벨 판정에 매핑이 필요 없어서 앱 데이터 상태를 덜 바꾸는 쪽을 골랐다. 각 시험 앞뒤로 샘플 모드·출처 0개로 되돌린다(u26 선례).
6. **작업 절차**: 계획 체크박스 갱신 한 번(Step 2·3)에 셸 `sed -i`를 썼다. 지시는 파일 도구만 쓰라는 것이었다. 바뀐 내용은 그 두 체크박스뿐이고, 그 뒤로는 Edit 도구만 썼다.

## 검토 반영 (자문 검토 READY 뒤 Minor 3건)

1. **R-01 (고침)**: 라벨 Y에 키보드 포커스가 있을 때 라벨 X에 마우스를 올렸다 떼면, Y의 툴팁과 `aria-describedby`가 사라지는 문제가 있었다(BR252.3). 이제 `DecisionGraph.tsx`의 `onMouseLeave`는 `document.activeElement`가 라벨이면 그 라벨의 경계 시각으로 `tip`을 되돌리고, 포커스된 라벨이 없을 때만 닫는다. `graph-labels.test.tsx`에 이 순서를 확인하는 시험 1개(단언 4개)를 더했다. 기존 툴팁 시험은 `fireEvent.blur`를 실제 `blur()`로 바꿨다. `fireEvent.blur`는 포커스를 그대로 두기 때문에, "포커스된 라벨 없음 → 닫힘" 경로를 계속 확인하려면 실제 blur가 필요하다. 단언 수는 그대로다. `npx vitest run --project web tests/u27-feed-graph` → 3파일 **21개 통과**(graph-labels 6 → 7).
2. **R-02 (기록)**: `layout.ts`의 `Boundary.room` 필드는 이제 읽는 곳이 없다. 은퇴한 소비자(`boundaryText`)의 잔재이고, `layout.ts`는 U11 소유라 이번 범위 밖이다. `tests/u11-intent-detail/server/layout-range.test.ts`가 아직 값을 확인하므로 남겨 두었다. 다음 그래프 작업에서 제거할 후보다.
3. **R-03 (기록)**: 구현 결정 6항에 적었다. e2e getBBox의 ko·en 대상은 같은 라틴 슬러그이고, 한글 라벨 경로는 단위 시험의 추정 검사로만 덮인다.

R-01 반영 뒤에는 `npm run verify`를 다시 돌리지 않았다(조정자 지시 — 화면 한 처리기와 그 단위 시험만 바뀜). 위 실측값의 verify 결과는 반영 전 실행이다.

## Assumptions & Open Questions

- 없음.
