**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T15:09:25Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u22-value-kit/functional-design/rules.md > BR201.2, and entities.md > value_objects Delta.pct | `▼ -{pct}%`가 pct의 부호 규약을 정하지 않는다. 계약 C43의 어댑터는 `pct = change x 100`이고 감소일 때 change는 음수이므로, 그대로 끼우면 `▼ --52%`가 된다. 반대로 pct가 절댓값이라면 어댑터 규칙과 어긋난다. 또 반올림(AC5.1.1의 `+12%`는 정수)은 어댑터 쪽에서 "화면이 한다"고만 되어 있어 칩이 하는지 소비 단위가 하는지 정해져 있지 않다. up/down인데 pct가 없을 때(`required: false`)의 표기도 없어 `+undefined%` 가능성이 남는다. 0.3%가 `+0%`로 보이는 경우도 정의되지 않았다. | pct를 부호 있는 값으로 받을지 크기만 받을지 하나로 정하고 BR201.2 표기에 반영한다. 칩이 반올림하는지(자리수, 반올림 방식 포함) 명시한다. up/down에서 pct 누락 시의 폴백 표기(예: 기호+글자만)와 반올림 결과가 0일 때의 표기를 BR로 추가한다. 필요하면 C43 어댑터 규칙과 맞춘다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u22-value-kit/functional-design/rules.md > BR201.2, BR201.4, BR203.2; functional-spec.md > W1, W4 | 표기 문구가 한국어 리터럴(`— 변화 없음`, `— 신규`, `{d}일`)로만 적혀 있다. BR201.4는 "ko·en 글자"를 요구하고 W4는 en `days`를 말하지만, 어디서 문구를 가져오는지(visual-kit이 쓰는 messages 키)와 en 문구 전체(none/new의 en 문구 포함)가 규칙에 없다. `periodLabel`/`noteText`는 props로 받는데 상태 문구와 일 단위는 누가 푸는지도 비어 있다. | 상태 문구 4종과 일 단위를 messages 키로 받는다고 BR에 적고 ko·en 문구 표를 둔다. 형식 함수가 로케일을 어떻게 아는지(인자 또는 messages 컨텍스트)를 한 줄로 정한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u22-value-kit/functional-design/rules.md > BR203.1, BR203.2 | 형식 함수의 경계 입력이 정의되지 않았다. (1) `moneyWhole`: 음수 센트에서 floor는 0에서 멀어지는 쪽(-150 → -2)이라 "부풀리지 않는다"는 근거와 거꾸로 간다. 소수 자릿수가 0인 통화(JPY, KRW)나 3인 통화에서 `/100`이 맞는지도 불명이다. (2) `hoursWithDays`: 24h가 `1.0일`인지 `1일`인지, 0·음수·NaN, 소수 시간 입력의 `h` 부분 표기가 없다. 소수 1자리 반올림(23.375 → 23.4)의 반올림 방식(half-up)도 부동소수점 때문에 명시가 필요하다. | 음수는 0 쪽 절단(truncate)으로 할지 floor로 할지 정하고, 통화 소수 자릿수는 "기존 금액 함수와 같은 통화 처리"처럼 기준을 적는다. hoursWithDays의 `.0` 처리, 비정상 입력 처리, 반올림 방식을 BR203.2에 한 줄씩 추가한다. 이 값들은 시험의 기대값이 된다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u22-value-kit/functional-design/traceability.json > coverage AC5.2.2, AC10.1.1 | AC5.2.2의 N/A 사유가 "delivered by u23-value-server"만 가리킨다. 그러나 계약상 goodDirection의 원천은 두 갈래다: 히어로 델타는 C40(U23), 보고 6카드는 C47(server-u8, 작업은 U25). AC10.1.1도 "화면 적용 3곳"은 u28이지만 이 단위의 BR202.1이 규격 자체를 정의하므로 완전한 N/A가 아니다. | AC5.2.2의 사유에 C47 경로(u25-report-chips)를 함께 적는다. AC10.1.1은 사유 문구에서 BR202.1이 규격 부분을 덮는다는 점을 유지하되, 소유 단위 표기를 u28 + 규격은 이 단위로 분명히 한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 수동 대조 (traceability.json upstream_ids vs stories.md AC5.1.1~3, AC5.2.1~2, AC10.1.1~2, AC10.2.1~2, AC10.3.1~2) | 11개 AC 전부 coverage에 있음. OK 8건의 target(BR201.2, 201.5, 201.3, 202.2, 203.1, 203.3, 203.2)이 rules.md에 실재 | 추적은 완결. N/A 2건은 위 Minor 참고 |
| 수동 대조 (C43 vs BR201.1~201.3, BR204.1) | Delta 수신형(재판정 금지), goodDirection 없음 → 중립, CSS 변수 3종 이름 모두 계약과 일치 | 계약과 어긋남 없음. 단 pct 단위(퍼센트 값)는 맞지만 부호 규약은 비어 있음 (Major) |
| 수동 대조 (visual-kit 데이터 무지 경계) | 엔티티 없음, API·어댑터는 U24·U25 몫으로 명시, 설계에 구현 코드 없음 | 경계 준수, 아키텍처 수준 유지 |

### Summary

계약 C43과의 정합(Delta 수신형, goodDirection 중립 폴백, CSS 변수 3종)과 11개 AC의 추적은 건전하고 버림·반올림 결정에도 근거가 있다. 다만 칩의 pct 부호·반올림 책임·누락 입력이 정해지지 않아 구현자가 추측해야 하는 부분이 있고(Major 1건), 문구 출처와 형식 함수의 경계 입력 정의가 빠져 있으니(Minor 3건) 승인 전에 보강을 권한다.

**Verdict:** READY
