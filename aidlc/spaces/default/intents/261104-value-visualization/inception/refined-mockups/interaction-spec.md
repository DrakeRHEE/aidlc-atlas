# 상호작용 명세 — 시각화 개선 인텐트

> 입력: `mockups.md`, `design-system-mapping.md`, `inception/user-stories/stories.md`, `.claude/knowledge/aidlc-design-agent/component-spec-template.md`(형식). 부품마다 템플릿의 표를 쓰되, 이 앱은 데스크톱 브라우저 중심이라 반응형은 `mockups.md` 7절 하나로 모으고 부품별로는 다른 점만 적는다.
>
> 키보드 공통 규칙: 직접 그리는 SVG의 **그림 영역 하나에 Tab 정지 하나**다(트리, 간트 막대 영역, 그래프 점 영역, 히트맵). 그림 옆의 HTML 버튼(간트 펼침, 그래프 버튼 줄)과 미니맵 손잡이는 각자 Tab 정지다. 그림 영역 안에서는 방향키로 옮긴다(roving tabindex: 지금 고른 요소만 `tabindex="0"`, 나머지 `-1`). 역할은 트리 `tree`, 히트맵 `grid`, 간트 막대 `list`, 그래프 점 영역 `group` 안의 `button`들이다. WAI-ARIA APG의 "합성 위젯 안 포커스 관리"대로 roving tabindex를 쓰고, 방향키 안내는 영역 이름에 넣는다("의사결정 그래프, 방향키로 이동"). 툴팁·상세를 닫으면 포커스는 그것을 연 요소로 돌아간다.

## 키보드 한눈에 보기

| 부품 | Tab 정지 | 안에서 이동 | 열기 | 닫기·되돌아감 |
|---|---|---|---|---|
| 스파크라인 | 0(SVG는 정지 없음) | — | 영역 아래 [표로 보기] 하나(Enter) | 표 접기 → 버튼 |
| 반원 게이지 | 0 | — | — | — |
| 추적 트리 | 1 | ↑↓ 줄, → 펼침/첫 자식, ← 접음/부모, Home·End | Enter·Space 펼침/접음 | — |
| 간트 | 줄 머리 펼침 버튼마다 1 + 막대 영역 1 | 막대 영역 안 ↑↓ 줄, ←→ 같은 줄의 앞·뒤 막대 | 포커스가 막대에 닿으면 툴팁 바로 열림 | Esc 또는 포커스 떠남 → 툴팁 닫힘(포커스 그대로) |
| 의사결정 그래프 | 버튼 줄 다섯 + 그래프 1 + 미니맵 손잡이 2 | 그래프 안 ←→ 같은 레인 앞·뒤, ↑↓ 위·아래 레인 가장 가까운 시각, Home·End | Enter·Space: 점 → 상세, 묶음 → 그 구간 확대 | 상세 Esc → 그 점. 확대 뒤 → 머리 글자 |
| 히트맵 | 1 | ←→ 시, ↑↓ 요일, Home·End 그 요일 0시·23시 | — (칸 이름이 값) | — |

## HeroMetricCard (히어로 숫자 카드)

| Field | Value |
|---|---|
| Component | HeroMetricCard |
| Description | 라벨·큰 숫자·보조 글자·스파크라인·뜻 한 줄 |
| Category | display |

| State | Description | Trigger |
|---|---|---|
| default | 값과 8개 점 | 응답 |
| partial-gap | 빈 주는 점 없음, 선 끊김 | 그 주 분모 0 |
| loading | 숫자 자리 spinner(Could: 스켈레톤) | 요청 중 |
| empty | `—` + 지표별 이유, 스파크라인 없음 | 8주 모두 분모 0 |
| no-cost | "비용 정보 없음" + U5 문구, 스파크라인 없음 | 비용 기록 0건(비용 카드만) |
| zero-cost | "$0.00" + 평평한 선 | 기록은 있으나 8주 합 0(비용 카드만) |
| error | 카드 하나만 "불러오지 못함" | 요청 실패 |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| label | string | yes | — | 예 "사람 차례" |
| value | string \| null | yes | — | 표시용 글자(null이면 `—`) |
| secondary | string | yes | — | 보조 글자 |
| meaning | string | yes | — | 뜻 한 줄 |
| points | (number \| null)[] | yes | — | 8주, null은 빈 점 |
| currentWeekPartial | boolean | no | true | 마지막 점을 속 빈 점으로 |
| status | 'ready' \| 'loading' \| 'error' \| 'no-cost' | no | 'ready' | 데이터로 알 수 없는 상태(불러오는 중, 불러오지 못함, 비용 정보 없음). empty·zero-cost·partial-gap은 value·points에서 유도(U10 코드 생성에서 더함, C25 더하는 변경) |

