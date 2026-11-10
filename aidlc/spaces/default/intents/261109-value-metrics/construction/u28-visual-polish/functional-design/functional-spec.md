# 기능 명세 — u28-visual-polish

> 입력: `inception/units-generation/unit-of-work.md`(U28), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`(FR9·FR10.1), `inception/domain-design/components.md`(visual-kit·web-u5), `inception/contract-design/contract-summary.md`(C43), `inception/refined-mockups/{mockups,design-system-mapping}.md`, 이 단위의 `rules.md`(BR261~263)·`frontend-components.md`·`functional-design-questions.md`(Q1 A·Q2 A·Q3 B).
>
> 이 단위가 구현하는 스토리(`inception/user-stories/stories.md`): **US9.1**(의미 고정 색의 화면 간 통일), **US9.2**(인접 도넛 팔레트 분리), **US10.1**(빈 상태 규격 — US10.1의 부품 쪽은 U22가 만들었고 이 단위가 화면에 적용).

## 1. 범위와 화면 훑기에서 나온 사실

- **의미 고정 색(US9.1)**: 결정 종류·페이즈·플러그인 단계는 U10·U17 이후 이미 공용 색 목록(`colors.ts` — 의미마다 `--atlas-g-*` 하나, 값은 설치된 Cloudscape 토큰과 같음을 기존 시험이 확인)을 `semanticColor()`로만 쓴다. 단위 정의는 "화면별 로컬 색 참조를 치환"한다고 적었지만 훑기 결과 이 세 의미의 로컬 참조는 없었다. 그래서 이 단위는 색을 바꾸지 않고 **합격 기준(AC9.1.1)을 시험으로 고정**한다(Q1 A — 설계 변경 아님, 범위 확인).
- **도넛(US9.2)**: 모델·에이전트 도넛과 비용 표 막대가 같은 9색(`modelAgentColor`)을 같은 순서로 쓴다 → 에이전트 쪽을 전용 색으로(Q2 A — 색 수는 NFR 요구 Q1 A로 8색 확정: 눈으로 구분되는 9색이 지금 테마에 없음).
- **빈 상태(US10.1)**: 약 40곳 중 필수 3자리 + 자주 보는 표 8곳 = 11곳에 U22 `EmptyStateKit`을 적용한다(Q3 B). U22 부품은 아직 어디서도 쓰이지 않아 이 단위가 처음 진입 묶음에 넣는다.

## 2. 흐름

### 2.1 비용 화면의 색

1. 비용 화면이 요약(`/cost/summary`)의 모델별·에이전트별 행을 받는다(기존).
2. 비용 표의 막대와 도넛은 같은 색 규칙 하나를 "어느 쪽(모델/에이전트)" 인자와 함께 부른다(BR262.2): 금액 있는 줄 순서대로 그 쪽 팔레트의 색 수만큼(모델 1~9위, 에이전트 1~8위) 그 색, 그 뒤 순위·금액 없는 줄은 중립색("기타").
3. 모델 쪽은 지금 색 그대로, 에이전트 쪽은 새 `agent` 범위 8색(BR262.1 — NFR 요구 Q1 A·Q2 A: 토큰은 NFR3.282, 모델 색·서로·고정 의미 색과 ΔE ≥ 10, 앱의 다른 변수와 값 겹침 없음).
4. 범례·표의 이름 글자는 그대로라 색만으로 구분하지 않는다.

### 2.2 빈 상태

1. 표나 목록이 비면 그 자리의 빈 상태 슬롯에 지연 경계를 그린다. 지연 묶음 `empty-states`(EmptyStateKit + 열한 곳의 새 문구 — BR263.3)가 오기 전에는 **지금 빈 문구 한 줄을 그대로** 보이고, 오면 `EmptyStateKit`(제목 + 한 줄 설명, 해당 시 행동 버튼, 긍정이면 ✓ 톤)으로 바뀐다. 묶음 적재가 실패하면 지금 문구 한 줄이 남는다(빈 상태는 보조 표현이라 재시도 없음).
2. 기존 빈 상태의 test id는 부품을 감싼 요소에 그대로 둔다(BR263.4).
3. 인텐트 목록의 [필터 지우기]처럼 그 자리에 이미 있던 행동은 부품의 행동 버튼(`empty-state-action`)으로 옮긴다 — 새 버튼은 만들지 않는다. 옛 id `u3-intent-clear`를 찾던 시험은 감싸는 id 안의 `empty-state-action`을 찾도록 바꾸고 이유를 남긴다. 지연 묶음이 오기 전의 대체 문구 줄에도 그 행동 버튼은 지금처럼 남는다.

## 3. 빈 상태 열한 곳

| # | 자리 | 화면 파일 | 제목 | 새 설명 (ko / en) | 긍정 | 행동 |
|---|---|---|---|---|---|---|
| 필수 1 | 사람 — 미확인 클론 | `u3-hierarchy-people/PeoplePage.tsx`(UnresolvedTable) | 새: "모든 클론이 사람과 연결됐습니다" / "Every clone is linked to a person" | "새 클론이 생기면 여기에 나타납니다" / "New clones appear here when they show up" | ✓ | 없음 |
| 필수 2 | 사람 — 묶을 만한 사람 | `u3-hierarchy-people/PeoplePage.tsx`(제안 표) | 새: "묶을 후보가 없습니다" / "No people to merge" | "같은 사람으로 보이는 항목이 생기면 제안합니다" / "We suggest a merge when two entries look like the same person" | — | 없음 |
| 필수 3 | 조직 탐색 첫 화면(두 자리) | `u1-walking-skeleton/ExplorerPage.tsx`, `ExplorerDetailPanel.tsx` | 새: "조직을 골라 시작하세요" / "Pick an organization to start" | "왼쪽 트리에서 조직이나 프로젝트를 고르면 상세가 보입니다" / "Choose an organization or project in the tree to see its details" | — | 없음 |
| 1 | 설정 — 출처 목록 | `u2-ingestion/SettingsPage.tsx` | 기존 `u2.settings.sources.empty` | "위에서 AI-DLC 워크스페이스 폴더를 더하면 기록을 읽기 시작합니다" / "Add an AI-DLC workspace folder above to start reading its records" | — | 없음 |
| 2 | 인텐트 목록 | `u3-hierarchy-people/IntentListPage.tsx` | 기존 `u3.intents.empty` | "필터를 바꾸거나 지우면 다시 보입니다" / "Change or clear the filters to see intents again" | — | 기존 [필터 지우기] |
| 3 | 사람 목록 | `u3-hierarchy-people/PeoplePage.tsx`(PeopleTable) | 새: "아직 사람이 없습니다" / "No people yet" (지금 "—") | "기록에 Git 작성자가 모이면 여기에 보입니다" / "People appear here once the records have Git authors" | — | 없음 |
| 4 | 의사결정 피드 | `u4-decisions-time/feed/DecisionFeed.tsx` | 기존 `u4.feed.empty` | "필터를 바꾸거나, 단계가 진행되어 결정이 쌓이면 여기에 보입니다" / "Change the filters, or decisions collect here as the stages run" | — | 없음 |
| 5 | 결정 찾기 | `u4-decisions-time/DecisionSearchPage.tsx` | 기존 `u4.search.empty` | "검색어나 기간을 바꿔 보세요" / "Try other words or another period" | — | 없음 |
| 6 | 추적 목록 | `u9-traceability/TraceListPage.tsx` | 기존 `u9.list.empty` | "출처를 더하거나 다른 조직을 고르면 인텐트가 보입니다" / "Add a source or pick another organization to see intents" | — | 없음 |
| 7 | 비용 표 | `u5-cost/CostTable.tsx` | 기존 `u5.table.empty` | "기간을 넓히거나 다른 범위를 골라 보세요" / "Try a longer period or another scope" | — | 없음 |
| 8 | 팀 상세 인텐트 목록 | `u3-hierarchy-people/SpaceDetailPage.tsx` | 기존 `u3.space.empty` | "이 팀의 첫 인텐트가 기록되면 여기에 보입니다" / "This team's first intent appears here once it is recorded" | — | 없음 |

- 순서 1~8은 묶음 몫을 넘을 때 뒤에서부터 빼는 순서다(BR263.3). 필수 3자리는 빼지 않는다.
- 새 문구(제목·설명)는 지연 묶음 `empty-states`의 문구 표에 화면 접두사 그대로 둔다(BR263.3·263.4). 기존 빈 문구 키는 대체 문구로 진입에 그대로 남는다. 정확한 키 이름은 코드 계획.

## 4. 상태

| 화면 | 불러오는 중 | 오류 | 빈 |
|---|---|---|---|
| 열한 곳 | 기존 그대로(각 화면의 로딩 표시) | 기존 그대로(빈 상태와 다름 — 실패를 "비어 있음"으로 보이지 않는다) | `EmptyStateKit` |
| 비용 도넛·막대 | 기존 | 기존 | 기존 "나눠 볼 비용이 없습니다"(이 단위는 바꾸지 않음) |

## 5. 범위 밖으로 남기는 것 (Build and Test가 미룬 항목에 옮김 — BR261.3)

| 항목 | 자리 | 비고 |
|---|---|---|
| 그래프 사람 레인 8색 | `u4-decisions-time/graph/GraphParts.tsx` `PERSON_COLORS`·`GREY` | 지금 Cloudscape 토큰과 다른 값 포함(예: `#0972d3`) — 승격하면 보이는 색이 바뀜. **값 겹침(설계 검토)**: 둘째 색 `#c33d69`는 인셉션 페이즈 색(phase.inception 라이트)과 같다 — 그래프의 사람 레인 하나가 간트의 인셉션과 같은 색("같은 색, 다른 뜻"). BR261.1 시험의 허용 목록 1번 |
| 설정 스위치 배경 | `u2-ingestion/u2.css`(스위치 켜짐 배경 `#2ea597`) | **값 겹침(설계 검토)**: 컨스트럭션 페이즈 색(phase.construction 라이트)과 같다. BR261.1 시험의 허용 목록 2번 |
| (해소됨) 에이전트 색 ↔ 다른 고정 의미 색 근접 | `visual-kit/colors.ts` agent 범위 | NFR 설계 Q1 A에서 받아들였던 근접 쌍(라이트 기준 26번 ↔ kind.a 3.75 등)은 NFR 요구 Q2 A로 없어졌다. 조합을 다시 고르면서 모든 고정 의미 색과 ΔE ≥ 10을 조건으로 더했기 때문이다(실측 최소 10.88). **미룬 항목으로 옮기지 않는다** |
| 모델 4번 색 ↔ 상태 색 값 겹침(다크) | `visual-kit/colors.ts` 모델 범위 | 기존 값 겹침(NFR 설계 검토에서 찾음). 모델 4번 색 `colorChartsPaletteCategorical10` 다크 `#f89256` = `colorChartsStatusMedium` 다크(`trace.unknown` 등). 모델 색은 이 단위에서 바꾸지 않는다(NFR7.281). 넓힌 U10 겹침 시험은 plugin·agent 범위만 본다 |
| 인텐트 목록의 "쪽 범위 밖" 상태 | `u3-hierarchy-people/IntentListPage.tsx`(`u3-intent-beyond`, [1쪽으로]) | 데이터가 비어 있음이 아니라 쪽 번호 문제 — 빈 상태 부품으로 바꾸지 않음 |
| 보고 품질 탭 세 계열 | `u8-reports-analytics/QualityTab.tsx` | 리뷰·NOT-READY·지적 — 상태 색 범위와 겹칠 수 있음 |
| 비용 막대 색 | `u5-cost/format.ts` | 막대·배경 라이트/다크 직접 값 |
| 화면 틀 색 | `app-shell/top-bar.css`, `u7-demo/{u7.css,highlight.ts}`, `u2-ingestion/u2.css`, `u4-decisions-time/u4.css`, `u8-reports-analytics/export/render.ts` | 데이터 의미가 아닌 틀·강조 색 |
| 나머지 빈 상태 약 27곳 | 결정 그래프·간트·타임라인·산출물, 보고 탭(병목·품질·조직·규칙·확산·히트맵), 비용 막대·도넛·일별, 거버넌스(문서·카탈로그·상태·버전), 조직 배정, 프로젝트 상세, 검색 상자, 걸어 다니는 골격 목록 등 | 같은 부품으로 옮길 다음 후보 |

