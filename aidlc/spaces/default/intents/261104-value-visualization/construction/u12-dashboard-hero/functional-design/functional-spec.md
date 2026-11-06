# 기능 명세 — U12 대시보드 핵심 지표 영역

> 입력: `inception/units-generation/{unit-of-work.md(U12), unit-of-work-story-map.md(US2.1~US2.3)}`, `inception/user-stories/stories.md`(US2.1, US2.2, US2.3), `inception/requirements-analysis/requirements.md`(FR2), `inception/domain-design/components.md`(ValueMetrics, DecisionIndex, CostLedger, DashboardScreens, ReportsScreens), `inception/contract-design/contract-summary.md`(C19, C20, C24, C26, C28), `inception/refined-mockups/{mockups.md 1절, interaction-spec.md}`, 이 단계의 `functional-design-questions.md`(Q1 A, Q2 A), `entities.md`, `rules.md`(BR88.1~BR89.4).
>
> 이 단위가 구현하는 스토리: `inception/user-stories/stories.md`의 US2.1(핵심 숫자 넷과 추이), US2.2(온보딩 안내), US2.3(기존 대시보드 유지).
>
> 용어: "핵심 지표 영역" = 대시보드 맨 위 큰 숫자 넷(화면 제목 "핵심 지표"). 계약·코드 이름은 `dashboard.hero`·`/metrics/hero` 그대로다(이 단계 Q 뒤 요청자 결정).

## 1. 흐름

### 1.1 대시보드 열기

1. 화면이 `/dashboard`(지난 그대로)를 부르고, 그 응답으로 기록 유무를 정한다.
2. 기록이 하나도 없으면(인텐트·프로젝트 0개): 제목 아래 안내 카드만 그린다(BR89.1, Q2 A). 핵심 지표 요청은 보내지 않는다.
3. 기록이 있으면: 제목 → 숫자 자리 `dashboard.hero`(U8 화면이 채움) → 안내 카드(BR89.2 조건일 때) → 지난 요약 카드·최근 의사결정·조직 표(값 그대로).
4. `dashboard.hero` 자리 부품이 `/metrics/hero`를 한 번 부른다. 응답 전에는 카드 넷이 불러오는 중(BR89.4).
5. 응답이 오면 카드 넷을 BR89.3대로 그린다. 실패하면 카드 넷 모두 "불러오지 못함" + [다시 시도] 하나. 나머지 대시보드는 영향 없음.
6. 앱 틀의 상태 폴링에서 스냅샷이 바뀌면(dataVersion) 4를 다시 한다.

### 1.2 핵심 지표 계산 (서버)

1. 경로가 쿼리를 검사한다(timeZone만, 서버 시간대와 같아야 함; BR88.7).
2. 시각을 한 번 읽는다(now). 주 여덟을 정한다(BR88.1).
3. 한 스냅샷 읽기: id → U4 문(`view()` 답의 `snapshotId`·`mappingVersion`, `scopeRuns`, `scopeEvents`) → U5 문(`weekly(weekStarts, lastDay)` 답의 `snapshotId`·`hasCostEver`·`weeks`) → 두 답의 snapshotId가 id와 같은지 비교. 다르면 처음부터(최대 5번, 넘으면 409).
4. 캐시 키 (snapshotId, 매핑 버전, 이번 주 weekStart)가 같으면 앞 일곱 주를 다시 쓰고, 다르면 계산해 넣는다(BR88.6).
5. 마지막 주(weeks[7] ~ now)를 매번 계산한다.
6. 지표 넷(BR88.2~BR88.5)의 주별 점과 8주 값, 빈 이유를 만든다.
7. `{ data: { weeks, metrics }, meta: { timeZone, … } }`, no-store로 답한다.

### 1.3 안내 카드

