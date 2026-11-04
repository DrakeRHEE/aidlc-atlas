## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### 종합 평가

1회차의 Major 두 건(R-01 기간 안 비용 상태, R-02 중복 제거 열쇠)은 entities.md, rules.md, functional-spec.md, contract-summary.md C6 문단에서 같은 정의로 고쳐졌다.

- 상태 셋 `has-cost`, `no-cost-in-period`, `no-info`는 네 곳에서 일치한다. 새 BR41.5가 빈 화면을 두 문구로 가르고, `hasCostEver`가 엔터티, 규칙, 명세 API 표, C6에 모두 있다.
- 열쇠 `(intentKey, cloneId, stage)`도 일치한다. `StageCost`와 `IntentCost.stages`에서 `unit`이 빠졌고, "단위 열쇠" 잔재는 없다. BR36.1, BR36.2, BR36.6, 명세 W22, 9절, C6가 모두 같은 말을 한다. 남은 `Unit`은 "열쇠가 아니다"라는 설명과 시험 입력뿐이다.
- Minor R-03~R-06, R-08~R-11은 모두 고쳐졌고 규칙마다 시험 입력이나 검사 가능한 성질이 있다. R-07은 일부만 남았다.
- 남은 것은 문서 사이 문구 불일치와 정의 누락 같은 Minor뿐이다. 개발자가 추측해야 하는 구조적 공백은 없다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/entities.md > IntentCost.status 설명, rules.md > BR37.1·BR37.3·BR40.1·BR41.1, functional-spec.md > 9절 "고른 기간에 비용이 없는 인텐트" | 기간을 고른 뒤 "비용 있음/정보 없음" 판정이 문서마다 다르다. entities.md는 has-cost를 "기간 안에 StageCost가 하나 이상"이라 하고, BR37.1은 "인텐트 전체 기간"으로 정한다. 비용 기록은 있지만 고른 기간에는 없는 인텐트의 상태 이름이 없고, 합계·순위·제외 건수 어디에도 안 든다. 그 결과 (1) 팀·프로젝트 줄에서 기간 안에 has-cost 인텐트가 없으면 `cents = null`이라 "정보 없음"으로 보이지만, 사실은 비용 기록이 있고 그 기간에 0원이다(0과 정보 없음을 구분하는 FR8.3 원칙 위반). (2) BR41.1의 빈 화면 문구 "Claude Code 작업이 없어 비용 정보가 없습니다"가 "지난 달"처럼 활동이 없던 기간에도 뜨는데 이 문구는 거짓이다. (3) 줄 합계 표의 "줄 금액 합 = 전체"와 "줄별 excludedIntentCount 합 = 전체 제외 건수"를 시험할 때 기대값이 둘로 갈린다. | (a) IntentCost에 기간 안 상태를 따로 둔다. 예: `has-cost`(기간 안 StageCost 있음) / `no-cost-in-period`(전체 기간에는 있지만 기간 안에는 없음) / `no-info`(전체 기간에도 없음). 엔터티와 BR37.1을 같은 정의로 고친다. (b) 줄 금액은 줄 안에 no-info만 있을 때만 null, 기록은 있으나 기간 안에 없으면 0("$0.00*")으로 정한다. (c) BR41.1 빈 화면을 두 가지로 나눈다. 범위 안에 has-cost 인텐트가 전체 기간에도 없으면 AC3.4.3 문구, 기간만 비면 "이 기간에는 비용이 없습니다". (d) 위 세 경우를 가르는 시험 입력(기간 안·기간 밖·기록 없음)을 BR37.1에 한 줄씩 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.2, entities.md > StageCost.constraints·unit, inception/contract-design/contract-summary.md > C6 "U5 기능 설계에서 바꾸거나 더함" 마지막 문장 | 중복 제거 열쇠를 (인텐트, 클론, 단계, **단위**)로 잡았다. 기록 도구의 단계 비용은 `stageUsageAuditFields(projectDir, stageSlug)`가 읽는 원장의 단계 버킷(`byStage[stageSlug]`)에서 나오고, 이 버킷에는 단위 구분이 없다. 따라서 어떤 STAGE_COMPLETED에 `Unit` 필드가 붙어 있더라도 그 Cost USD는 그 단계 전체(모든 단위) 누적값이다. 단위를 열쇠에 넣으면 단위만 다른 두 완료 기록이 각각 누적값 전체를 가진 채 둘 다 세어져 이중 계산된다. 이 저장소의 실제 기록에서도 `Unit` 필드는 UNIT_STARTED·UNIT_COMPLETED에만 있고 STAGE_COMPLETED에는 없으며, 단위 끝 사건에는 비용이 없다. 단위 열쇠는 쓰이지도 않는데 틀린 방향으로만 위험하다. | 열쇠를 (인텐트, 클론, 단계)로 바꾸고, 엔터티에서 `unit`은 표시 보조 정보로만 두거나 뺀다. BR36.1의 "단계와 단위는 그 항목의 Stage·Unit 필드다"와 BR36.6의 `(단계, 단위)` 묶음, `IntentCost.stages`의 `unit`, C6 추가 문단 마지막 문장도 같이 고친다. 근거를 한 줄로 적는다("기록 도구 단계 버킷은 단계 이름 단위"). 같은 클론·같은 단계에 Unit이 다른 완료 기록 둘이 있어도 하나만 센다는 시험 입력을 넣는다. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR37.2, functional-spec.md > 6절, 9절 | `other-harness`("다른 하니스")가 하니스가 `unknown`인 경우까지 담는다. 데모의 "다른 하니스 2"는 사실 하니스 폴더가 없어 모르는 인텐트다. FR8.2는 "다른 하니스 N건 제외"로 알리는데 모르는 것을 다른 것이라고 말하게 된다. 또 BR37.1은 하니스가 unknown이어도 비용이 있으면 센다고 해서 같은 프로젝트에서 한 인텐트는 세고 다른 인텐트는 "다른 하니스"로 부르는 모습이 생긴다. | 이유 라벨을 "하니스 다름 또는 모름"처럼 고치거나, `unknown-harness`를 넷째 이유로 분리한다. 분리 시 C6 `excludedByReason`과 BR41.2 문구도 함께 고친다. 최소한 명세 6절 데모 기대 문구에 "(하니스 모름)" 주석을 넣는다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.6 | 같은 이름의 모델이 단계 하나에서라도 `null`이면 그 모델 합 전체가 null이 된다. 가격표가 나중에 갱신되어 오래된 기록에는 `모델=null`, 새 기록에는 값이 있으면 아는 금액이 사라진다. 그러면 Q4 A("아는 금액만 더한다")와 어긋나고, 합계(totalCents)에는 들어간 금액이 모델 표에는 없어 `modelRoundingDiffCents`가 크게 벌어져 "반올림 차이"로 잘못 표시된다. | 모델 합을 "아는 금액의 합"과 "가격 모르는 단계가 섞임" 표시로 나눠 두고, 비중 줄에는 아는 금액을 보이면서 `가격 일부 모름`을 붙인다. 반올림 차이는 이 경우를 따로 설명하거나 결과 차이가 1센트 안쪽일 때만 "반올림 차이"로 부른다고 정한다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.2 | 마지막 기록이 항상 맞다고 가정하는데, 원장이 다른 이유로 초기화되어 나중 누적값이 앞 값보다 작아지는 경우의 규칙이 없다. 마지막 값이 더 작으면 비용이 조용히 줄어든다. 또 Construction이 작업트리(worktree)에서 돌 때 원장이 작업트리마다 따로면 같은 단계의 완료 기록이 서로 다른 누적값을 가질 수 있는데, 이 가능성도 다루지 않는다. | 가정을 명시한다: "클론 하나의 같은 단계 누적값은 줄어들지 않는다". 줄어든 경우를 만나면 마지막 값을 쓰되 `meta.nonMonotonicCostStages`로 센다는 한 줄과 시험 입력 하나를 더한다. 작업트리 원장 문제는 코드 생성 단계에서 확인할 열린 질문으로 남긴다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.3 | 숫자 형식 설명이 "숫자 하나 이상 + 선택적으로 점과 숫자 한두 개"여서 `5.`, `.5`, `007.50`이 맞는지 모호하다. 시험에서 통과·실패가 갈린다. | 정규식을 그대로 적는다. 예: `^d+(.d{1,2})?$`. 기록 도구가 `toFixed(2)`만 쓰므로 `5.`와 `.5`는 깨진 값이라고 명시한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR39.3 | percent의 분모를 "cents가 null이 아닌 줄의 합"으로 두고 소수 첫째 자리로 반올림하므로 줄 비율의 합이 99.9나 100.1이 될 수 있다. 금액 쪽에는 반올림 차이 표시가 있는데 비율에는 없다. 동률 줄의 정렬도 "이름순"만 있고 비교 방식(대소문자·로케일)이 없다. | 비율 합이 100이 아닐 수 있다는 각주나 허용 오차(±0.1)를 정하고 시험에 넣는다. 이름 비교는 코드 단위(`<`) 비교로 고정한다. | Unresolved |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR38.1, functional-spec.md > W24 2단계 | 기간 경계의 "이 컴퓨터 시간대"를 서버(Node 프로세스)가 쓰는지 브라우저가 쓰는지 한 가지로 못박지 않았다. 서버와 브라우저가 같은 컴퓨터라도 환경변수 `TZ`가 다르면 달라진다. 또 "이번 달", "올해"는 현재 시각이 필요한데 시계를 시험에서 바꿔 끼우는 방법이 규칙에 없다. | 날짜 변환은 서버가 하고 응답 `meta`에 `timeZone`(예: Asia/Seoul)을 싣는다고 정한다. preset 날짜는 화면이 서버의 시간대 값으로 만든다. `now`와 시간대를 주입할 수 있게 하고 시험(월말 23:59 UTC 경계, 일광절약 있는 시간대)을 넣는다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR40.1, BR40.2, BR40.3 | (1) `level=intent`이고 key 없음이면 모든 인텐트가 `rows`에 한꺼번에 담기는데 쪽 나누기가 없다. (2) `page`가 숫자가 아닐 때, `meta.page`의 모양(page, pageSize, total)이 정의되지 않았다. (3) `GET /cost/intents?keys=`는 키 100개 × 최대 4,096자를 허용하지만 Node의 기본 요청 줄·헤더 한도(약 16KB)를 넘어 431 오류가 날 수 있고 이 경우의 동작이 없다. | (1) 줄 개수 상한을 두거나 `level=intent` key 없음을 순위로만 보이고 `rows`는 비운다고 정한다. (2) `meta.page = { page, pageSize: 20, total }`로 적고 숫자가 아니면 400 INVALID_INPUT으로 한다. (3) 키 길이를 실제 intentKey 상한(예: 512자)과 전체 길이 상한(예: 8KB)으로 낮추거나 POST로 바꾼다. | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C6 스키마와 "U5 기능 설계에서 바꾸거나 더함" 문단, construction/u5-cost/functional-design/rules.md > BR43.1 | C6 본문 스키마의 `excludedIntentCount` 설명은 여전히 "비용 정보가 없는 하니스의 인텐트 수"이고, `required`에도 새 필드가 없어 추가 문단과 읽는 사람이 어긋난다. BR43.1은 U8이 "U5가 내보내는 함수"로 비용을 받는다고 하지만 함수 이름·인자·반환이 없어 U8 `PeriodSummary.metrics.costUsd`를 구현하는 사람이 추측해야 한다. | C6 스키마의 설명을 "비용 정보가 없는 인텐트 수(이유별 수는 excludedByReason)"로 고친다. BR43.1에 내보내는 함수 하나(예: `costSummary({ level, key?, from?, to? })`가 CostSummary 센트 값을 돌려줌)의 모양을 적는다. | Resolved (reviewer) |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/traceability.json | 상태와 대상은 모두 규칙으로 해석된다(OK 9개, N/A 6개의 이유도 적절하다). 다만 AC3.3.1의 대상에 BR43.1(소유 규칙)이 들어 있어 수락 기준의 통과·실패 근거로는 맞지 않고, AC3.4.1의 "이번 달" 기간 preset(W24 2단계)을 직접 가리키는 규칙은 BR41.1 하나뿐이다. FR8.1~FR8.5, NFR8 대상은 upstream_ids에 없다. | AC3.3.1 대상에서 BR43.1을 빼고, FR8.x·NFR8 줄을 보조로 추가하거나 요구사항 추적은 다른 산출물이 맡는다고 명세에 적는다. F1을 고치면 AC3.4.3 대상에 새 빈 화면 규칙을 추가한다. | Resolved (reviewer) |
| R-12 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/functional-spec.md > 1절 넷째 글머리표 및 9절 "범위 안 has-cost 0개" 줄 | 1절은 정보 없음의 이유를 "셋으로 나눠 센다"고 쓰는데 BR37.2, 엔터티, C6는 넷이다. 9절 "범위 안 has-cost 0개 \| 빈 화면 문구(AC3.4.3)" 줄은 빈 화면이 둘이라는 BR41.5, 같은 표의 바로 위 줄("고른 기간에 비용이 하나도 없음"), 5절 W24와 어긋난다. 이 줄만 보고 구현하면 기간만 비어도 거짓 문구가 나온다. | 1절은 "이유를 넷으로"로 고친다. 9절 줄은 "범위 안 전체 기간에 기록이 없으면 AC3.4.3 문구, 기록은 있으나 기간에 없으면 '이 기간에는 비용이 없습니다'(BR41.5)"로 바꾸거나 위 줄에 합쳐 지운다. | New |
| R-13 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/entities.md > CostSummary.includedIntentCount, rules.md > BR37.1·BR40.1 | `includedIntentCount`는 엔터티, 명세 API 표, C6 문단에 이름만 있고 정의가 없다. has-cost만인지, no-cost-in-period까지인지 알 수 없다. 이 값은 "합계에 들어간 인텐트 수"와 `totalCents`, `excludedIntentCount`와의 관계를 시험하는 기준이다. 또 줄 안 인텐트가 하나도 없는 줄(빈 팀)은 "모두 no-info"가 공허하게 참이라 cents가 null인지 0인지 정해지지 않았다. | `includedIntentCount`를 "범위 안 has-cost 인텐트 수(기간을 고르지 않으면 비용 기록이 있는 인텐트 수)"처럼 한 줄로 정의하고 시험에 넣는다. BR40.1에 "인텐트가 하나도 없는 줄은 cents 0, excludedIntentCount 0" 같은 한 줄을 더한다. | New |
| R-14 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR39.3 | "합이 99.9~100.1일 수 있다(허용 오차 ±0.1)"는 줄이 3개 이하일 때만 성립한다. 줄마다 반올림 오차가 최대 0.05이므로 줄 n개면 합의 오차는 최대 0.05n이다. 이 오차 범위를 그대로 시험에 쓰면 모델·에이전트가 많은 입력에서 실패한다. 또 BR40.4는 IntentCost를 (snapshotId, 계층 상태) 열쇠로 캐시한다고 하는데 `status`(has-cost / no-cost-in-period)는 기간에 따라 달라지므로 "기간 없는 StageCost 묶음만 캐시하고 상태는 요청 때 정한다"고 적는 편이 안전하다. | 허용 오차를 "줄 수 × 0.05 이내"로 고치거나 "합이 100이 되도록 보정하지 않는다"고만 적고 시험은 줄별 값으로 한다. BR40.4의 캐시 대상을 StageCost와 기간 없는 인텐트 묶음으로 좁혀 쓴다. | New |

