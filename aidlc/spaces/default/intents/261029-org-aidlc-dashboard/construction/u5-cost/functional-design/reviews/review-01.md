## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U5 기능 설계는 대체로 탄탄하다. 기록 형식 사실을 실제 코드와 기록으로 확인한 결과는 다음과 같다.

- `.claude/tools/aidlc-usage.ts`의 `aggregateUsageAuditFields`는 Cost USD를 "금액 있음 → 소수 둘째 자리 / 사용했지만 가격 모름 → `null` / 사용 없음 → 필드 생략"의 세 상태로 쓴다. 설계의 `Cost USD: null`, `모델=null`, "초기화 단계에는 비용 칸 없음" 가정과 일치한다.
- By Agent는 금액이 0보다 큰 에이전트만 남기고(`formatByCost`), By Model은 가격 모르는 모델을 `<모델>=null`로 남긴다(`formatModelCost`). 설계(BR36.4, BR36.5)와 일치한다.
- 단계 비용은 `stageUsageAuditFields(projectDir, stageSlug)`가 돌려주는 그 컴퓨터 원장(ledger)의 단계 버킷 누적값이다. 그래서 같은 클론의 같은 단계에서는 마지막 완료 기록만 세는 방향이 맞다. WORKFLOW_COMPLETED에도 Cost가 실리는데 STAGE_COMPLETED만 읽는 것도 이중 계산을 피하는 올바른 선택이다.
- 이 저장소 기록 `audit/842f57d10c7d-09802b48e168.md`의 intent-capture는 By Model 4.33 + 0.42 = 4.75이고 Cost USD는 4.76이다. 반올림 차이 사례가 실제로 있다(BR39.2의 근거 확인).
- 데모 산술을 직접 더해 맞는지 확인했다.
  - usage-metrics-pipeline: 4.42+4.78+6.22+3.18+3.95+1.55+6.71+4.12+4.42 = 39.35.
  - order-history-export: 6.45+3.57+5.77+3.85+2.98+6.40+5.42+6.96 = 41.40.
  - checkout-redesign: 3.88+3.40+3.34 = 10.62.
  - refund-automation: 두 클론 11.25 + 15.49 = 26.74.
  - 합계 118.11. 명세 6절과 같다.
- 데모의 같은 클론에 같은 단계가 두 번 나오지는 않는다(usage-metrics의 intent-capture와 build-and-test가 둘 다 4.42인 것은 단계가 달라서 우연히 같은 값이다). 그래서 "마지막 것만" 규칙을 데모로는 시험할 수 없고 시험 고정 입력이 필요하다.
- 하니스 주장도 확인했다. `orders`만 `.claude/`가 있고 `insights`, `sandbox`에는 하니스 폴더가 없다. `harnessesOf`는 `unique.length === 1`일 때만 하니스를 정하므로 이 둘은 `unknown`이다. 비용 기록이 없는 weekly-digest와 prompt-playground 두 건이 BR37.2의 첫 가지(하니스가 claude가 아님)로 `other-harness`가 된다는 설명과 일치한다. 진행 중 두 건(checkout-redesign은 Awaiting Approval, refund-automation은 Running)도 맞다.
- 보안과 개인정보는 문제없다. 이름은 글자로만 그리고(BR41.3), 오류 응답은 받은 값을 되풀이하지 않으며(명세 4절), 서버는 127.0.0.1에만 바인딩한다.

