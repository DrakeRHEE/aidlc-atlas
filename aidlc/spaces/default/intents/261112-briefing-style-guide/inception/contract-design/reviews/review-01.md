## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-12T12:25:55Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/contract-design/contract-summary.md > C55 FactPack (`asOf`, `stale`, 해시 줄) | FactPack은 `asOf`(기준 시각 ISO)를 싣는데, 해시에서 어느 필드를 빼는지 적혀 있지 않다. 안 stale일 때 `asOf`가 스냅샷의 읽은 시각이면 5분 자동 다시 읽기마다 packHash가 바뀐다. 그러면 ADR-005와 FR3.5의 통과 조건(같은 내용이면 자동 다시 읽기 뒤에도 다시 부르지 않음)이 깨지고, C52의 `pack-changed` 409도 불필요하게 자주 난다. | C55에 해시 입력 규칙을 한 줄로 못박는다. 예: 안 stale일 때 `asOf`는 해시에서 제외하거나 읽은 시각이 아니라 내용에서 나온 값만 쓴다. `stale`·`staleAsOf`가 해시에 드는지도 적는다. 그리고 "자동 다시 읽기 뒤에도 같은 해시"를 계약 시험 항목으로 둔다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/contract-design/contract-summary.md > C50 BriefingState(`generating`·`done`·`failed`), C52 | `generating`의 "같은 키 작업"에서 키에 packHash가 드는지 정해져 있지 않다. 작업 도중 데이터가 바뀌어 지금 packHash가 달라지면, 화면이 `generating`·`ready`·`done(dataChanged)` 중 무엇을 받는지와 옛 해시 작업의 결과가 어디에 저장되는지가 계약만으로는 결정되지 않는다. `failed`와 `blocked`가 "지금 키"에 묶이는지도 같다. 1초 조회와 두 탭 합류(AC3.4.4)는 이 전이에 의존한다. | C50에 상태 전이 규칙을 짧게 더한다. 작업 키와 결과 키가 packHash를 포함하는지, 도는 도중 해시가 바뀌면 옛 작업 결과가 `done`+`dataChanged`로 보이는지, `failed`·`blocked`가 어느 키에 붙는지를 적는다. 값은 FD에 두어도 되지만 전이 규칙은 계약에 둔다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/contract-design/contract-summary.md > C57 ReadIssueReason(`over-cap`) | `over-cap`을 `ReadIssueReason`에 더한다고만 적었다. 지금 코드는 `src/shared/contracts/common.ts`의 `UNREADABLE_REASONS` 목록에 든 이유만 `unreadableLines`로 세므로, 목록에 더하지 않으면 새 이유가 읽지 못한 기록 수에 안 잡힌다. | C57에 `UNREADABLE_REASONS`에 `over-cap`을 더하는 일(또는 일부러 빼는 이유)을 적는다. 기존 `too-large`와의 구분 기준도 한 줄 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/contract-design/contract-summary.md > C63 표(BriefingService 행, U10) | C63은 `ValueInsights.insights(scope)`를 쓴다고 하지만 지금 코드의 `insights()`는 `intentKey: string \| null`만 받는다. 스페이스 범위 문이 없다. 열린 질문 C63이 "더하기만 하는 문 함수"로 열어 두긴 했지만, 이 경우는 이미 확인되는 차이다. | U10 행에 `insights`가 스페이스 범위를 받지 않는다는 사실과, 스페이스 사실을 인텐트 합산으로 만들지 새 문 함수를 더할지를 U33 FD 결정으로 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/contract-design/contract-summary.md > C52 검사 순서 | C52는 검사 순서에 "해시 일치" 단계를 샘플·꺼짐 뒤에 넣었다. interaction-spec 1.5에는 없는 단계이고, 캐시 적중 응답에 해시 불일치가 어떻게 작용하는지(해시가 다르면 캐시를 보기 전에 409)도 드러나지 않는다. 같은 순서라고 적은 문장과 어긋난다. | "interaction-spec 1.5에 해시 일치 단계를 더함"이라고 차이를 적고, 1.5 쪽 갱신 여부를 정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/contract-design/contract-summary.md > C50 GET `/briefings` (packHash, 1초 조회) | `generating` 동안 1초마다 부르는 GET이 매번 입력을 모아 사실 묶음과 해시를 다시 만든다(필수 필드 packHash). 열린 질문은 캐시 적중 300ms만 다루고 조회 반복 부하는 다루지 않는다. 또 GET의 `lang`이 필수인지 선택인지 적혀 있지 않은데 응답의 `lang`은 필수다. | NFR Design 질문에 1초 조회 때의 비용(해시 재사용 또는 작업 중에는 마지막 해시를 돌려주기)을 더한다. GET `lang`의 필수 여부와 빠졌을 때의 동작을 정한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/inception/contract-design/contract-summary.md > C58 `withStableSnapshot` 시그니처 | `gather: () => Promise<I & { snapshotId: string }[]>`는 우선순위상 `I & (… [])`로 읽혀 `compute(…, inputs: I)`와 맞지 않는다. 정확한 이름은 FD라고 했지만, 문 아홉 곳을 옮길 때 기준이 될 모양이 모호하다. | `Array<I & { snapshotId: string }>`인지 단일 값인지 정한다. 입력이 여러 문에서 오면 `inputs`의 모양도 같이 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| (이 단계에 지정된 검증 도구 없음) | 실행하지 않음 | 대신 지금 코드를 직접 대조했다. `ErrorCode`·`Meta`·`MAX_KEY_LENGTH`는 `common.ts`와 맞고, `apiSend`는 202를 성공으로 다루며 10초 한도(`REQUEST_TIMEOUT_MS`)가 계약 설명과 같다. `app.ts`는 GET에는 Host만, 쓰기에는 Origin도 검사해 C51 GET·C52 POST 논리와 맞는다. `DecisionIndex.view()`와 `stageChecklist`는 있고, `insights`는 스페이스 범위가 없다(위 Minor). |

### Summary

계약 열여섯 개는 기존 `{ data, meta }`·`ErrorCode`·Origin 검사와 맞고 더하기만 하는 호환 규칙도 일관된다. 결과 코드를 200·202 안에 두는 결정과 202 + 1초 조회도 지금 클라이언트와 맞는다. 승인 전에 비중 있게 볼 곳은 packHash가 자동 다시 읽기에 흔들리지 않는다는 명시(C55)와 `generating` 중 해시가 바뀔 때의 상태 전이(C50)다. 둘 다 계약에 한두 줄만 더하면 되고, 나머지는 Functional Design에서 닫을 수 있다.