1. 조건(BR89.2)을 데이터 모드·출처 수·인텐트 수·닫음 표시로 계산한다.
2. 보이면 버튼: [출처 등록](늘), [샘플 모드 켜기](실제 모드만), [시연 시작](U7이 `dashboard.onboarding.demo`를 채울 때만).
3. [샘플 모드 켜기] → 설정 저장(`dataMode: demo`) → 상태 다시 읽기 → 스냅샷이 바뀌어 대시보드가 다시 그려진다.
4. [닫기] → localStorage에 닫음 표시 → 카드 숨김 → 포커스를 "핵심 지표" 제목으로. 기록이 0개인 화면에는 [닫기]가 없다(안내가 유일한 내용이므로).

### 1.4 표로 보기

[표로 보기]를 누르면 표 하나(행 = 주, 열 = 지표 넷)를 영역 아래에 펼치고 포커스를 표 제목으로 옮긴다. 다시 누르면 접는다.

## 2. 상태 전이

### 2.1 핵심 지표 영역 (HeroSlot)

| 상태 | 들어가는 때 | 보이는 것 | 다음 |
|---|---|---|---|
| loading | 처음 열기(지난 값 없음) | 카드 넷 status loading | ready, error |
| ready | 200 응답 | 카드 넷(값·빈 이유) | refreshing(dataVersion 바뀜) |
| refreshing | ready에서 다시 읽기 | 지난 값 그대로(aria-busy) | ready(새 값), error |
| error | 실패·409·시간 초과(10초) | 카드 넷 status error + [다시 시도] | loading([다시 시도], dataVersion 바뀜) |

카드 하나의 상태(default·partial-gap·empty·no-cost·zero-cost)는 U10 HeroMetricCard가 value·points·status에서 정한다.

### 2.2 안내 카드 (OnboardingCard)

| 상태 | 조건 | 다음 |
|---|---|---|
| hidden | 조건 아님 또는 닫음 표시 있음(기록 있을 때) | shown(조건이 새로 맞음, 닫음 표시 없음) |
| shown | BR89.2 조건, 닫음 표시 없음 — 또는 기록 0개 | hidden([닫기], 조건 아님) |

### 2.3 표로 보기

collapsed ↔ expanded([표로 보기] 버튼, aria-expanded).

## 3. 엔티티 관계

`entities.md`의 YAML이 원본이다. 아래는 읽기용으로 옮긴 그림이다.

```mermaid
erDiagram
  HeroScope ||--|{ MetricWeek : "8 weeks"
  HeroScope ||--o{ WeeklyCost : "U5 weekly"
  HeroMetrics ||--|{ MetricWeek : weeks
  HeroMetrics ||--|{ HeroMetric : "4 metrics"
  HeroCacheEntry ||--|| HeroMetrics : "closed part"
  OnboardingState }o--|| HeroMetrics : "shown below"
```

글로 보기: HeroScope(범위) 하나가 주 여덟과 주별 비용을 갖고, HeroMetrics 하나가 주 여덟과 지표 넷을 담는다. 캐시 항목 하나가 끝난 부분을 갖는다. 안내 카드 상태는 화면에만 있다.

## 4. 규칙 요약

`rules.md`의 YAML이 원본이다. BR88.1 범위·8주, BR88.2 사람 차례, BR88.3 추적률, BR88.4 자동화율, BR88.5 비용, BR88.6 캐시, BR88.7 경로 검사·한 스냅샷, BR89.1 배치, BR89.2 안내 카드, BR89.3 카드 글자, BR89.4 불러오기·오류.

## 5. 다른 단위와 닿는 곳

| 어디 | 무엇 | 계약 |
|---|---|---|
| U4 서버 `index.ts` | `DecisionIndex.view().scopeRuns(intentKeys?)`, `scopeEvents(intentKeys?)`를 더함(기존 모양 그대로) | C20 |
| U5 서버 `index.ts` | `CostLedger.weekly(weekStarts, lastDay)` → `{ snapshotId, hasCostEver, weeks }`를 더함(기존 응답 그대로, 포함 규칙은 summary와 같음) | C20 |
| U8 서버 `value-metrics/` | 새 모듈 ValueMetrics(scope, weekWindow, hero), 경로 `GET /api/v1/metrics/hero` | C19, C28 |
| U8 화면 | `dashboard.hero` 자리 부품(HeroSlot) | C26 |
| U3 화면 | 대시보드 배치, 안내 카드 | — |
| U3 숫자 자리 표 | 새 자리 id `dashboard.onboarding.demo`(채우는 단위 `u7-demo`) — U3 화면은 U7을 가져올 수 없어(ESLint) 시연 시작 버튼을 자리로 받는다 | C26(더하는 변경) |
| U7 화면 | `dashboard.onboarding.demo` 채움: [시연 시작] 버튼(지난 상단 버튼과 같은 start) | C26 |