> R-01 Reviewer note: entities.md IntentCost.status, BR37.1(시험 입력 세 줄), BR40.1(줄 금액은 모두 no-info일 때만 null), BR41.5(빈 화면 두 문구), CostSummary.hasCostEver, 명세 W23·상태 전이·9절이 일치한다. 단 명세 9절의 "범위 안 has-cost 0개" 한 줄에 옛 문구가 남아 있다(아래 새 Minor 1).

> R-02 Reviewer note: 열쇠가 (인텐트, 클론, 단계)이고, 근거("기록 도구의 단계 버킷은 단계 이름 단위")와 시험 입력(Unit만 다른 완료 둘은 마지막 하나)이 BR36.2에 있다. 엔터티, BR36.1·36.6, 명세 W22·9절, C6 문단이 같다.

> R-03 Reviewer note: `unknown-harness`가 넷째 이유로 분리되어 BR37.2, BR41.2, 엔터티, C6 `excludedByReason`, 명세 6절 데모 문구("하니스 모름 2")에 반영됐다. 다만 명세 1절에는 "이유를 셋으로"가 남아 있다(새 Minor 1).

> R-04 Reviewer note: ModelShare.cents는 아는 금액의 합이고 `partlyUnpriced`가 따로 있다. BR39.2가 가격 모름이 섞인 차이를 다른 문구로 보인다.

