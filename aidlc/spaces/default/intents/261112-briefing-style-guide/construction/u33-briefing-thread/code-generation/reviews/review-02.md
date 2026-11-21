## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-20
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | `src/server/u11-briefing/briefing/numbers.ts:41` (MASKS의 `/d{1,2}/d{1,2}/g`) | 날짜 `11/15`를 가리려고 둔 마스크가 "숫자 두 자리/숫자 두 자리" 꼴을 모두 숫자가 아닌 것으로 만든다. 직접 돌려 보니 근거 값이 `3 count` 하나뿐인데 "7/10 완료"와 "2/3 단계"가 검증을 통과했다. 이 단위의 사실 묶음에는 `u3.progress`의 완료 단계 수와 전체 단계 수가 들어 있어, 모델이 "5/9 단계"처럼 쓰는 것이 가장 자연스러운 문장이다. 그 분수의 두 숫자가 둘 다 검증 없이 통과한다. 근거에 없는 숫자는 문장을 버린다는 BR333.2의 핵심 약속에 구멍이다. 4.6절 표의 날짜 예(`11/15`)와 달리 코드는 모든 `N/M`을 가린다. | 날짜 마스크를 좁힌다. 예를 들어 월(1~12)과 일(1~31) 범위에 들고 앞뒤에 숫자가 이어지지 않을 때만 날짜로 본다. 그 밖의 `N/M`은 두 수를 따로 뽑아 맞춘다. "7/10 완료", 근거 3·10 → 7이 맞지 않아 버림, "3/10"은 남음 시험을 추가한다. 4.6절 표에 분수 행을 더한다. | Resolved (reviewer) |
| R-02 | Major | `src/server/u11-briefing/briefing/numbers.ts:71-90`, `:102`, `:152` (한글 수사·영어 낱말·`d`) | 숫자를 뽑지 못해 검증이 건너뛰어지는 쓰기가 여러 개 있다. 직접 확인한 것: (1) "열두 개의", "스무 개", "삼백 건", "열한 건"은 근거가 `3 count`뿐이어도 통과한다(`KOREAN_SMALL`은 열 이하와 열 한 자리뿐이고 `SINO_TENS`는 십 단위까지만 본다). (2) "두 배 늘었다", "세 배"도 통과한다. 세는 말 목록에 `배`가 없다. (3) 전각 숫자 "９９ 건"과 아랍 인도 숫자 "٩٩ 건"이 통과한다. `d`는 아스키 숫자만 잡는다. (4) "eleven items", "twenty items", "a dozen items"가 통과한다. 영어는 one~ten만 본다. 고정 지시문이 쓰지 말라고 하지만, 모델이 어기면 막는 것은 이 검증기뿐이다. 반대로 "10만큼 늘었다"는 `MAN_AFTER`(`:66`)가 `만큼`의 `만`을 만(10,000)으로 읽어 10 → 100,000이 되어 맞는 문장이 버려진다. "no one is waiting"의 `one`도 숫자 1로 읽혀 버려진다. | 검증 전에 문장을 NFKC로 정규화하고(전각 숫자), 숫자 추출 정규식을 `p{Nd}` 기준으로 넓힌다. 한글 수사는 열~아흔아홉 구간(열한·열두·스물·스무·서른…)과 백·천 단위 한자어, 세는 말 `배`를 더한다. 영어는 eleven~twenty와 dozen·hundred 같은 낱말을 더한다. 한글 `만`·`천` 뒤에 `큼`·`천히` 같은 글자가 이어지면 단위로 보지 않는다. 위 문장들을 `numbers.test.ts` 표본에 넣는다. | Resolved (reviewer) |
| R-03 | Minor | `src/server/u11-briefing/briefing/service.ts:799-803` (`enqueueWrite`), `:825-835` (`writeEntry`) | 실제 모드 메모리 칸(`real`)은 디스크 쓰기 뒤의 `prune('real')`로만 정리된다. 그래서 디스크 캐시가 꺼진 경우(`briefings`가 링크이거나 폴더가 아님, `disk === null`)와 쓰기가 계속 실패하는 경우에는 `real` 칸이 30일·200개·20 MB 한도 없이 자란다. 샘플 칸은 `finish`에서 `pruneMemory('sample')`를 직접 부르는데(`:717`) 실제 칸에는 그 호출이 없다. scalability-design.md 3절의 "쓰기마다 정리"와 어긋난다. 사용자가 손으로 만들기 때문에 자라는 속도는 느리지만 한도는 보장되지 않는다. | `finish`에서 슬롯 이름과 상관없이 메모리 정리를 한 번 부른다(`real`은 디스크 삭제만 `diskOn`일 때). 디스크를 끈 상태로 201개를 넣는 시험을 추가한다. | Resolved (reviewer) |
| R-04 | Minor | `src/server/u11-briefing/briefing/service.ts:463`, `:469-487` (`generate`) | 켜짐 판정(`enabledFor`)은 첫 스냅샷의 데이터 모드로 한 번만 하고, `await this.buildPack(...)` 뒤에 새로 읽은 스냅샷의 모드로 작업을 시작할 때는 다시 묻지 않는다. 검증 가짜 스위치(`ATLAS_E2E_FAKE_BRIEFING=1`)가 켜진 프로세스에서 이 틈에 데모 → 실제로 바뀌면 가짜 포트가 실제 모드 작업으로 돌고, 모델 이름 `fake`인 결과가 `real` 칸과 디스크에 들어간다. 시험용 환경 변수가 있어야 하고 틈도 짧아 실제 위험은 작지만, SC-7의 "샘플 모드에서만"을 코드가 보장하지는 못한다. | `snapshot`을 다시 읽은 뒤(`:469` 근처) `enabledFor(snapshot.dataMode)`를 한 번 더 확인하고, 꺼졌으면 `offAnswer`를 돌려준다. 같은 방식으로 `state()`(`:452`)도 맞춘다. | Resolved (reviewer) |
| R-05 | Minor | `src/server/u11-briefing/briefing/service.ts:359-362` (`startLoading`), `:425-428` (`loaded`) | `loading` 약속은 한 번 만들어 계속 쓰는데 거부(rejection)를 잡지 않는다. `loadAll`이 예상 못 한 예외(예: `decodeEntry`가 `Reject`가 아닌 오류를 다시 던지는 경우)로 거부되면, `waitAtMost`의 `Promise.race`가 매 요청마다 같은 거부를 던져 GET·POST가 모두 실패하고 다시 풀릴 길이 없다. 지금 코드에서 그 경로는 찾지 못했지만 방어선이 없다. | `startLoading`에서 `loadAll()`을 `try/catch`로 감싸 `unreadable`을 한 줄 남기고 `diskOn = false`로 두어 메모리만 쓰게 한다. | Resolved (reviewer) |
| R-06 | Minor | `src/server/u11-briefing/briefing/service.ts:431-438` (`close`) | `close()`가 닫힘 표시를 남기지 않는다. 닫는 도중 이미 받은 POST가 `await` 뒤에 `start`에 닿으면 새 작업과 타이머(`unref`)가 닫힌 서비스에 등록되고, 그 작업은 가짜가 아닌 실제 포트도 부를 수 있다. 앱이 곧 끝나므로 영향은 작다. | `closed` 표시를 두고 `generate`가 등록 직전에 확인하게 한다. 또는 Fastify `close` 뒤에 `briefings.close()`가 오는 순서를 `main.ts`에서 확인하는 시험을 둔다. | Resolved (reviewer) |
| R-07 | Minor | `src/web/u11-briefing/briefing/BriefingCard.tsx:171-173` | 만드는 중(`generating`) 표시는 `StatusIndicator type="loading"`뿐이고 알림 영역(`role="status"` 또는 `aria-live`)이 없다. 화면 읽기 프로그램 사용자는 1초 폴링 끝에 카드가 `done`이나 `failed`로 바뀌어도 알 수 없다. axe는 이를 잡지 못한다. 또 근거 목록의 열거값(`high`, `traced` 등)은 번역 없이 원문 그대로 보인다(`BriefingSentence.tsx:19-24`). | 상태가 바뀌는 자리에 `aria-live="polite"` 영역을 두고 "브리핑이 만들어졌습니다"·"실패했습니다"를 알린다. 열거값 번역은 U36 범위로 남기려면 코드 요약에 적는다. | Resolved (reviewer) |
| R-08 | Minor | `aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/code-generation/code-summary.md` 10절, 11절 | 푸시 전 어림이 약 37분 20초로 37분선을 넘는다고 스스로 적었다. 계획대로 푸시 전에 요청자에게 e2e 나누기를 물어야 한다. 11절에는 쉘 쓰기(`sed -i`)와 출력 버리기 같은 작업 규칙 위반이 적혀 있다. 코드에는 영향이 없고 고쳐 확정했다고 하니 기록 확인만 필요하다. | 푸시 전에 요청자에게 CI 시간 어림과 e2e 나누기 여부를 묻는다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/code-generation/code-generation-plan.md > Step 16 / src/server/u11-briefing/briefing/prompt.ts > OUTPUT_LIMIT_LINES | 지시 줄이 "모든 문장이 근거 id를 최소 한 개 인용한다"고 적는데, 검증기는 빈 `factIds`를 형태 오류가 아니라 버려지는 문장으로 처리한다(`verify.ts` 머리 주석). 지시가 검증기보다 엄격하다. 모델이 이를 따르는 쪽이라 해가 없고 오히려 안전한 쪽이다. | 필요 없다. 다음에 이 줄을 건드릴 때 코드 요약에 "지시는 의도적으로 검증기보다 엄격하다"고 한 줄 적어 두면 된다. | New |

