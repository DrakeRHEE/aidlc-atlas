# 기능 명세 — U5 비용

> 입력: `entities.md`, `rules.md`(BR36~BR43), `inception/units-generation/unit-of-work.md`(U5), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`(US3.3, US3.4와 US2.1·US2.4·US2.5의 비용 칸), `inception/requirements-analysis/requirements.md`(FR8, NFR7, NFR8), `inception/domain-design/components.md`(CostLedger), `inception/contract-design/contract-summary.md`(C6, C9, C11, C13, C14), 이 단계의 `functional-design-questions.md`(Q1 C, Q2 A, Q3 A, Q4 A).
>
> 흐름과 상태 전이는 이 문서가 기준이다. 엔터티 관계(7절)와 규칙 요약(8절)은 `entities.md`·`rules.md`에서 옮긴 보기다.

## 1. 이 단위가 하는 일

- 감사 기록의 단계 완료(STAGE_COMPLETED)에 남은 비용을 읽어 인텐트·팀·프로젝트·조직 단위로 더한다(US3.3, FR8.1).
- 비용 화면을 만든다. 기간과 범위를 고르면 합계 표, 인텐트 순위, 모델별·에이전트별 비중을 보여준다(US3.4, FR8.4).
- 대시보드, 프로젝트 상세, 팀 상세의 인텐트 목록, 인텐트 목록 화면의 비용 칸을 채운다(C13, US2.1·US2.4·US2.5).
- 비용은 어디서나 추정치다. Claude Code 기록만 비용을 남기고, 비용 기록이 없는 인텐트는 0이 아니라 "정보 없음"이며 그 이유를 넷으로 나눠 센다(FR8.2, FR8.3, Q1 C).

이 단위가 만드는 스토리: US3.3, US3.4(`inception/user-stories/stories.md`). US2.1·US2.4·US2.5에서는 비용 칸만 맡는다(나머지는 U3·U4·U6).

## 2. 흐름

### W22 인텐트 비용 만들기 (요청 때, 캐시)

1. 스냅샷(C9)과 U3 계층 보기(C11)를 받는다. 열쇠 (snapshotId, 계층 상태)로 만든 결과가 있으면 그대로 쓴다(BR40.4).
2. 인텐트마다 감사 기록 항목에서 STAGE_COMPLETED를 모은다. Cost USD가 있는 것은 비용 후보, 없는 것은 "끝난 단계"로만 센다(BR36.1).
3. (클론, 단계)마다 마지막 후보 하나를 StageCost로 남긴다. Unit 필드는 열쇠가 아니다(기록 도구의 단계 버킷에 단위 구분이 없음). 누적값이 줄어든 경우를 센다(BR36.2).
4. Cost USD를 센트로, By Model·By Agent를 몫으로 나눈다. 가격 모름과 깨진 필드를 표시하고 센다(BR36.3~BR36.5).
5. StageCost가 하나도 없으면 no-info와 이유(하니스 모름 / 다른 하니스 / 아직 끝난 단계 없음 / 비용 기록 없음)를 정한다(BR37.1, BR37.2). 비용 있음과 기간에 없음은 기간을 고른 뒤 W23에서 정한다.
6. 진행 중 여부(statusGroup = in-flight)를 붙인다(BR38.3).

### W23 범위·기간 합계 (GET /cost/summary)

1. level·key·from·to·page를 검사한다(BR38.2, BR40.2). 없는 key는 404.
2. 범위 안 인텐트를 U3 계층으로 고른다(BR40.1).
3. 인텐트마다 기간 안 StageCost만 더한다(BR38.1, BR36.6). 기록은 있지만 기간 안에 없는 인텐트는 no-cost-in-period: 합계에 0으로 들고 순위·제외 건수에는 들지 않는다(BR37.1).
4. no-info 인텐트 중 기간에 걸친 것을 제외 건수와 이유별 수로 센다(BR37.3).
5. 합계 표 줄(한 단계 아래 묶음), 순위(20개씩), 비중(금액·비율), 반올림 차이를 만든다(BR40.1, BR40.2, BR39.2, BR39.3).
6. 금액을 소수 둘째 자리 글자로 바꿔 돌려준다(BR39.1).

### W24 비용 화면 (/cost)

1. 주소 query에서 기간(preset 또는 from·to)과 범위(orgKey → projectKey → spaceKey)를 읽는다. 처음 값은 전체 기간, 앱 전체.
2. preset은 서버가 알려준 시간대(meta.timeZone)로 날짜를 만든다(이번 달 = 이 달 1일 ~ 오늘, 지난 달 = 지난 달 1일 ~ 말일, 올해 = 1월 1일 ~ 오늘). 처음 화면은 기간 없이 부르므로 시간대를 그 응답에서 받는다.
3. `/cost/summary`를 부른다. 범위에서 가장 깊게 고른 것이 level·key가 된다(아무것도 안 고르면 level = org, key 없음).
4. 합계와 추정치 줄(BR41.2), 합계 표, 인텐트 순위, 비중 막대 두 개(모델·에이전트), 각 표 아래 반올림 차이, 각주를 그린다(BR41.1).
5. 기간 안 has-cost 인텐트가 0이면 빈 화면 두 가지 중 하나다: 범위 안에 비용 기록이 아예 없으면 'Claude Code 작업이 없어 비용 정보가 없습니다'(AC3.4.3), 기록은 있으나 기간에 없으면 '이 기간에는 비용이 없습니다'와 $0.00*(BR41.5).
6. 표 줄을 누르면 한 단계 아래 범위로(같은 기간), 인텐트 줄·순위 줄은 인텐트 상세로 간다(BR41.4).

### W25 비용 칸 채우기 (다른 화면)

1. 대시보드: `/cost/summary?level=org`(기간 없음)의 합계와 제외 건수 줄. 카드를 누르면 /cost(BR42.1).
2. 프로젝트 상세: `/cost/summary?level=project&key=<프로젝트>`의 합계.
3. 팀 상세의 인텐트 목록과 인텐트 목록 화면: 보이는 줄의 intentKey로 `/cost/intents?keys=`(최대 50개, query 8,000자 이하로 나눠) 부른다. 줄마다 금액·진행 중·정보 없음(이유).
4. 불러오기 실패는 그 칸에만 "불러오지 못함"(BR42.1).

## 3. 상태 전이

### 인텐트 비용 (IntentCost.status)

```mermaid
stateDiagram-v2
    [*] --> noInfo: 비용 기록 없음
    noInfo --> recorded: Cost USD가 있는 단계 완료가 생김 (다시 읽기)
    recorded --> recorded: 단계 완료가 더해짐 (같은 단계는 마지막 값)
    state recorded {
        hasCost: 고른 기간 안에 있음
        noCostInPeriod: 고른 기간 안에 없음 ($0.00)
    }
    recorded --> [*]
    noInfo --> [*]