## 6. 인수 기준 대응

| AC | 어떻게 | 규칙 |
|---|---|---|
| AC2.1.1 | 샘플 모드에서 카드 넷, 점 여덟, 뜻 한 줄 | BR89.3, BR88.1 |
| AC2.1.2 | 고정 입력 2.5h ÷ 10h = 25% | BR88.2 |
| AC2.1.3 | 추적률 6/8, 자동화율 3/(3+5) | BR88.3, BR88.4 |
| AC2.1.4 | 승인 없는 주 null(선 끊김), 8주 없음 "—" + 이유 | BR88.4, BR89.3 |
| AC2.1.5 | 마지막 점 속 빈 점 + "이번 주, 진행 중" | BR88.1, BR89.3 |
| AC2.1.6 | 비용 = 점의 합, 추정, 정보 없음, $0.00 | BR88.5, BR89.3 |
| AC2.1.7 | 주 경계로 자름, 결정은 결정 시각의 주 | BR88.1 |
| AC2.1.8 | "25%" + "사람을 기다린 시간 2.5시간 / 전체 10시간" | BR88.2, BR89.3 |
| AC2.1.9 | 분모 0인 주 null, 8주 모두 0이면 "—"와 지표별 이유 | BR88.2, BR88.3, BR88.4, BR89.3 |
| AC2.2.1 | 실제 모드 출처 0 또는 인텐트 < 3 → 버튼 셋 | BR89.2, BR89.1 |
| AC2.2.2 | 닫고 새로 고침 → 안 보임 | BR89.2 |
| AC2.2.3 | 샘플 모드 인텐트 < 3 → 버튼 둘, 9개면 없음 | BR89.2 |
| AC2.3.1 | 지난 카드·표 값 같음, 핵심 지표 아래 | BR89.1 |

## Assumptions & Open Questions

- [assumption] 사람 대기는 실행마다 따로 합친다(BR88.2). 여러 인텐트가 같은 시각에 사람을 기다리면 각각 센다 — 분모(전체 경과)도 실행마다 더하므로 비율이 100%를 넘지 않는다. FR2.1의 "겹치는 시간은 한 번만"은 한 실행 안의 승인 대기와 질문 대기 겹침으로 읽었다.
- [assumption] 추적률의 "연결됨"은 FR2.1·AC2.1.3 문구("사람 매핑표로 이어짐")보다 넓다(매핑표 + 커밋 작성자). 요청자가 이 단계 Q1에서 정했다(BR88.3).
- [assumption] 실제 모드 출처 없음·기록 없음일 때는 앱 위쪽 U2 첫 실행 알림과 대시보드 안내 카드가 함께 보이고, [출처 등록]·[샘플 모드 켜기]가 두 곳에 있다. AC2.2.1을 지키려면 카드를 빼지 못한다(BR89.1).
- [assumption] 시연 시작 버튼을 위해 숫자 자리 id `dashboard.onboarding.demo`를 C26에 더한다(더하는 변경, 계약 요약에 적음). U7을 채우지 않는 빌드에서는 버튼이 없다.
- [assumption] 기록이 0개인 화면의 안내 카드에는 [닫기]가 없다. 닫으면 화면이 비어 버리기 때문이다(BR89.1·1.3).
- [assumption] 금액을 모르는 단계 수(unknownCount)는 응답에 싣지 않는다. 카드의 "추정" 글자와 U5 비용 화면이 그 사정을 알린다.
- [assumption] 인텐트 2,000개에서 캐시 없음 1초·있음 200ms(NFR1)를 지키는 방법은 NFR 설계에서 측정으로 정한다(C19 열린 질문).
