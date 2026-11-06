## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/code-generation/code-summary.md > 시험 표 | 코드 요약은 `npx vitest run tests/u12-dashboard-hero`를 "17 파일, 98개 통과"라고 적었다. 이번 검토에서 같은 명령을 돌리자 17 파일, 97개였다. 파일 수는 같고 통과 개수만 하나 다르다. | 요약의 개수를 실제 실행 결과에 맞추거나 차이의 이유(조건부 시험 등)를 적는다. | New |
| R-02 | Minor | tests/u12-dashboard-hero/server/hero-scale.test.ts > "grows with the data" (12배 한도) | 크기 비교 시험의 한도가 12배이고 작성자의 측정은 10.93배다. 여유가 약 10%라 부하가 큰 CI에서 흔들릴 수 있다. 코드 요약도 이 점을 적었고 fix-forward로 다룬다고 했다. 의미 있는 시험이고 `FACTOR`로 환경을 조정하지만, 흔들림 가능성은 남는다. | GitHub Actions(Node 22·24)에서 처음 돌린 결과를 보고, 흔들리면 한도를 올리지 말고 측정 방식(중앙값·반복 수)을 보강한다. | New |
| R-03 | Minor | src/server/u8-reports-analytics/value-metrics/index.ts > hero() 캐시 키 `(snapshotId, mappingVersion, thisWeek)` | 캐시 있음의 앞 일곱 주 추적률은 사람 매핑 버전이 키에 들어 있는 한 맞다. 그러나 커밋 작성자(git 연결)로 `personId`가 바뀌는 경우가 `mappingVersion`이나 `snapshotId` 중 하나로 반드시 드러나는지는 이 코드만으로 확인되지 않는다. 시험은 매핑표 변경만 다룬다. | git 연결이 바뀔 때 U4 슬롯의 `snapshotId` 또는 `mappingVersion`이 바뀐다는 근거를 설계 문서나 시험으로 한 줄 남긴다. | New |
| R-04 | Minor | src/server/u5-cost/ledger/weekly.ts > earliestIsoOf 사전 걸러내기 | `cost.completedAt < earliest`는 완료 시각이 UTC ISO 글자라는 가정에 기댄다. 가정은 `summary()` 쪽과 같은 가정이고 값 같음 시험이 있어 지금은 문제 없다. 완료 시각이 UTC가 아닌 오프셋 표기로 들어오면 조용히 빠질 수 있다. | 가정(UTC ISO)을 U5 번들 타입 주석에 명시하거나 비UTC 표기 입력 시험을 하나 둔다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u12-dashboard-hero` | PASS: 17 파일, 97개 통과 | 계산(고정 입력), 캐시 일치, 경로, 화면 시험이 통과한다. 요약의 98개와 하나 다르다(Minor). |
| `npm run lint` (eslint + prettier) | PASS | 경계 규칙과 value-metrics 순수 파일의 시계 금지 규칙이 위반 없이 통과한다. |
| `npm run typecheck` | PASS | 서버·웹·루트 tsconfig 모두 오류 없다. |
| `npm run verify` | 직접 돌리지 않음 | 작업자가 종료 코드 0을 보고했다. 전체 verify는 이번 검토에서 재실행하지 않았다. |

### Summary

코드와 설계를 직접 읽어 확인했다.
- 계산: BR88.2~BR88.5(계획 승인 제외, 센 실행 규칙, 빈 이유)와 일치한다.
- 한 스냅샷 읽기: id 확인, 5회 재시도, 이후 await 없이 계산하는 순서가 맞다.
- 캐시: 마지막 주 실행별 사건 묶음 보정은 설계와 다르지만 타당하다. 캐시 있음과 없음의 결과가 같다는 시험이 있다.
- 경로: 쿼리 검사, no-store, 로그에 이름·값 없음을 확인했다.
- 화면: 새로고침 중 지난 값 유지, 실패하면 오류로 이동, localStorage 오류 처리가 맞다.
- 기존 시험 변경: 두 건 모두 단언 수가 줄지 않았다.

구조 결함이나 설계와의 어긋남은 찾지 못했고, 위 Minor 네 건만 남는다.
