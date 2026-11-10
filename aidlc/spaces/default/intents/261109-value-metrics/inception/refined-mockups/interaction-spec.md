# 인터랙션 명세 — 가치 파생 지표와 화면 다듬기

> 입력: `mockups.md`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `refined-mockups-questions.md`(Q1~Q8 답), `inception/practices-discovery/team-practices.md`. 부품 명세 형식은 `.claude/knowledge/aidlc-design-agent/component-spec-template.md`를 따른다.
>
> 새로 만드는 공용 부품은 앱 틀의 공용 시각 부품 한 곳에 둔다(NFR11). 기존 부품(MetricCard, 피드, 간트)은 확장만 하고 재구성하지 않는다.

## DeltaChip

| Field | Value |
|---|---|
| Component | DeltaChip |
| Description | 전주/전기간 대비 변화를 한 가지 규격으로 보이는 칩 (US5) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| up | `▲ +12% (전주)` — 좋은 방향이면 긍정색, 나쁜 방향이면 주의색 | delta > 0 |
| down | `▼ -52% (전주)` — 색은 좋고 나쁨 기준 | delta < 0 |
| none | `— 변화 없음` 중립색 | delta = 0 |
| new | `— 신규` 중립색 (Q8 A) | 직전 기간 값 0·없음 |
| with-note | 칩 옆 `[i]` 정보 아이콘 + Popover | 단서 문구 존재 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| current | number | yes | — | 이번 기간 값 |
| previous | number \| null | yes | — | 직전 기간 값 (null/0 → new 상태) |
| goodDirection | "up" \| "down" | yes | — | 좋은 방향 (값의 출처는 FD — UI 열린 질문 1) |
| periodLabel | string | no | — | 괄호 안 기간 라벨 (ko·en) — 보고 카드는 기존 "(전주)" 등, 히어로는 FD가 비교 기간을 확정할 때까지 자리표시(검토 R-03) |
| note | string | no | — | 긴 단서 문구 (Popover 내용) |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 900px 미만 | 칩 유지, 기간 라벨 생략 가능 |
| 900px 이상 | 전체 표기 |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | 텍스트(기호+글자)라 별도 role 불필요; `[i]`는 button |
| Keyboard interaction | `[i]` Tab 포커스, Enter/Space로 Popover, Esc 닫기 |
| Label / aria-label | 칩 전체 텍스트가 그대로 읽힘("증가 12퍼센트 전주 대비" 수준의 ko·en 문구) |
| Contrast ratio | Cloudscape 토큰 긍정/주의/중립 — 라이트·다크 axe 0건 |
| Screen reader | 기호 ▲▼—는 aria-hidden, 뜻은 글자로 전달 |
| Focus management | Popover 닫으면 `[i]`로 복귀 |

## LeadSentence

| Field | Value |
|---|---|
| Component | LeadSentence |
| Description | 대시보드 맨 위 자동 생성 한 문장 (US3, Q4 A: 최근 8주 고정) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | 조각들을 "·"로 이어 한 문장, 핵심 수치 강조 | 데이터 있음 |
| partial | 성립하지 않는 조각 생략 (AC3.2.1~4) | 분모 빈 조각 |
| empty | 문장 자리 생략 또는 안내 (방식 FD — AC3.2.5) | 전 조각 공백 |
| loading | 스켈레톤 한 줄 | 로딩 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| fragments | object | yes | — | 서버가 준 조각 값(인원·완료·개입률·비용·추적) — 템플릿 조합, LLM 아님(AC3.1.2) |
| locale | "ko" \| "en" | yes | — | 두 언어 모두 문장 생성(AC3.1.3) |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | 본문 텍스트, 페이지 h1 아래 첫 요소 |
| Contrast ratio | 강조는 굵기+Cloudscape 강조 토큰(색만으로 구분 안 함) |
| Screen reader | 평문 한 문장으로 읽힘 |

## SavingsCard

