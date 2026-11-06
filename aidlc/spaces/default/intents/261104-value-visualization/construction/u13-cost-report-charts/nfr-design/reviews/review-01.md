## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-design/performance-design.md > 2절 "캐시와 now", 3절 캐시, 7절 성능 시험 | 캐시 조건(`period.to`가 서버 오늘 앞일 때만)은 맞지만 이를 지키는 시험이 없다. `now`를 앞으로 옮겨 열린 실행이 있는 인텐트로 trend의 current와 같은 기간 `/reports/summary` 합계를 비교하는 항목, `to`=어제는 캐시·`to`=오늘은 매번 계산하는 경계 항목이 7절에도 다른 설계 문서에도 없다. 또 캐시 키 `from\|to`가 요청 값(null 가능)인지 기본 기간으로 풀린 값인지 안 적었다. 기본 기간은 `now`에 달린다(`defaultPeriod(dataMode, sample, now, timeZone)`)라 요청 값 그대로면 하루가 지나도 낡은 값이 나갈 수 있다. | 키는 풀린 기간(`from`·`to` 확정값)으로 만든다고 적고, 경계 시험과 열린 실행 비교 시험을 서버 시험 목록에 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-design/performance-design.md > 7절 `charts-scale.test.ts` 데이터, 2절 어림 | 시험 데이터 설명이 지금 `synthWorld`와 안 맞는다. (1) `intents: 2000` 옵션이 없다(크기는 `projects`×`spacesPerProject`×`intentsPerSpace`, 기본값이 2,000). (2) 시각 후처리는 불가능하다. `synthWorld`는 `snapshotOf`로 동결된 스냅샷을 돌려주고, `timeAt`은 2026-01-01부터 300일로 고정이라 옵션 추가(예: 기준일·기간) 없이는 400일로 못 옮긴다. `now`를 고정하면 300일 데이터만으로도 목표 지표를 잴 수 있다. (3) "감사 항목 인텐트당 30"은 `plainPerIntent: 28` + `costPerIntent: 15` = 43에 맞지 않고, "실행이 인텐트당 약 20"은 측정 없는 가정이다. 어림 0.4~0.6초는 이 가정에 걸려 있으나 전환 기준(첫 측정 ≥ 1.2초)이 안전망이라 막는 문제는 아니다. | 옵션 이름을 `synthWorld`의 것으로 고치고, 시각 범위를 바꾸려면 `SynthOptions`에 옵션을 더한다고 적거나 후처리 문장을 뺀다. 감사 항목 수는 43으로 바로잡고 실행 수는 "첫 측정 뒤 기록"으로 쓴다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-design/traceability.json > coverage NFR1.42·NFR1.44·NFR1.45·NFR10.41·NFR10.42, performance-design.md > 머리글 입력 목록 | 다시 쓴 뒤 절 번호가 밀려 추적 대상이 틀렸다. NFR1.42는 "UTC 시 캐시"(없앤 설계)를 가리키고, NFR1.44는 "4절"(지금 4절은 ValueMetrics 문, 화면은 5절), NFR1.45는 "4·6절"(5·7절), NFR10.41·10.42는 "5절"(지금 6절)이다. 머리글은 존재하지 않는 `reviews/review-01.md`를 첫 리뷰 근거로 인용한다(실제 위치는 `.aidlc-engine/reviews/…`). | 추적 표의 절 번호와 NFR1.42 설명을 지금 문서에 맞추고, 머리글 인용은 실제 경로로 바꾸거나 뺀다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 엔진 검증 도구 | 요청에 명시된 도구 없음, 실행하지 않음 | 아래 코드 대조가 그 역할을 했다. |
| `vite.config.ts` 대조 | `initial` 그룹 priority -1, `markdown`·`report-export`는 `includeDependenciesRecursively: false`, 높은 쪽이 먼저 가져간다는 주석 | 새 그룹 priority -2·옵션 설계가 맞다. |
| `routes.ts` 대조 | `invalidField(req, names = QUERY_NAMES)`가 `names`를 받음, `run()`은 이를 안 넘김 | 설계의 `run()` `names` 인자 추가가 작은 변경으로 가능하다. |
| `u8-reports-analytics/index.ts`·`register.ts`·`value-metrics/index.ts` 대조 | `DecisionsDoor`·`CostDoor`·`DirectoryDoor`·`ReportRetryError` 내보냄, `U8Options`가 이미 `reportPeriod`·`directory`를 가짐, `createU8`이 두 인스턴스를 만듦 | `ValueMetricsOptions` 확장과 `AuditTimeSlot` 하나 주입이 구현 가능하다. |
| `totals.ts`·`index.ts` 대조 | 열린 실행은 기간 끝으로 잘려 `now`와 무관, 서버 시간대 하나, 스냅샷 `Object.freeze` | 과거 기간 캐시 조건과 `WeakMap<Snapshot>` 키가 타당하다. |
| `tests/u5-cost/fixtures/synth-cost.ts` 대조 | `intents` 옵션 없음, `timeAt` 300일 고정, 스냅샷 동결 | 새 Minor 2. |
| `scripts/check-bundle.mjs` 대조 | `ENTRY_GZIP_LIMIT` = 709,610, `namedChunk`·`staticReach` 구조 | 3KB 여유(700,015 + 3,072)와 새 검사 구조가 맞다. |

### Summary

판정은 READY다. 첫 검토의 Major 5건은 모두 지금 코드와 맞게 닫혔고(UTC 시 캐시 제거, 과거 기간만 캐시, Snapshot 키 `AuditTimeSlot`, priority -2 그룹, 문 타입·`names` 인자), Minor 7건도 닫혔다. 남은 것은 Minor 3건(캐시 경계·열린 실행 시험과 키 확정, 시험 데이터 설명이 `synthWorld`와 안 맞음, 추적 파일 절 번호와 존재하지 않는 리뷰 경로)이고 모두 문서 수정으로 끝난다.