## 6. 규칙 요약 (파생 보기 — 원천은 rules.md)

| 묶음 | 규칙 | 요지 |
|---|---|---|
| 의미 고정 색 | BR261.1~261.3 | 의미마다 변수 하나·화면은 그 변수로만(참조 판정 + 값 판정·허용 목록), 보이는 색 불변, 범위 밖 목록 |
| 도넛 팔레트 | BR262.1~262.3 | 에이전트 전용 8색(대비 3:1·모델 색과 ΔE ≥ 10·서로 ΔE ≥ 10·고정 의미 색과 ΔE ≥ 10·값 겹침 없음), 9위 이후 기타, 도넛·막대 한 규칙, 기존 색 시험을 agent 범위까지 |
| 빈 상태 | BR263.1~263.4 | 필수 3자리 + 8곳, 기존 문구 = 제목, 지연 묶음 `empty-states`(오기 전엔 지금 문구), 그래도 넘으면 재배분·묻기, ko·en·test id 유지 |

## 7. 기존 시험과의 관계 (NFR7)

- 빈 상태 열한 곳의 기존 시험은 같은 test id로 요소를 찾고, 기대 문구가 바뀐 곳(필수 3자리·사람 목록)은 새 제목·설명을 확인하는 단언으로 바꾼다 — 단언 수 유지, 이유 기록.
- 비용 화면 시험 중 에이전트 쪽 색(`--atlas-g-model-*`를 기대하던 단언)은 `--atlas-g-agent-*`로 바꾼다. 모델 쪽 단언은 그대로.
- U10 색 목록 시험(행 수·한 토큰 한 범위·테마 값·CSS 일치·대비)은 새 `agent` 범위까지 같은 기준으로 통과해야 한다 — 기대 행 수 등 숫자가 바뀌면 이유 기록.

## Assumptions & Open Questions

- [assumption] 사람 목록의 "—"는 빈 상태가 아니라 자리표시로 쓰여 왔다 — 여기에 제목을 새로 두는 것은 기존 뜻(사람이 없음)을 글로 바꾸는 것이라 NFR7의 "숫자의 의미·계산 불변"과 충돌하지 않는다.
