## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-13T05:20:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u32-anomalies/code-generation/traceability.json > coverage 항목 AC1.3.2 | 이 항목은 `status: "Deferred"`이고 `target`이 파일 경로가 아니라 설명 문장이다(다른 67개는 모두 실제 파일로 풀린다). 이 단위에 모델 클라이언트가 없어 U33으로 넘긴 것은 코드 요약 7절과 맞다. 다만 경로가 아닌 값은 추적성 검사가 깨진 참조로 읽을 수 있다. | `target`을 U33의 실제 산출물 경로나 단위 식별자로 바꾸거나, 이월 항목을 별도 필드로 옮긴다. 이월 사실은 코드 요약 7절에 이미 있으므로 그대로 둔다. | New |
| R-02 | Minor | tests/u28-visual-polish/server/empty-state-places.test.ts:42 | 시험 이름이 "unresolved clones only (BR263.1)"인데, 이제 단언은 `people.unresolved`와 `anomalies.none` 둘을 기대한다. 단언 수는 그대로여서 팀 규칙(기대값만 고치고 단언 수 유지)은 지켰다. 이름이 사실과 달라졌다. | 시험 이름을 "긍정 톤은 확인 자리와 특이점 없음 자리에만 준다"로 바꾸고, 두 번째 항목이 U32 BR326.2에서 왔음을 이름이나 주석에 남긴다. | New |
| R-03 | Minor | tests/u32-anomalies/server/perf/anomalies.perf.test.ts > "judges 2,000 intents within 100 ms ..." | 1,000개와 2,000개 판정의 중앙값 비율(실측 1.79, 한도 2.5)은 7.7ms와 13.8ms 같은 한 자리 ms 값끼리 나눈 것이다. 5회 중앙값이라 GitHub Actions에서 GC 하나로 비율이 흔들릴 수 있다. 비율 단언에는 CI 배수가 적용되지 않는다. 팀 규칙(한도를 올리지 말고 측정을 안정시킨다)에 따라 측정을 안정시켜야 한다. | CI에서 흔들리면 한도를 올리지 말고 측정 횟수를 늘리거나 판정을 여러 번 묶어 재서 비율을 안정시킨다. 첫 푸시 뒤 CI 값을 코드 요약 3절 표 옆에 남긴다. | New |
| R-04 | Minor | src/server/u11-briefing/anomalies/scope.ts:107-113 (`ownerOf`) | 경로 `aidlc/spaces/<space>/intents/<folder>`처럼 인텐트 폴더 자체를 가리키는 읽기 문제(경로 길이 5)는 `parts.length >= 6` 조건에 걸려 `intent === null`이 된다. 그러면 그 스페이스의 모든 인텐트가 partial로 보인다. BR322.3은 어느 쪽도 아니면 출처 전체라고 하므로 보수적인 쪽으로 틀리고, 0건을 읽음 완료로 잘못 보이게 하는 방향은 아니다. 다만 인텐트 범위의 partial이 부정확할 수 있다. | 길이 5 경로를 그 인텐트 폴더로 귀속하는 한 줄을 더하고 시험 한 건을 추가한다. 또는 현재 동작을 BR322.3 해석으로 코드 주석에 남긴다. | New |
| R-05 | Minor | src/server/u11-briefing/anomalies/service.ts:201, 408-411 (`waitingStagesOf`) | 승인 대기 판정이 단계 이름만 쓴다(체크리스트 `?` 표시가 단계 단위). 한 단계에 열린 단위 실행이 여럿이면 `?` 표시 하나로 그 단계의 열린 실행이 모두 결정 대기로 읽히고, 체류(BR321.1)는 빠진다. 대상 키가 단위까지 포함하므로 결정 대기 줄이 단위마다 생긴다. 현재 기록 모양에서 이 경로가 실제로 나오는지는 확인하지 못했다. | 단위 실행이 있는 기록에서 의도한 동작인지 확인한다. 의도라면 주석과 시험 한 건으로 굳히고, 아니라면 `r.outcome === 'awaiting-approval'`일 때만 단위 실행에 적용한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u32-anomalies` | PASS, 13파일 92개 | 코드 요약의 server 92와 같다 |
| `npx vitest run --project web tests/u32-anomalies` | PASS, 4파일 16개 | 코드 요약의 web 16과 같다 |
| `npm run typecheck` | PASS (세 tsconfig) | 타입 오류 없음 |
| `npm run lint` (eslint + prettier) | PASS | 경계 규칙 47개가 걸린 상태에서 위반 없음 |
| traceability.json 대상 경로 확인(스크립트) | 68개 중 67개가 실제 파일로 풀림. 나머지 하나는 AC1.3.2(Deferred, 위 Minor) | 유일한 미해결 항목이 문서화된 이월이다 |
| e2e, `npm run verify` | 실행하지 않음(지시에 따라 지휘자가 체크포인트에서 돌림) | e2e 명세는 읽어서 `watchProblems`와 `test.use({ channel: 'chromium' })`를 쓰는 것만 확인했다 |

### Summary

규칙·보안·신뢰성을 코드에서 직접 대조했고 Critical·Major 결함은 없다. `detect.ts`는 시계·파일·네트워크가 없는 순수 파일이고, 임계값과 심각도는 `ANOMALY_RULES` 한 표에서 온다. 비교는 밀리초·센트·건수 원값으로 하며(BR321.1~321.9, BR323.2·323.3 일치), 시간 종류는 실행마다 하나만 낸다(BR324.1). `service.ts`는 마지막 비교(`snapshotId`, 비용·추적 답) 뒤부터 return까지 `await`가 없고 목록은 현재 스냅샷일 때만 보관한다. 404는 문을 읽기 전에 나고, 400은 닫힌 질의에서 고정 필드명으로 나가며, 모든 답이 no-store다. 로그 넷에는 숫자와 고정 이름만 있고 행 제목·라벨·키는 없다. deferred-backlog는 첫 칸만 읽고 64 KiB와 엄격 UTF-8로 제한하며, cursor 재사용 시 읽기 문제도 다시 나온다. 데모 파일은 지어낸 값뿐이다.

편차 다섯은 승인된 요구를 조용히 바꾸지 않았다.

- **편차 2(12번째 빈 상태 자리)**: U32 BR326.2가 긍정 톤을 직접 요구하므로 근거가 있다. U28 시험의 단언 수는 그대로다. 시험 이름만 낡았다(Minor).
- **편차 4(읽기 상태가 세는 문제)**: BR322.3이 열거한 읽기 실패(too-large·읽기 오류·해석 실패)와 일치한다. 중복 항목과 플러그인 폴더를 빼는 것은 읽기 실패가 아니라는 설명이 타당하고, 시험이 있다.

같은 이유로 편차 1, 3, 5도 기존 설계와 어긋나지 않는다. 시험은 의미 있는 단언을 갖고, perf는 예열 1회 뒤 5회 중앙값이며 CI 배수 2배, perf 프로젝트 전용, server 제외를 지킨다. 남은 항목은 모두 Minor다.