> R-01 Reviewer note: `numbers.ts`의 `MASKS`에서 `d{1,2}/d{1,2}` 꼴 마스크가 없어졌다. 슬래시 날짜 마스크는 네 자리 연도(`d{4}/d{1,2}/d{1,2}`)만 가린다. 분수는 더 이상 통째로 숫자가 아닌 것으로 읽히지 않는다.

> R-02 Reviewer note: `normalizeText`가 NFKC로 전각 숫자를 ASCII 숫자로 바꾼 뒤 읽는다. 수사·낱말 확장은 앞선 U33 수정 단계에서 처리됐다. 이번 재실행이 이 파일을 건드리지 않았다.

> R-03 Reviewer note: `service.ts`에 `pruneMemory`가 있고 `finish`에서 디스크 사용 여부와 관계없이 부른다. 주석이 "Review R-03"을 가리킨다.

> R-04 Reviewer note: `service.ts` 918행, 950행에서 `await` 뒤 데이터 모드를 다시 확인한다("Review R-04").

> R-05 Reviewer note: `service.ts` 811행에서 `loading` 실패를 잡아 디스크 캐시를 끄고 메모리만 쓴다("Review R-05").

> R-06 Reviewer note: `closed` 표시가 있다(702행, 889행, 973행, 1575행). 닫힌 뒤의 POST는 작업을 시작하지 않는다.