> R-05 Reviewer note: BR36.2에 줄지 않는다는 가정, `meta.nonMonotonicCostStages`, 시험 입력(5.50 → 3.00)이 있다. 작업트리 원장 질문은 명세 Assumptions & Open Questions에 열린 질문으로 남았다.

> R-06 Reviewer note: BR36.3에 정규식 `^d+(.d{1,2})?$`가 적혔고 `5.`, `.5`, `4.761`이 불통과로 명시됐다.

> R-07 Reviewer note: 이름 비교는 코드 단위로 고정됐다. 그러나 허용 오차 ±0.1은 줄이 많으면 맞지 않는다. 줄마다 최대 0.05씩 틀리므로 모델이 7개면 합이 100.1을 넘을 수 있다. 시험 기준이 거짓이 된다(새 Minor 3과 같은 내용).

> R-08 Reviewer note: 날짜 변환은 서버가 하고, `meta.timeZone`을 싣고, 현재 시각과 시간대를 주입할 수 있다. 월말 23:59 UTC 경계와 일광절약 시험이 BR38.1에 있다.

> R-09 Reviewer note: `level=intent`에 key가 없으면 rows가 비고 순위만 준다. `meta.page = { page, pageSize: 20, total }`가 정해졌고, 정수가 아니면 400이다. `/cost/intents`는 50개, query 8,000자로 낮아졌다.