```

텍스트 보기: 처음에는 정보 없음이다. Cost USD가 있는 단계 완료 기록이 하나라도 읽히면 '기록 있음'이 되고, 고른 기간에 그 기록이 있으면 비용 있음, 없으면 기간에 없음($0.00)이다. 기간을 고르지 않으면 기록 있음은 늘 비용 있음이다. 기록은 지워지지 않으므로 기록 있음에서 정보 없음으로 돌아가지 않는다. 정보 없음의 이유는 다시 읽을 때마다 BR37.2로 다시 정한다(예: 아직 끝난 단계 없음 → 단계가 끝났는데 비용이 없으면 비용 기록 없음).

### 진행 중 표시

인텐트 목록의 status가 in-flight이면 "진행 중", 완료되면 표시가 사라진다. 금액 계산 방식은 같다(BR38.3).

## 4. API (C6에 더함)

| 경로 | 매개변수 | 응답 data |
|---|---|---|
| `GET /cost/summary` | `level`(org·project·space·intent, 필수), `key`, `from`, `to`(YYYY-MM-DD), `page`(순위 쪽, 정수, 기본 1) | CostSummary: `totalUsd`, `isEstimate`, `includedIntentCount`, `excludedIntentCount`, `excludedByReason`, `inProgressIntentCount`, `hasUnpriced`, `hasCostEver`, `byModel`, `byAgent`(줄마다 `partlyUnpriced`), `roundingDiffUsd`(모델), `agentRoundingDiffUsd`, `rows`, `ranking` |
| `GET /cost/intents` | `keys`(쉼표, 최대 50개, query 8,000자 이하) | IntentCost[]: `intentKey`, `status`, `noInfoReason`, `usd`, `inProgress`, `hasUnpriced` |

- meta: C1 공통(snapshotId 등) + `page = { page, pageSize: 20, total }`(순위) + `timeZone`(날짜 변환에 쓴 시간대) + `brokenCostFields`(BR36.3~BR36.5) + `nonMonotonicCostStages`(BR36.2).
- C6에서 바꾸거나 더한 것: `excludedByReason`, `includedIntentCount`, `inProgressIntentCount`, `hasUnpriced`, `agentRoundingDiffUsd`, `rows[].kind·excludedIntentCount·inProgress·hasUnpriced`, `ranking`, `Share.usd`·`percent`가 null일 수 있음(가격 모름), `/cost/intents` 경로. `roundingDiffUsd`는 모델별 차이이며 음수는 `-0.01`.
- 오류: 400 INVALID_INPUT(details.fields: level, from, to, page, keys와 사유), 404 NOT_FOUND(없는 key). 응답 본문에 받은 값을 되풀이하지 않는다.

## 5. 화면

| 화면 | 자리 | 내용 |
|---|---|---|
| 비용 (`/cost`, 메뉴 "비용") | U5 화면 | 기간 고르기, 범위 고르기(조직 → 프로젝트 → 팀), 합계 + 추정치 줄, 합계 표, 인텐트 순위(20개씩), 모델별·에이전트별 비중 막대(금액·비율 글자), 반올림 차이, 각주 두 줄("비용은 단계가 끝날 때 기록됩니다. 진행 중인 단계의 비용은 아직 들어가지 않습니다." / "같은 단계를 다시 끝내면 그 단계 비용은 마지막으로 끝난 날에 들어갑니다.") |
| 대시보드 | `dashboard.card.cost` | 합계 "$118.11*" + "* 추정치 · Claude Code 작업만 · 2건 제외 (하니스 모름 2)" |
| 프로젝트 상세 | `project.summary.cost` | 그 프로젝트 합계 + 추정치 줄 |
| 팀 상세 | `space.intentList.cost` | 인텐트 줄마다 "$4.76*", "$10.62* 진행 중", "정보 없음 (하니스 모름)" |
| 인텐트 목록 | `intentList.cost` | 위와 같은 비용 열 |

- 비중 막대는 막대 길이와 함께 금액·비율 글자를 늘 보인다(색만으로 구분하지 않음, AC3.4.2, NFR7). 막대는 표 형태로도 읽힌다(이름·금액·비율 열).
- 문구 키는 `u5.`로 시작하고 ko·en 모두 둔다(C13).
- 모든 이름(모델·에이전트·인텐트·팀)은 글자로만 그린다.

## 6. 데모 데이터로 확인하는 기준

| 확인 | 기대 |
|---|---|
| 대시보드 비용 카드 | "$118.11*", "* 추정치 · Claude Code 작업만 · 2건 제외 (하니스 모름 2)" — 데모 인텐트 6개 중 비용 기록이 있는 4개($39.35, $41.40, $10.62, $26.74)의 합. 하니스 폴더가 없는 두 프로젝트(insights, sandbox)의 인텐트는 하니스가 unknown이다. 그중 비용 기록이 있는 usage-metrics-pipeline은 세고(BR37.1), 기록이 없는 weekly-digest·prompt-playground는 '하니스 모름'으로 제외 |
| 진행 중 표시 | 합계에 "진행 중 인텐트 2건 포함"(checkout-redesign, refund-automation) |
| 비용 화면 순위 | 1 order-history-export $41.40, 2 usage-metrics-pipeline $39.35, 3 refund-automation $26.74(진행 중), 4 checkout-redesign $10.62(진행 중) |
| 클론 둘 | refund-automation은 두 클론의 값을 더한 $26.74 |

AC3.3.1·AC3.3.3·AC3.4.3의 정확한 숫자($4.76 + $1.52, Kiro 1건, 반올림 차이 $0.01, 비용 없음)와 데모에 없는 경우(같은 클론의 같은 단계 완료 둘, Unit만 다른 완료 둘, 줄어드는 누적값, 기간 밖 기록만 있는 인텐트)는 U5 시험 고정 입력(지어낸 감사 기록 조각)으로 확인한다. 시연용 데모 묶음 정리는 U7이 한다.

## 7. 엔터티 관계 (entities.md에서 옮긴 보기)

```mermaid
erDiagram
    INTENT ||--o{ STAGE_COST : "클론 x 단계"
    STAGE_COST ||--o{ MODEL_SHARE : "By Model"
    STAGE_COST ||--o{ AGENT_SHARE : "By Agent"
    INTENT ||--|| INTENT_COST : "기간 안 합"
    COST_SUMMARY ||--o{ COST_ROW : "한 단계 아래"
    COST_SUMMARY ||--o{ RANK_ROW : "순위"
    COST_SUMMARY ||--o{ SHARE_ROW : "비중"
```

텍스트 보기: 인텐트 하나에 클론 × 단계마다 StageCost가 0개 이상 있고, 각각 모델별·에이전트별 몫을 가진다. 인텐트 비용은 기간 안 StageCost의 합이다. 합계(CostSummary)는 표 줄·순위 줄·비중 줄을 가진다.

## 8. 규칙 요약 (rules.md에서 옮긴 보기)

| 묶음 | ID | 무엇 |
|---|---|---|
| 단계 비용 읽기 | BR36.1~BR36.6 | Cost USD 있는 단계 완료만, 클론 × 단계 마지막 기록, 센트 정수, 분해·가격 모름, 인텐트 합 |
| 정보 없음 | BR37.1~BR37.3 | 0이 아닌 정보 없음·기간에 없으면 $0.00, 이유 넷, 제외 건수 |
| 기간·진행 중 | BR38.1~BR38.3 | 단계가 끝난 날 기준, 기간 검사, 진행 중 포함 |
| 금액 | BR39.1~BR39.3 | 센트 덧셈, 반올림 차이, 비율 |
| 합산·순위 | BR40.1~BR40.4 | 한 단계 아래 표, 순위, 여러 인텐트, 캐시 |
| 화면 | BR41.1~BR41.5, BR42.1 | 비용 화면, 추정치 표시, 이름, 들어가기, 빈 화면 두 가지, 다른 화면 칸 |
| 소유 | BR43.1 | 비용 해석은 U5만 |

## 9. 오류와 가장자리 경우

| 경우 | 동작 |
|---|---|
| Cost USD가 `null` | 그 단계 금액 0, 가격 모름 표시, 인텐트는 has-cost(BR36.3, BR37.1) |
| By Model에 `모델=null` | 아는 금액만 더함, 그 모델은 "가격 모름" 줄(BR36.4) |
| Cost USD가 `-1`, `1e3`, `4.761`, 빈 값 | 깨진 비용 필드: 그 단계는 비용 없이 "끝난 단계", meta 수 +1 |
| By Model·By Agent가 없음 | 금액 전체가 "구분 없음" 몫 |
| 같은 단계 완료가 같은 클론에 둘(Unit이 달라도) | 마지막 것만(누적값이므로). 다른 클론이면 더함 |
| 같은 클론의 누적값이 줄어듦 | 마지막 값을 쓰고 meta.nonMonotonicCostStages +1 |
| 같은 모델이 한 단계에서는 null, 다른 단계에서는 금액 | 아는 금액을 보이고 '가격 일부 모름' 표시, 차이 문구는 '반올림·가격 모름 포함' |
| 같은 시각의 완료 둘 | 파일 안 순번이 뒤인 것 |
| 기록은 있지만 고른 기간에 비용이 없는 인텐트 | $0.00(no-cost-in-period): 합계에 0으로, 순위·제외 건수에는 들지 않음. 줄 금액은 $0.00 |
| 고른 기간에 비용이 하나도 없음 | '이 기간에는 비용이 없습니다' (기록이 아예 없으면 AC3.4.3 문구) |
| 시작일·감사 기록 없는 no-info 인텐트 | 기간을 골랐을 때는 제외 건수에서 빠짐 |
| 하니스를 모르는 프로젝트에 비용 기록이 있음 | 센다(하니스로 미리 거르지 않음) |
| 금액 0인 has-cost 인텐트 | "$0.00*", 순위에 들어감 |
| 반올림 차이가 음수 | "반올림 차이 −$0.01" |
| 범위 key가 없는 것 | 404, 화면은 "찾을 수 없습니다"와 비용 화면 처음으로 가기 |
| `/cost/intents` 키 51개 또는 query 8,000자 초과 | 400(화면은 두 상한으로 나눠 부름) |
| `level=intent`, key 없음 | rows 비움, 순위만 |
| `page=abc` | 400 INVALID_INPUT |
| 다시 읽기 중 | 지난 스냅샷 결과를 그대로 준다(U2 규칙) |

## 10. 다른 단위와의 연결

- U2: 스냅샷 C9의 감사 기록 항목(STAGE_COMPLETED fields 원문). 기록 읽기를 넓히지 않는다.
- U3: C11 계층 보기(조직 지정 반영, 표시 이름, statusGroup, 하니스), C13 숫자 자리 네 개.
- U4: 인텐트 상세 경로(/intents/:intentKey)로 이동만 한다. 시간 규칙은 쓰지 않는다.
- U7·U8: C6 API와 U5가 내보내는 합계 함수로 비용을 받는다(BR43.1).

## Assumptions & Open Questions

- [assumption] 한 클론의 같은 단계 누적값은 줄어들지 않는다(BR36.2). 줄어들면 센다.
- 열린 질문: Construction이 작업트리(worktree)에서 돌 때 기록 도구의 원장이 작업트리마다 따로인지 코드 생성 단계에서 확인한다. 따로라면 같은 클론의 같은 단계 완료가 서로 다른 누적값을 가질 수 있다.
- 요구사항(FR8.1~FR8.5, NFR8) 추적은 수락 기준(AC) 줄로 한다. FR → 스토리 추적은 User Stories 단계의 추적표가 맡는다.