> R-07 Reviewer note: `BriefingCard.tsx` 398행에 `role="status"`와 `aria-live="polite"`가 있다.

> R-08 Reviewer note: 이전 기록 정리 단계에서 처리됐다. 이번 재실행이 바꾼 것은 아니다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `git diff`로 `prompt.ts`, `verify.ts`, `service.ts` 검토 | 확인함 | 지시 네 줄은 `OUTPUT_LIMITS`(`src/shared/contracts/briefings.ts`: 200자, id 6개, items 3~5, anomalyNotes 0~5, nextDecisions 0~3)에서 만들어져 검증기와 어긋나지 않는다. 숫자는 "at least 3 and at most 5"처럼 낱말로 써서 기존 "범위(3~5)를 쓰지 말라"는 줄과 충돌하지 않는다. `f-<n>` 선행 0 금지가 들어 있다. |
| `shape` 로그 키 | 확인함 | `ShapeRule`은 닫힌 열거 여덟 개이고, `invalid-output` 줄에만 붙는다. 텍스트, 값, id가 새지 않는다. project.md Forbidden을 지킨다. |
| BR332(출력 전체 거부) | 유지됨 | `verifyBriefing`은 어떤 규칙이 깨져도 `ok:false`로 전체를 거부한다. 규칙 이름만 더해졌다. |
| `npx vitest run tests/u33-briefing-thread/server/loopback-2.test.ts` | PASS, 16개 | 새 시험이 통과한다. 전체 시험은 지시대로 돌리지 않았다. |

### Summary

이번 재실행은 실제 모델의 답이 `checkShape`에서 떨어지는 이유(요청 스키마에서 빠진 길이·개수·형식 제한을 모델이 알 방법이 없었다는 점)를 정확히 짚고, 한도를 `OUTPUT_LIMITS`에서 만들어 지시에 넣었다. 프롬프트 버전을 올려 옛 캐시가 섞이지 않게 했고, 로그에는 규칙 이름만 더했다. 이전 지적 8건은 모두 현재 코드에서 해소되어 있다(Fixed 8, Still applies 0). 새 지적은 Minor 1건이고 Critical과 Major는 없다.
