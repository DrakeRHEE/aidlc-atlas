# 기능 명세 — U10 공통 시각 부품

> 입력: `entities.md`·`rules.md`(이 단계), `inception/units-generation/unit-of-work.md`(U10), `unit-of-work-story-map.md`(US3.2 — U10이 색 정의와 대비, U11이 간트·그래프 적용), `inception/user-stories/stories.md`(AC3.2.1·AC3.2.2), `inception/refined-mockups/`, `inception/contract-design/contract-summary.md`(C24·C25·C26), 이 단계 Q1 A.
>
> 이 단위가 구현하는 스토리: **US3.2 공통 의미 색**(색 정의·대비 부분). 그 밖에 다른 단위가 쓸 부품·시간 함수·자리 id·시험 설정을 먼저 둔다. 혼자서는 새 화면이 없다(library).

## 1. 흐름

### 1.1 색을 그리기

1. 부품(예: StatusBadge)이 `semanticColor(meaning)`를 부른다.
2. 결과의 `graphic`·`text`는 CSS 변수 참조 글자(`var(--atlas-g-trace-broken)`)이고, `glyph`와 `labelKey`가 함께 온다(BR80.1·80.2).
3. 부품은 색과 기호·글자를 함께 그린다. 테마를 묻지 않는다 — 변수 값이 `:root`(라이트)와 Cloudscape 다크 모드 class(다크)에서 바뀐다(BR80.5).

### 1.2 색 값 지키기(시험)

1. 색 정의 파일(TS)은 `ThemeColorValue` 목록(변수 이름, 원천 토큰, 라이트, 다크)을 들고 있다. 이것이 단일 출처다.
2. 일치 시험(vitest)이 설치본 Cloudscape 테마 CSS에서 BR80.3 절차로 원천 토큰의 라이트·다크 값을 풀어 읽고, 목록의 값과 비교한다. 다르거나 못 찾으면 실패하고 어느 변수인지 알린다.
3. CSS 시험(vitest)이 `semantic-colors.css`의 `:root`·`body.awsui-dark-mode` 블록이 목록과 같은지 본다(BR80.5).
4. 대비 시험(vitest)이 같은 목록으로 바탕별 명암비를 계산한다(BR80.4).
5. 끝-끝(Playwright)이 라이트·다크에서 계산된 변수 값을 확인한다(BR80.5).

### 1.3 시간 규칙

| 함수 | 입력 | 출력 | 규칙 |
|---|---|---|---|
| `humanWaitIntervals` | RunInput[], EventInput[], now | Interval[](합쳐진, 시작순) | BR81.1 |
| `weekStartsOf` | endInstant, timeZone, 8 | WeekWindow[8] | BR81.2 |
| `splitByWeeks` | Interval[], WeekWindow[], endMs | 주별 ms[8] | BR81.3 |
| `wallClockCell` | instant, timeZone | WallClockCell | BR81.4 |

### 1.4 부품

| 부품 | 상태 | 규칙·명세 |
|---|---|---|
| HeroMetricCard | default, partial-gap, loading, empty, no-cost, zero-cost, error | interaction-spec HeroMetricCard |
| Sparkline | 점 8개, 빈 점, 이번 주 | BR82.2 |
| TraceGauge | 값 있음 / 분모 0 | BR82.3 |
| StatusBadge, DecisionKindBadge | 뜻별 | BR80.2, design-system-mapping 2절 |
| Avatar, Skeleton | 기본 구현 | BR82.4 |
| formatDateTime, formatRelative | ko·en | BR82.1 |

### 1.5 설정

1. U3 `SLOT_OWNERS`에 자리 id 셋(BR83.1).
2. ESLint: VisualKit 가져오기 방향(BR83.2).
3. `vitest.config.ts`: `u\d+` 인식, 새 시험 폴더, PATH_TARGETS 정리(BR83.3).
4. 끝-끝 axe: 모든 등급, 드러난 위반 고침(BR83.4).

### 1.6 공통 색 정의 표 (색 정의 파일의 원본)

이 표가 TS 색 정의 목록과 `semantic-colors.css`의 원본이다(BR80.1, BR80.5). 원천 토큰은 design-system-mapping.md 2절과 같고, 그 표에 없던 글자 토큰·기호를 여기서 채운다. 라이트·다크 값은 BR80.3 절차로 설치본에서 옮겨 적는다.