다만 기간 필터와 "비용 있음/정보 없음" 상태의 관계가 엔터티와 규칙 사이에서 모순이고, 이것이 AC3.4.3의 빈 화면 문구와 "0이 아니라 정보 없음" 원칙을 깨뜨린다(F1). 중복 제거 열쇠에 `단위`가 들어간 것은 기록 도구의 실제 버킷 열쇠와 달라 이중 계산 위험이 있다(F2). 이 둘은 구현자가 추측해야 하는 부분이라 NOT-READY로 본다. 고치는 범위는 작고 나머지는 모두 Minor다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/entities.md > IntentCost.status 설명, rules.md > BR37.1·BR37.3·BR40.1·BR41.1, functional-spec.md > 9절 "고른 기간에 비용이 없는 인텐트" | 기간을 고른 뒤 "비용 있음/정보 없음" 판정이 문서마다 다르다. entities.md는 has-cost를 "기간 안에 StageCost가 하나 이상"이라 하고, BR37.1은 "인텐트 전체 기간"으로 정한다. 비용 기록은 있지만 고른 기간에는 없는 인텐트의 상태 이름이 없고, 합계·순위·제외 건수 어디에도 안 든다. 그 결과 (1) 팀·프로젝트 줄에서 기간 안에 has-cost 인텐트가 없으면 `cents = null`이라 "정보 없음"으로 보이지만, 사실은 비용 기록이 있고 그 기간에 0원이다(0과 정보 없음을 구분하는 FR8.3 원칙 위반). (2) BR41.1의 빈 화면 문구 "Claude Code 작업이 없어 비용 정보가 없습니다"가 "지난 달"처럼 활동이 없던 기간에도 뜨는데 이 문구는 거짓이다. (3) 줄 합계 표의 "줄 금액 합 = 전체"와 "줄별 excludedIntentCount 합 = 전체 제외 건수"를 시험할 때 기대값이 둘로 갈린다. | (a) IntentCost에 기간 안 상태를 따로 둔다. 예: `has-cost`(기간 안 StageCost 있음) / `no-cost-in-period`(전체 기간에는 있지만 기간 안에는 없음) / `no-info`(전체 기간에도 없음). 엔터티와 BR37.1을 같은 정의로 고친다. (b) 줄 금액은 줄 안에 no-info만 있을 때만 null, 기록은 있으나 기간 안에 없으면 0("$0.00*")으로 정한다. (c) BR41.1 빈 화면을 두 가지로 나눈다. 범위 안에 has-cost 인텐트가 전체 기간에도 없으면 AC3.4.3 문구, 기간만 비면 "이 기간에는 비용이 없습니다". (d) 위 세 경우를 가르는 시험 입력(기간 안·기간 밖·기록 없음)을 BR37.1에 한 줄씩 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.2, entities.md > StageCost.constraints·unit, inception/contract-design/contract-summary.md > C6 "U5 기능 설계에서 바꾸거나 더함" 마지막 문장 | 중복 제거 열쇠를 (인텐트, 클론, 단계, **단위**)로 잡았다. 기록 도구의 단계 비용은 `stageUsageAuditFields(projectDir, stageSlug)`가 읽는 원장의 단계 버킷(`byStage[stageSlug]`)에서 나오고, 이 버킷에는 단위 구분이 없다. 따라서 어떤 STAGE_COMPLETED에 `Unit` 필드가 붙어 있더라도 그 Cost USD는 그 단계 전체(모든 단위) 누적값이다. 단위를 열쇠에 넣으면 단위만 다른 두 완료 기록이 각각 누적값 전체를 가진 채 둘 다 세어져 이중 계산된다. 이 저장소의 실제 기록에서도 `Unit` 필드는 UNIT_STARTED·UNIT_COMPLETED에만 있고 STAGE_COMPLETED에는 없으며, 단위 끝 사건에는 비용이 없다. 단위 열쇠는 쓰이지도 않는데 틀린 방향으로만 위험하다. | 열쇠를 (인텐트, 클론, 단계)로 바꾸고, 엔터티에서 `unit`은 표시 보조 정보로만 두거나 뺀다. BR36.1의 "단계와 단위는 그 항목의 Stage·Unit 필드다"와 BR36.6의 `(단계, 단위)` 묶음, `IntentCost.stages`의 `unit`, C6 추가 문단 마지막 문장도 같이 고친다. 근거를 한 줄로 적는다("기록 도구 단계 버킷은 단계 이름 단위"). 같은 클론·같은 단계에 Unit이 다른 완료 기록 둘이 있어도 하나만 센다는 시험 입력을 넣는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR37.2, functional-spec.md > 6절, 9절 | `other-harness`("다른 하니스")가 하니스가 `unknown`인 경우까지 담는다. 데모의 "다른 하니스 2"는 사실 하니스 폴더가 없어 모르는 인텐트다. FR8.2는 "다른 하니스 N건 제외"로 알리는데 모르는 것을 다른 것이라고 말하게 된다. 또 BR37.1은 하니스가 unknown이어도 비용이 있으면 센다고 해서 같은 프로젝트에서 한 인텐트는 세고 다른 인텐트는 "다른 하니스"로 부르는 모습이 생긴다. | 이유 라벨을 "하니스 다름 또는 모름"처럼 고치거나, `unknown-harness`를 넷째 이유로 분리한다. 분리 시 C6 `excludedByReason`과 BR41.2 문구도 함께 고친다. 최소한 명세 6절 데모 기대 문구에 "(하니스 모름)" 주석을 넣는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.6 | 같은 이름의 모델이 단계 하나에서라도 `null`이면 그 모델 합 전체가 null이 된다. 가격표가 나중에 갱신되어 오래된 기록에는 `모델=null`, 새 기록에는 값이 있으면 아는 금액이 사라진다. 그러면 Q4 A("아는 금액만 더한다")와 어긋나고, 합계(totalCents)에는 들어간 금액이 모델 표에는 없어 `modelRoundingDiffCents`가 크게 벌어져 "반올림 차이"로 잘못 표시된다. | 모델 합을 "아는 금액의 합"과 "가격 모르는 단계가 섞임" 표시로 나눠 두고, 비중 줄에는 아는 금액을 보이면서 `가격 일부 모름`을 붙인다. 반올림 차이는 이 경우를 따로 설명하거나 결과 차이가 1센트 안쪽일 때만 "반올림 차이"로 부른다고 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.2 | 마지막 기록이 항상 맞다고 가정하는데, 원장이 다른 이유로 초기화되어 나중 누적값이 앞 값보다 작아지는 경우의 규칙이 없다. 마지막 값이 더 작으면 비용이 조용히 줄어든다. 또 Construction이 작업트리(worktree)에서 돌 때 원장이 작업트리마다 따로면 같은 단계의 완료 기록이 서로 다른 누적값을 가질 수 있는데, 이 가능성도 다루지 않는다. | 가정을 명시한다: "클론 하나의 같은 단계 누적값은 줄어들지 않는다". 줄어든 경우를 만나면 마지막 값을 쓰되 `meta.nonMonotonicCostStages`로 센다는 한 줄과 시험 입력 하나를 더한다. 작업트리 원장 문제는 코드 생성 단계에서 확인할 열린 질문으로 남긴다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR36.3 | 숫자 형식 설명이 "숫자 하나 이상 + 선택적으로 점과 숫자 한두 개"여서 `5.`, `.5`, `007.50`이 맞는지 모호하다. 시험에서 통과·실패가 갈린다. | 정규식을 그대로 적는다. 예: `^d+(.d{1,2})?$`. 기록 도구가 `toFixed(2)`만 쓰므로 `5.`와 `.5`는 깨진 값이라고 명시한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR39.3 | percent의 분모를 "cents가 null이 아닌 줄의 합"으로 두고 소수 첫째 자리로 반올림하므로 줄 비율의 합이 99.9나 100.1이 될 수 있다. 금액 쪽에는 반올림 차이 표시가 있는데 비율에는 없다. 동률 줄의 정렬도 "이름순"만 있고 비교 방식(대소문자·로케일)이 없다. | 비율 합이 100이 아닐 수 있다는 각주나 허용 오차(±0.1)를 정하고 시험에 넣는다. 이름 비교는 코드 단위(`<`) 비교로 고정한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR38.1, functional-spec.md > W24 2단계 | 기간 경계의 "이 컴퓨터 시간대"를 서버(Node 프로세스)가 쓰는지 브라우저가 쓰는지 한 가지로 못박지 않았다. 서버와 브라우저가 같은 컴퓨터라도 환경변수 `TZ`가 다르면 달라진다. 또 "이번 달", "올해"는 현재 시각이 필요한데 시계를 시험에서 바꿔 끼우는 방법이 규칙에 없다. | 날짜 변환은 서버가 하고 응답 `meta`에 `timeZone`(예: Asia/Seoul)을 싣는다고 정한다. preset 날짜는 화면이 서버의 시간대 값으로 만든다. `now`와 시간대를 주입할 수 있게 하고 시험(월말 23:59 UTC 경계, 일광절약 있는 시간대)을 넣는다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/rules.md > BR40.1, BR40.2, BR40.3 | (1) `level=intent`이고 key 없음이면 모든 인텐트가 `rows`에 한꺼번에 담기는데 쪽 나누기가 없다. (2) `page`가 숫자가 아닐 때, `meta.page`의 모양(page, pageSize, total)이 정의되지 않았다. (3) `GET /cost/intents?keys=`는 키 100개 × 최대 4,096자를 허용하지만 Node의 기본 요청 줄·헤더 한도(약 16KB)를 넘어 431 오류가 날 수 있고 이 경우의 동작이 없다. | (1) 줄 개수 상한을 두거나 `level=intent` key 없음을 순위로만 보이고 `rows`는 비운다고 정한다. (2) `meta.page = { page, pageSize: 20, total }`로 적고 숫자가 아니면 400 INVALID_INPUT으로 한다. (3) 키 길이를 실제 intentKey 상한(예: 512자)과 전체 길이 상한(예: 8KB)으로 낮추거나 POST로 바꾼다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C6 스키마와 "U5 기능 설계에서 바꾸거나 더함" 문단, construction/u5-cost/functional-design/rules.md > BR43.1 | C6 본문 스키마의 `excludedIntentCount` 설명은 여전히 "비용 정보가 없는 하니스의 인텐트 수"이고, `required`에도 새 필드가 없어 추가 문단과 읽는 사람이 어긋난다. BR43.1은 U8이 "U5가 내보내는 함수"로 비용을 받는다고 하지만 함수 이름·인자·반환이 없어 U8 `PeriodSummary.metrics.costUsd`를 구현하는 사람이 추측해야 한다. | C6 스키마의 설명을 "비용 정보가 없는 인텐트 수(이유별 수는 excludedByReason)"로 고친다. BR43.1에 내보내는 함수 하나(예: `costSummary({ level, key?, from?, to? })`가 CostSummary 센트 값을 돌려줌)의 모양을 적는다. | New |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/functional-design/traceability.json | 상태와 대상은 모두 규칙으로 해석된다(OK 9개, N/A 6개의 이유도 적절하다). 다만 AC3.3.1의 대상에 BR43.1(소유 규칙)이 들어 있어 수락 기준의 통과·실패 근거로는 맞지 않고, AC3.4.1의 "이번 달" 기간 preset(W24 2단계)을 직접 가리키는 규칙은 BR41.1 하나뿐이다. FR8.1~FR8.5, NFR8 대상은 upstream_ids에 없다. | AC3.3.1 대상에서 BR43.1을 빼고, FR8.x·NFR8 줄을 보조로 추가하거나 요구사항 추적은 다른 산출물이 맡는다고 명세에 적는다. F1을 고치면 AC3.4.3 대상에 새 빈 화면 규칙을 추가한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc-usage.ts` 대조 (`aggregateUsageAuditFields`, `formatByCost`, `formatModelCost`, `stageUsageAuditFields`) | 설계의 세 상태·`null`·0원 에이전트 생략·단계 버킷 누적 주장과 일치. 단계 버킷에 단위 구분 없음 | 중복 제거는 방향이 맞고 열쇠의 `단위`만 틀림(두 번째 Major) |
| 이 저장소 감사 기록 (`audit/842f57d10c7d-09802b48e168.md`) | By Model 4.33+0.42=4.75, Cost USD 4.76. STAGE_COMPLETED에는 `Unit` 필드 없음, UNIT_COMPLETED에는 비용 없음 | 반올림 차이 사례 확인. 단위 열쇠는 실제로 쓰이지 않음 |
| 데모 산술 (`demo/workspaces/**/audit/*.md` 합산) | 39.35 + 41.40 + 10.62 + 26.74 = 118.11 | 명세 6절의 합계 맞음 |
| 하니스 주장 (`demo/workspaces/*`, `directory/base.ts` `harnessesOf`) | `orders`만 `.claude/`. `insights`, `sandbox`는 하니스 폴더 없음 → `unknown`, 인텐트 하니스는 폴더 한 종류일 때만 확정 | 제외 2건(weekly-digest, prompt-playground)은 맞으나 이유 이름 "다른 하니스"는 부정확(Minor) |
| 진행 중 표시 (데모 aidlc-state.md의 Status) | checkout-redesign Awaiting Approval, refund-automation Running, order-history-export Complete | "진행 중 2건 포함" 맞음 |
| 계약 대조 (C6, C13 number-slots, C9 해석 책임, U5 단위 정의) | 슬롯 4개와 C9 해석 책임은 일치. C6 본문 설명 한 곳이 오래됨 | Minor로 기록 |

### Summary

기록 도구의 실제 형식, 이 저장소의 반올림 사례, 데모 합계 118.11과 하니스 판정은 모두 설계와 맞다. 막는 문제는 둘이다. 기간과 "비용 있음/정보 없음" 상태의 정의가 엔터티와 규칙에서 어긋나 0과 정보 없음이 뒤섞이고 빈 화면 문구가 거짓이 될 수 있다는 점, 그리고 중복 제거 열쇠의 `단위`가 기록 도구의 단계 버킷과 달라 이중 계산 위험이 있다는 점이다. 둘 다 작게 고칠 수 있다. 나머지 Minor는 시험 가능성(정규식, 시간대, 상한)과 문서 정합성을 다듬는 항목이다.

### Assumptions & Open Questions

None.