| Field | Value |
|---|---|
| Component | SavingsCard |
| Description | 기준선 기반 절감 추정 카드 — 대시보드 오른쪽 열 (US2.2, Q2 A) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| unset | "기준선을 설정하면 절감 추정이 보입니다" + `[설정으로 가기]` (AC2.2.2) | 기준선 미입력 |
| estimated | 추정액 + 상시 `[추정]` 배지 + "계산 근거 보기" 펼침 (AC2.2.1) | 기준선 입력됨 |
| currency-mismatch | 환산 없이 통화 불일치 안내 (AC2.1.4) | 기준선 통화 ≠ USD |
| non-positive | 표기 방식 FD 확정 (AC2.2.4) — 오류 없이, 과장 없이 | 추정 ≤ 0 |
| loading | 스켈레톤 | 로딩 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| baseline | object \| null | yes | — | 기준선 두 값+통화 (null → unset) |
| estimate | object \| null | yes | — | 서버 계산 추정(금액·근거 항목) — 수식은 FD |

### Accessibility

| Requirement | Implementation |
|---|---|
| Keyboard interaction | 근거 펼침 Enter/Space, `aria-expanded` |
| Label / aria-label | `[추정]` 배지는 글자라 그대로 읽힘 |
| Focus management | 펼침 토글에 포커스 유지 |

## GovernanceAssuranceCard

| Field | Value |
|---|---|
| Component | GovernanceAssuranceCard |
| Description | 4개 보증 값을 긍정 주장으로 묶은 카드 (US4) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | 제목 + 4행(값 + 상세 링크) | 데이터 있음 |
| partial | 분모 빈 행만 "집계 대상 없음" 보조 글자 (AC4.1.3) | 그 항목 분모 0 |
| loading | 스켈레톤 | 로딩 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| metrics | object | yes | — | ①추적률 ②실명 승인자 비율 ③지적 처리율 ④사슬 연결률 (②③ 수식은 FD — AC4.1.2) |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | 행별 링크는 `<a>`(목적지: 의사결정 찾기·추적) |
| Keyboard interaction | 링크 Tab 순회, Enter 이동 (AC4.2.1) |
| Screen reader | "결정 추적률 100퍼센트, 상세 보기 링크" 순서로 읽힘 |

## BaselineSettingsSection

| Field | Value |
|---|---|
| Component | BaselineSettingsSection |
| Description | 설정 화면의 조직 기준선 입력 (US2.1·US2.3, Q7 A) |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| loading | 현재 값 스켈레톤, 입력 비활성 (검토 R-07) | 현재 값 불러오는 중 |
| default | 두 입력 + 통화 셀렉트 + 저장 | 열림 |
| invalid | blur 시 인라인 오류 "양수 숫자를 입력하세요", 저장 비활성 (AC2.1.2) | 0·음수·숫자 아님 |
| saving | 저장 버튼 비활성(중복 클릭 방지) | 저장 요청 중 |
| save-error | 인라인 오류 문구(ko·en) + **입력값 보존** + 저장 재활성 (검토 R-07) | 쓰기 실패 |
| saved | 저장 확인 + `[절감 추정 카드 보기 →]` 링크 (AC2.2.3) | 저장 성공 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| value | object \| null | yes | — | 현재 기준선(모드별 분리 저장 — AC2.3.1~3) |
| currencies | string[] | yes | ["USD","KRW"] | 통화 목록(자유 입력 아님 — AC2.1.3) |

### Accessibility

| Requirement | Implementation |
|---|---|
| Label / aria-label | 각 입력 위 가시 라벨("상위 FR(요구사항)당 …") |
| Error handling | 오류는 글자로 해당 입력 바로 아래(색만 아님) |
| Keyboard interaction | 폼 전체 Tab 순회, 셀렉트는 화살표 |

## FeedGroupRow