> R-10 Reviewer note: C6 `excludedIntentCount` 설명이 고쳐졌다. BR43.1과 C6 문단에 `costSummary({ level, key?, from?, to?, page? })` 모양이 있다.

> R-11 Reviewer note: traceability.json의 AC3.3.1에서 BR43.1이 빠졌고, AC3.4.3에 BR41.5가 들어갔다. BR43.1은 reverse에 N/A로 있다. FR/NFR은 명세 Assumptions & Open Questions에서 AC 줄로 추적한다고 밝혔다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine review-brief context --stage functional-design --unit u5-cost | 이전 지적 R-01~R-11 확인 | 위 Prior findings 표에서 하나씩 확인했다. |
| grep (단위 열쇠 / "다른 하니스" / 이유 개수 잔재) | `Unit`은 "열쇠가 아니다" 설명과 시험 입력에만 남음. "셋"은 명세 1절에 1건 남음 | 새 Minor 1에 기록했다. |
| traceability.json 읽기 | 15개 AC가 모두 규칙 ID로 해석됨. AC3.3.1에 BR43.1 없음, AC3.4.3에 BR41.5 있음 | 이상 없다. |
| contract-summary.md C6 대조 | `excludedIntentCount` 설명, `excludedByReason` 넷, `hasCostEver`, 열쇠, `costSummary(...)` 모양이 규칙과 일치 | 이상 없다. |

### Summary

두 Major는 네 곳에서 같은 정의로 해결됐고 규칙마다 시험 입력이 있어 개발자가 구조를 추측할 필요가 없다. 남은 것은 명세 1절과 9절의 옛 문구, `includedIntentCount` 정의, 비율 허용 오차 같은 Minor 세 건이라 READY로 판단한다.

### Assumptions & Open Questions

None.