| Requirement | Implementation |
|---|---|
| ARIA role | 카드 `region` + `aria-labelledby`(라벨), 스파크라인 `img` + `aria-label`("최근 8주: 10월 2주 18%, 10월 3주 기록 없음, …, 이번 주 진행 중 22%") |
| Keyboard interaction | 카드 안 정지 없음. 영역 아래 [표로 보기] 하나가 네 지표 표를 펼침 |
| Contrast ratio | 글자 4.5:1, 선·점 3:1 |
| Screen reader | 큰 숫자와 보조 글자를 한 문장으로 읽힘 |
| Focus management | 표 펼침 뒤 포커스는 표 제목 |

## TraceGauge (반원 게이지)

| State | Description | Trigger |
|---|---|---|
| default | 채움 비율 + "21 / 24" | 값 있음 |
| empty | "판정 대상 없음" | m = 0 |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| title | string | yes | — | "상위 FR" 등 |
| numerator | number | yes | — | |
| denominator | number | yes | — | |
| caption | string | yes | — | "코드·시험 연결" / "시험 판정" |

| Requirement | Implementation |
|---|---|
| ARIA role | `role="meter"`, `aria-labelledby`=제목 글자 id(예 "상위 FR"), `aria-valuemin="0"`, `aria-valuemax`=m, `aria-valuenow`=n, `aria-valuetext`="7개 중 6개 코드·시험 연결". m = 0이면 meter 대신 글자만 |
| Keyboard interaction | 포커스 대상 아님(정보만) |
| Contrast ratio | 채움 3:1, 빈 칸 테두리 3:1 |

## TraceTree (추적 트리)

| State | Description | Trigger |
|---|---|---|
| default | 상위 줄만, 모두 접힘 | 탭 열림 |
| expanded | 자식 표시(200개 넘으면 100개 + [더 보기]) | Enter·Space·클릭·→ |
| empty | "추적 정보 없음 — …" | 추적 기록 없음 |
| row states | 이어짐·일부·끊김·판정할 수 없음·진행 중·미룸·해당 없음·알 수 없음·단위 폴더 없음 | `mockups.md` 2.5.1 |
| read-problems | 경고 상자 + [자세히] | 읽기 문제 ≥ 1(`mockups.md` 2.5.2) |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| roots | TraceNode[] | yes | — | 상위 FR·NFR + 끝 묶음 셋 |
| pageSize | number | no | 100 | [더 보기] 단위 |

| Requirement | Implementation |
|---|---|
| ARIA role | `tree`(`aria-label`="추적 트리") / `treeitem`(`aria-expanded`는 자식 있는 줄만, `aria-level`, `aria-setsize`, `aria-posinset`) / 자식 묶음 `group` |
| Keyboard interaction | `mockups.md`·위 표. Tab 정지 하나. [더 보기]는 트리 안 마지막 `treeitem`으로 두어 ↓로 닿고 Enter로 누름 |
| Label | 줄 글자 = ID + 이름 + 상태 글자(기호는 `aria-hidden`) |
| Screen reader | 펼칠 때 "FR2 대시보드 재구성, 일부 3/4, 펼쳐짐" |
| Focus management | [더 보기] 뒤 포커스는 새로 나온 첫 줄 |

## GanttTimeline (수평 간트)

| State | Description | Trigger |
|---|---|---|
| default | 줄과 막대, 단위 줄 접힘 | 단계 실행 있음 |
| unit-expanded | 단위별 줄 | 줄 머리 펼침 버튼 |
| empty | "아직 시작한 단계가 없습니다" | 0개 |
| tooltip | 막대 툴팁(`Popover` 모양) | 막대에 포커스·마우스 |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| runs | StageRun[] | yes | — | 지난 C5 `/stages` 응답 |
| now | number | yes | — | 서버 기준 지금 |
| collapsedUnits | boolean | no | true | Construction 단위 줄 접힘 |

| Requirement | Implementation |
|---|---|
| ARIA role | 전체 `group` + 제목. 줄 머리 펼침은 HTML `button`(`aria-expanded`, `aria-controls`). 막대 영역은 `role="list"`, 막대는 `role="listitem"` + `aria-describedby`=툴팁 id |
| Keyboard interaction | 위 표. 포커스가 막대에 닿으면 툴팁이 열림(AC3.1.2) — 따로 여는 키 없음 |
| Screen reader | 막대 이름 "requirements-analysis, 10/16 09:10부터 10/18 14:02까지, 경과 52.9시간, 대기 11.0시간" |
| Focus management | Esc는 툴팁만 닫고 포커스는 막대에 남음 |