| Field | Value |
|---|---|
| Component | FeedGroupRow |
| Description | 의사결정 피드의 같은 종류 연속 묶음 한 줄 (US8.2, Q5 A) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| collapsed | `▸ [a] 답변 12건 — practices-discovery` | 기본 |
| expanded | 개별 줄 12개 (기존 줄 그대로) | 클릭/Enter/Space |
| single | 1건 묶음은 접지 않고 개별 줄 그대로 | 연속 1건 |
| pinned-open | `?event=`가 묶음 안 이벤트를 가리키면 펼친 상태로 열림 (AC8.2.3) | URL 딥링크 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| kind | string | yes | — | 이벤트 종류(a/RV 등 — A·R·D는 이 부품을 쓰지 않음, AC8.2.2) |
| events | array | yes | — | 연속 묶음의 개별 이벤트 — 묶음은 **필터 적용 전 원본 시간순 목록**에서 만들고, 필터는 묶음 단위로 보이고/숨긴다(검토 R-08) |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | 토글은 button + `aria-expanded` (U17 fold/unfold 선례) |
| Keyboard interaction | Enter/Space 토글 |
| Screen reader | "답변 12건, practices-discovery, 접힘/펼침" |

## GanttStageLabelTooltip (확장)

| Field | Value |
|---|---|
| Component | 기존 그래프 축 라벨 레이어 확장 |
| Description | 겹치는 단계 라벨 숨김 + 호버/포커스 툴팁 (US8.1, Q6 A) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| visible | 겹치지 않는 라벨 표시 | 바운딩 박스 비교차 |
| hidden | 라벨 숨김, 히트 영역만 | 앞 라벨과 교차 |
| tooltip | Popover로 단계명 전체 | hover / focus |

### Accessibility

| Requirement | Implementation |
|---|---|
| Keyboard interaction | 라벨 영역 전체가 **하나의 Tab 정지점(포커스 그룹)** — Tab으로 그룹 진입/이탈, 그룹 안에서는 좌우 화살표로 라벨 간 이동, 포커스된 라벨의 툴팁 열림, Esc 닫기 (AC8.1.2, 검토 R-09 — 라벨 수십 개가 Tab 정지점 수십 개가 되지 않게) |
| Screen reader | 각 히트 영역에 `aria-label`로 단계명, 그룹에 "단계 라벨, 화살표로 이동" 안내 |

## EmptyState (규격 적용)

| Field | Value |
|---|---|
| Component | 기존 빈 상태의 Cloudscape 패턴 통일 (US10.1) |
| Description | 제목 + 한 줄 설명 + (해당 시) 행동 버튼; 긍정 비어 있음은 ✓ 톤 |
| Category | feedback |

적용 최소 3곳과 문구는 `mockups.md` 9절. 전체 목록은 FD.

## TraceListRow (확장)

| Field | Value |
|---|---|
| Component | 기존 추적 목록 줄 확장 (US6) |
| Description | [도입 전] 배지 앞세움, 끊김 보조 글자 |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| before-tracing | `[도입 전]` 배지 맨 왼쪽 + 비율·끊김 수는 강조 없는 보조 글자, 비율 숫자는 주 표기 아님 (AC6.1.1~3) — 배지 외 설명 문구 없음(R-11 정의 의존 회피, 검토 R-06) | 판정 규칙(FD) 충족 |
| traced | 기존 표시 그대로 — 끊김 수·배지 불변 (AC6.3.1·AC6.3.3) | 추적 기록 있음 |

## Assumptions & Open Questions

- [assumption] DeltaChip의 `goodDirection` 값을 서버 지표 정의에 둘지 화면 상수로 둘지는 FD(UI 열린 질문 1)가 정한다 — 이 명세는 prop 모양만 고정한다.
- [assumption] SavingsCard의 non-positive 상태와 LeadSentence의 empty 상태는 FD가 표기를 확정하면 이 명세의 해당 행을 갱신한다.
- [assumption] 새 공용 부품(DeltaChip·LeadSentence·SavingsCard·GovernanceAssuranceCard)의 코드 위치는 Domain Design/Units Generation이 정하되, 공용 시각 부품 한 곳(NFR11)이라는 제약만 이 명세가 고정한다.