| meaning | range | 그래픽 원천 토큰 | 글자 원천 토큰 | glyph | labelKey(ko) |
|---|---|---|---|---|---|
| phase.initialization | phase | colorChartsPaletteCategorical5 | colorTextBodyDefault | ■ | 초기화 |
| phase.ideation | phase | colorChartsPaletteCategorical1 | colorTextBodyDefault | ■ | 아이디어 |
| phase.inception | phase | colorChartsPaletteCategorical2 | colorTextBodyDefault | ■ | 인셉션 |
| phase.construction | phase | colorChartsPaletteCategorical3 | colorTextBodyDefault | ■ | 구축 |
| phase.operation | phase | colorChartsPaletteCategorical4 | colorTextBodyDefault | ■ | 운영 |
| trace.linked | status | colorChartsStatusPositive | colorTextStatusSuccess | ● | 이어짐 |
| trace.partial | status | colorChartsStatusPositive | colorTextStatusSuccess | ◐ | 일부 |
| trace.broken | status | colorChartsStatusHigh | colorTextStatusError | ✕ | 끊김 |
| trace.deferred | status | colorChartsStatusLow | colorTextStatusWarning | ⏸ | 미룸 |
| trace.not-applicable | status | colorChartsStatusNeutral | colorTextStatusInactive | ∅ | 해당 없음 |
| trace.cannot-judge | status | colorChartsStatusNeutral(점선 테두리) | colorTextStatusInactive | ⊘ | 판정할 수 없음 |
| trace.in-progress | status | colorChartsStatusInfo | colorTextStatusInfo | ⋯ | 진행 중 |
| trace.unknown | status | colorChartsStatusMedium | colorTextStatusWarning | ? | 알 수 없음 |
| trace.unit-not-found | status | colorChartsStatusMedium | colorTextStatusWarning | ⚠ | 단위 폴더를 찾지 못함 |
| verdict.met | status | colorChartsStatusPositive | colorTextStatusSuccess | ✓ | 충족 |
| verdict.not-met | status | colorChartsStatusHigh | colorTextStatusError | ✕ | 충족 안 됨 |
| verdict.unverified | status | colorChartsStatusLow | colorTextStatusWarning | ⏸ | 확인 안 됨 |
| verdict.not-applicable | status | colorChartsStatusNeutral | colorTextStatusInactive | ∅ | 해당 없음 |
| verdict.unknown | status | colorChartsStatusMedium | colorTextStatusWarning | ? | 알 수 없는 판정 |
| kind.A | kind | colorChartsPaletteCategorical13 | fixed(라이트 #ffffff, 다크 #0f141a) | ● | 승인 |
| kind.R | kind | colorChartsPaletteCategorical12 | fixed(같음) | ■ | 변경 요청 |
| kind.a | kind | colorChartsPaletteCategorical11 | fixed(같음) | • | 답변 |
| kind.D | kind | colorChartsPaletteCategorical14 | fixed(같음) | ◆ | 지적 처리 |
| kind.RV | kind | colorChartsPaletteCategorical15 | fixed(같음) | ⬡ | AI 리뷰 |
| kind.autonomous | kind | colorChartsStatusNeutral 테두리, 바탕 없음 | colorTextStatusInactive | ○ | 자동 승인 |
| series.value | series | colorChartsPaletteCategorical6 | colorTextBodyDefault | (없음) | (숫자와 함께) |
| neutral | neutral | colorChartsStatusNeutral | colorTextStatusInactive | (없음) | 기타 |

- 페이즈의 글자는 범주색이 아니라 본문 글자색(colorTextBodyDefault, 라이트 #0f141a·다크 #c6c6cd)이고, 색은 그 옆 ■ 칩이 나른다. 그래서 대비 3.0대인 범주색 1·3·5도 글자 대비 기준(4.5:1)을 어기지 않는다.
- kind.autonomous의 그래픽 원천 토큰은 상태 중립과 같지만 바탕을 채우지 않고 테두리로만 쓰며 ○ 기호로 구분한다(BR80.1의 허용 공유 안).
- labelKey의 실제 키 이름과 en 문구는 코드 생성 때 문구 카탈로그에 함께 둔다.

## 2. 상태 전이

U10에는 수명이 있는 엔티티가 없다. 부품의 화면 상태는 1.4 표가 전부이고, 부품은 받은 props로만 상태가 정해진다(스스로 데이터를 부르지 않음).

## 3. 엔티티 관계 (entities.md에서 끌어 옴)

```mermaid
erDiagram
  SemanticColor ||--|{ ThemeColorValue : "graphic, text"
  ModelAgentColor }o--|| ThemeColorValue : "uses"
  WeekWindow ||--o{ Interval : "splitByWeeks"
  WallClockCell }o--|| Interval : "instant"
  NumberSlotId }o--|| SemanticColor : "none (independent)"
```

글 설명: 공통 색 하나는 그래픽·글자 두 변수를 갖고, 변수마다 라이트·다크 값이 있다. 모델·에이전트 색도 같은 변수 목록을 쓴다. 시간 엔티티는 구간을 주·칸으로 나누는 관계뿐이다. 자리 id는 색·시간과 관계가 없다(마지막 줄은 그림의 독립 표시).

## 4. 규칙 요약 (rules.md에서 끌어 옴)

| 규칙 | 한 줄 |
|---|---|
| BR80.1~80.6 | 공통 색: 정의 하나(1.6 표), 기호·글자, 설치본 일치(읽기 절차), 대비, CSS 파일 하나 + 끝-끝 전환 확인, 모델·에이전트 아홉 색 |
| BR81.1~81.5 | 시간: 사람 대기 합치기, 주, 주별 나누기, 요일·시 칸, 기존 결과 유지 |
| BR82.1~82.4 | 부품: 날짜 형식, 스파크라인, 게이지, 아바타·스켈레톤 |
| BR83.1~83.4 | 설정: 자리 id, 가져오기 방향, 시험 폴더, axe 모든 등급 |

## 5. 인수 기준 대응

| AC | 이 단위의 몫 | 규칙 |
|---|---|---|
| AC3.2.1 같은 뜻 = 같은 색, 늘 글자·무늬와 함께 | 색 정의 하나와 부품의 기호·글자(간트·그래프 적용은 U11, 트리는 U9) | BR80.1, BR80.2 |
| AC3.2.2 라이트·다크 명암비 | 대비 시험과 설치본 일치 시험 | BR80.3, BR80.4, BR80.5 |

## 6. 오류와 경계

- 시간 함수에 end ≤ start 구간이나 빈 배열이 오면 빈 결과(던지지 않음). 모르는 시간대 이름은 `Intl`이 던지는 RangeError를 그대로 던진다(호출하는 서버가 시간대를 하나로 정해 넘기므로 시험으로만 확인).
- 부품에 모르는 meaning이 오면 타입 오류(TypeScript)로 막는다. 실행 중 모르는 값(서버 enum이 늘어난 경우)은 `neutral` + "알 수 없음" 글자로 그린다(C15 소유 규칙).