## DecisionGraphZoom (그래프 확대·묶음 + 미니맵)

| State | Description | Trigger |
|---|---|---|
| default | 전체 범위, 묶음 적용 | 탭 열림 |
| zoomed | 고른 범위 | 미니맵 끌기·버튼·단축키·묶음 누름 |
| focus-first-A | 첫 A 점이 묶이지 않는 범위로 열림 | 주소 `focus=first-A`(장면 3, `mockups.md` 6절) |
| detail | 지난 U4 상세(`role="dialog"`) | 점에서 Enter·Space·클릭 |
| empty | "이 인텐트에는 의사결정 기록이 없습니다" | 결정 0개 |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| range | [number, number] | no | 전체 | 보이는 시간 범위(밀리초 시각) |
| clusterDistance | number | no | 8 | 묶음 거리(고정 좌표 폭 1000 기준) |
| focus | `'first-A'` \| null | no | null | 주소에서 받음 |

| Requirement | Implementation |
|---|---|
| 점 | 지난 U4 그대로 `role="button"` + `aria-label`="<종류 전체 이름>, <사람 또는 AI>, <시각>, <단계>"(예 "승인, 이수진, 10월 22일 14:02, requirements-analysis"). `data-testid="u4-graph-point"`, `data-letter` 유지 |
| 묶음 | `role="button"` + `aria-label`="점 12개, 10월 18일 09:00~11:30, 눌러서 확대" |
| 미니맵 손잡이 | `role="slider"` 둘, `aria-label` "보이는 범위 시작"/"보이는 범위 끝", `aria-valuemin`=첫 결정 시각(분), `aria-valuemax`=마지막 결정 시각(분), `aria-valuenow`=손잡이 시각(분), `aria-valuetext`="10월 18일 09:00". 한 칸 = 전체 범위의 1/100, PageUp·PageDown = 1/10, Home·End = 끝까지 |
| 버튼 줄 | [축소][확대][왼쪽으로][오른쪽으로][확대 해제] — 이름은 글자, 기호는 보조. 단축키(그래프에 포커스 있을 때): `-` 축소, `+` 확대, `[` 왼쪽, `]` 오른쪽, `0` 확대 해제 |
| Focus management | 묶음 확대·버튼 확대 뒤 포커스는 그래프 머리의 "표시: …" 글자(`tabindex="-1"`). 상세를 닫으면 그 점 |
| Screen reader | 범위가 바뀌면 LiveRegion "10/18~10/20 표시, 표시 34개" |

## IntentDetailTabs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| tab | `summary` \| `timeline` \| `decisions` \| `outputs` \| `trace` | no | `summary` | 주소 `?tab=`, 모르는 값 → summary |

키보드: Cloudscape `Tabs` 기본(좌우 키, Enter). 탭 바꿈은 `history.replaceState`(뒤로 가기에 탭마다 쌓지 않음). `focus` 같은 다른 query는 탭을 바꿀 때 지운다.

## FeedFilter

Cloudscape `SegmentedControl` 하나, 두 칸: "사람 결정만"(`human`, 기본) / "전체 보기"(`all`). 바꾸면 피드만 다시 거름(서버 다시 부르지 않음 — 지난 C5 응답에 사람 여부가 있음). 그래프의 [확대 해제]와 이름이 겹치지 않는다.

## ActivityHeatmap

| State | Trigger |
|---|---|
| default | 활동 있음 — 7×24 칸, 칸마다 수 글자 |
| empty | "이 기간에는 활동이 없습니다" |

ARIA: `role="grid"` + `aria-label`="요일·시간별 활동", 행 `row`, 머리 `columnheader`(시)·`rowheader`(요일), 칸 `gridcell` + `aria-label`("화요일 10시 34건"). Tab 정지 하나(처음엔 월요일 0시, 다시 들어오면 마지막 칸), 위 표의 방향키. [사람 활동만]은 Cloudscape `Toggle`. [표로 보기]는 지난 보고 표와 같은 값.

## OnboardingCard

`Alert` info, 버튼 셋(출처 등록 → /settings, 샘플 모드 켜기 — 샘플 모드에서는 없음, 시연 시작), [닫기] → localStorage `atlas.onboarding.dismissed=1`, 닫으면 포커스는 히어로 제목 "핵심 지표"(`tabindex="-1"`).

## Assumptions & Open Questions

None.
