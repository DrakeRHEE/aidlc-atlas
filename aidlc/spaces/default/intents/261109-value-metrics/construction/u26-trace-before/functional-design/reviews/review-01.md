**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T01:43:01Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/functional-design/rules.md > BR241.3 (그리고 entities.md > TraceStateInput.hasCodeGenTraceability) | BR241.3은 "추적 기록이 하나라도 있으면 도입 전이 아니다"가 구조적으로 성립한다고 하지만, 이는 **실제로 읽힌 파일**에서만 성립한다. 코드 생성 추적 파일이 디스크에 있어도 200파일 상한(`src/server/record-reader/trace.ts` 229행), 인텐트당 16MB 예산·파일 크기 초과·읽기 실패(같은 파일 455~470행)로 빠지면 `hasCodeGenTraceability`는 false가 된다(`trace-state.ts` 5~6행, `tests/u20-trace-chain/server/trace-state.test.ts` 47~60행의 "없음으로 본다" 경계). U20에서는 이 경계가 미완료 인텐트(not-yet)에만 영향을 줬다. U26 뒤에는 **완료 인텐트**가 traced에서 before-tracing으로 바뀌고 끊김 수가 보조 글자로 내려간다. 추적 기록이 실제로 있는 인텐트가 "도입 전"이 되므로 FR6.4 불변식과 AC6.3.3(표시 불변), FR6.3(실패를 숨기지 않음)에 어긋난다. 끊김 160처럼 큰 실측 사례일수록 이 상한에 걸릴 가능성이 크다. | 다음 둘 중 하나를 고르고 규칙에 적는다. (가) 같은 읽기 결과에 construction 경로의 `too-many-files`·`too-large`·`unreadable-file` 같은 읽기 문제가 있어 코드 생성 파일이 빠졌을 수 있으면 before-tracing 대신 traced로 둔다. 이 경우 같은 스냅샷에서 계산하는 입력 값을 하나 더해야 하므로(예: 코드 생성 기록을 다 읽지 못했음) entities.md의 "필드를 더하지 않는다"도 함께 고친다. (나) 이 경계를 그대로 받아들인다면 FR6.4와 어긋날 수 있다는 점을 요청자에게 알리고 승인을 받아 가정으로 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/functional-design/rules.md > BR243.1 vs BR243.2 (functional-spec.md > W3, 경계·비범위) | 지금 화면 소비자는 "추적 없음" 표시를 traceState가 아니라 `hasTrace`로 정한다(`TraceListPage.tsx` 51~57·141행, `TraceSummaryLine.tsx` 29행, `TraceTab.tsx` 201행은 `=== 'not-yet'`만 본다). 그래서 hasTrace=true이면서 알 수 없는 값이 오면 오늘은 traced처럼 게이지와 끊김이 그려진다. "none 표시로 폴백"이라는 BR243.1을 지키려면 TraceSummaryLine·TraceTab·목록 펼침 상세에 새 분기가 필요하다. 그런데 BR243.2는 이 소비자들에 "새 분기 없음", 기능 명세 경계는 "추적 탭·요약 줄 표시 불변"이라고 적어 두 규칙이 서로 어긋난다. 게다가 기록이 있는(hasTrace=true, roots 있음) 응답에서 "none 표시"가 무엇인지(게이지·나무·끊김 배지를 감추는지, `u9.none` 문구만 보이는지)도 정해져 있지 않아 개발자가 짐작해야 한다. | 소비자별로(목록 줄, 목록 펼침 상세, 요약 줄, 추적 탭) 알 수 없는 값을 받았을 때의 정확한 표시를 하나로 정한다. 예를 들어 "traceState가 없을 때와 똑같이 hasTrace 기준의 기존 표시" 또는 "`u9.none` 문구". 그 분기가 들어가는 파일을 경계에 적고, BR243.2의 "새 분기 없음"은 "before-tracing에 대해서는"으로 범위를 좁혀 두 규칙을 맞춘다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/functional-design/rules.md > BR242.1·BR242.2 | 실제 목록은 열이 나뉜 표다(`TraceListPage.tsx`의 열 toggle·intent·context·topFr·subFr·nfr·broken). 비율 칸은 ProgressBar로 그려진다. 규칙의 "줄 맨 앞"·"비율은 보조 글자"가 어느 열의 어느 칸인지 정해져 있지 않다. 첫 열은 펼침 단추다. ProgressBar를 보조 글자로 바꾸는지(not-yet 선례는 글자로 바꾼다)도 정해져 있지 않다. 목업 4절은 "0/8 · 끊김 160"만 그리고 하위 비율과 NFR 비율은 빠져 있다. | before-tracing 행의 칸별 표시를 적는다. 배지는 intent 열의 이름 앞, topFr·subFr·nfr 칸은 ProgressBar 없는 보조 글자인지 바를 유지하는지, broken 칸은 강조 없는 보조 글자. 하위·NFR 비율을 보이는지도 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/functional-design/functional-spec.md > W2 | 서버는 목록 행을 brokenCount 내림차순으로 정렬한다(`src/server/u9-traceability/index.ts` 553행 부근). 그래서 끊김 160인 도입 전 인텐트는 목록 맨 위에 온다. 줄 하나의 시각 무게를 낮춰도 목록 맨 위가 "실패"로 읽힐 수 있다(FR6.1의 취지). 설계에는 이 점에 대한 결정이 없다. | 정렬을 그대로 둘지 정해서 적는다. C17 정렬 순서는 서버 응답 동작이므로 바꾸려면 NFR7 호환 판단도 함께 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/functional-design/rules.md > BR241.2 | 바뀌는 칸(완료 + 기록 있음 + 코드 생성 기록 없음)은 직전 인텐트가 일부러 traced로 고정했던 칸이다. `tests/u20-trace-chain/server/trace-state.test.ts` 25행 `[true, true, false, 'traced'], // AC7.3.2: a completed intent keeps the chain judgement`, 36~44행은 "세 값 중 하나"를 단언한다. 이 설계는 U20의 AC7.3.2를 이 칸에 한해 대체한다는 사실과 기존 시험 기대값이 바뀐다는 사실을 적지 않았다. | BR241.2나 기능 명세에 "U20 AC7.3.2를 이 칸에 한해 대체함(FR6.2가 요구)"을 적는다. 기존 결정표 시험 행과 "세 값" 단언이 네 값으로 바뀐다는 점(단언 수는 줄이지 않음)도 코드 계획에서 다루도록 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/functional-design/functional-design-questions.md > Assumptions 1 | 정의 전체가 "실측 사례에는 코드 생성 추적 파일이 없다"는 가정에 기대고 있다. 그런데 실측 데이터는 저장소에 넣을 수 없어 이 설계 안에서는 확인되지 않았다. 확인 단계도 정해져 있지 않다. 첫 번째 Major 지적의 상한 문제가 겹치면 사례가 "옳은 이유가 아닌 이유로" 도입 전으로 분류돼 통과한 것처럼 보일 수도 있다. | Code Generation이나 Build and Test에서 실제 모드로 로컬 실행해 두 사례의 판정과 읽기 문제 유무를 확인하고, 그 결과를(사내 데이터 자체는 커밋하지 않고) 요약에 남기는 단계를 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/functional-design/rules.md > BR243.2 | BR243.2는 목록 줄 밖 소비자로 추적 탭과 요약 줄만 든다. 같은 `/trace` 화면 안의 목록 펼침 상세(`TraceListPage.tsx` 225행 이후, 게이지와 끊김을 그린다)는 빠져 있다. 그래서 도입 전 행을 펼치면 끊김이 크게 보인다. 이 경계는 unit-of-work.md U26이 뒷받침하지만, FR6.1 본문("실패로 읽히지 않게")이 목록 줄보다 넓다는 점은 사람이 따져볼 일이다. | 목록 펼침 상세를 BR243.2의 소비자 목록에 넣어 불변인지 명시하고, 상세 화면의 완화가 이번 범위 밖이라는 결정을 요청자가 확인하도록 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조 — 판정 분기 (`trace-state.ts` 45~49행) | PASS | 현재 none(!hasTrace), not-yet(!completed AND !cg), 그 밖 traced. 신설 분기를 넣으면 바뀌는 칸은 (completed, hasTrace, !cg) 하나뿐이다. BR241.2의 주장이 맞다. |
| 코드 대조 — 네 경로 (`routes.ts` 166행, `index.ts` 537행, `readChain`·`readSummary`·`summarize`의 캐시 재사용) | PASS | 판정 호출은 두 곳이고, 둘 다 같은 `decideTraceState`를 쓴다. 캐시 재사용은 저장된 `hasCodeGenTraceability`를 나른다. BR241.4의 구조 주장이 맞다. |
| 상류 대조 — C46 | 대체로 PASS | 열거 값 추가, 네 경로, 알 수 없는 값 폴백, 기존 값 불변이 모두 규칙에 담겼다. 다만 폴백의 정의가 모자란다(두 번째 Major). |
| 상류 대조 — R-11 순서 | PASS | 정의(질문 파일 근거 1, BR241.1), 규칙(BR241.2), AC6.2.1·AC6.3.2 갱신(기능 명세) 순서가 지켜졌다. 갱신된 AC가 정의·규칙과 맞는다. |
| 목업 4절 대조 | PASS | 끊김은 비표시가 아니라 보조 글자이고, 배지 문구는 단독이다. BR242.2·BR242.3과 일치한다. |
| 샘플 데이터 — AC6.3.3 | PASS | 완료된 데모 인텐트(`260810-usage-metrics-pipeline`, `260902-order-history-export`)는 코드 생성 추적 파일이 있다. 코드 생성 기록이 없는 `261020-refund-automation`은 미완료(Running)라 not-yet 그대로다. 샘플 표시는 바뀌지 않는다. |
| traceability.json 대상 대조 | PASS | coverage와 reverse의 모든 BR id(BR241.1~4, BR242.1~4, BR243.1~3)가 rules.md에 있다. |
| 스테이지 검증 도구 | 실행 안 함 | 스테이지 정의를 이번 회차에 열지 않아 정의가 지정한 검증 도구는 돌리지 않았다. 위의 판정은 코드·상류 대조에 근거한다. |

### Summary

정의 → 규칙 → AC 갱신 순서, 판정 분기, 네 경로, 목업, 추적표는 코드·상류와 맞는다. 승인 전에 따져볼 것은 두 가지다. (1) 코드 생성 추적 파일이 상한이나 읽기 실패로 빠진 완료 인텐트가 "도입 전"이 되어 FR6.4 불변식에 구멍이 생긴다. (2) 알 수 없는 값 폴백(BR243.1)이 "다른 소비자는 새 분기 없음"(BR243.2)과 어긋나고, 그 표시도 정해져 있지 않다.

**Verdict:** READY
