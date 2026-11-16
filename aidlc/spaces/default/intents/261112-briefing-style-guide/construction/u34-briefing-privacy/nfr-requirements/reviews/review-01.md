## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/nfr-requirements/security-requirements.md > NFR2.347 (also reliability-requirements.md > NFR6.341, observability-requirements.md > NFR2.3491) | 사람 문이 던지거나 다른 스냅샷을 돌려줄 때의 응답을 모두 "U33 `BriefingRetryError`"로 적었다. 지금 코드에서는 둘이 다르다. `service.ts`의 `buildPack`은 `withStableSnapshot`으로 5번 다시 시도한 뒤 스냅샷이 계속 다를 때만 `BriefingRetryError`(409 `READ_IN_PROGRESS`)를 던진다. 문이 던진 오류는 `withStableSnapshot`을 그대로 지나 `http/app.ts`의 오류 처리기로 가서 500 응답이 되고, `request failed` 줄에 오류 이름과 코드만 남는다. 이 기준대로는 "문이 던짐 → BriefingRetryError" 시험을 쓸 수 없다. NFR2.3491의 "지금 실패 줄"도 어느 줄을 가리키는지 정해지지 않았다(`briefing-*` 로그 줄에는 실패 줄이 없고, 500 줄은 앱 공통 줄이다). | 두 경우를 나눠 적는다. (a) 다른 스냅샷: 5회 재시도 뒤 409 `BriefingRetryError`. (b) 문이 던짐: 500(또는 사람 문 오류를 따로 감싸 409 등으로 바꾼다고 정하면 그 코드)과 `request failed` 줄. 시험 기대값(상태 코드·로그 줄 모양)을 하나로 못박는다. 사람 문이 `HttpError`를 던지면 그 message가 그대로 로그에 남으므로(`app.ts`), 사람 문은 이름 글이 든 message를 던지지 않는다는 조건도 더한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/nfr-requirements/security-requirements.md > NFR2.341, NFR2.343 | NFR2.341("데모의 모든 스페이스와 인텐트 5개 이상의 사실 묶음 JSON")과 NFR2.343 (3) 캐시 파일 바이트는 실제 데모 기록과 실제 디스크 캐시 저장소를 이은 시험 틀이 있어야 본다. 지금 U33 틀(`fixtures/briefing-doors.ts`, `briefing-world.ts`)은 가짜 문과 지어낸 세계뿐이고 `disk: null`을 쓴다. 사람 문(2,000명 세계, 마크업으로 나뉜 이름 포함)을 만드는 틀도 없다. 이 틀이 누구 몫인지, 어떻게 데모 기록을 읽는지 적혀 있지 않아 "표본은 시험이 데모 기록을 읽어 고른다"가 어떻게 되는지 알 수 없다. | NFR9.343에 새 시험 틀을 명시한다. 사람 문 틀(U3 `PeopleIndex` 모양), 데모 기록을 읽는 틀(`createBriefingCacheStore`를 임시 폴더에 두는 실제 디스크 포함), 다섯 곳을 한 번에 훑는 도우미를 적는다. 데모 기록을 못 쓰면 표본 20개의 출처를 지어낸 기록으로 바꾸고 판정 기준을 고친다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/nfr-requirements/security-requirements.md > NFR2.343 (5), NFR2.344 | (5) "미리보기에 실을 묶음(C51은 U36)"은 (1)과 같은 묶음이라 이 단위에서 따로 볼 것이 없다. NFR2.344는 "디스크에 쓰는 코드 경로가 캐시 코덱 하나뿐"을 코드 검토로 확인한다고 했는데, 이것은 시험이 아니다. u11-briefing 블록이 이미 fs 가져오기를 막으므로 린트 경계 시험(U33 `lint-boundaries.test.ts`)으로 증명할 수 있다. | (5)는 "U36이 같은 묶음을 쓰는지는 U36이 시험한다"로 줄이거나 지운다. 디스크 경로 판정은 린트 경계 시험과 캐시 코덱 입력 시험으로 바꾼다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/nfr-requirements/performance-requirements.md > NFR8.341 | 웹 쪽은 `shared/contracts/index.ts`를 타입으로만 가져온다(`BriefingCard.tsx`, `BriefingSentence.tsx`, `use-briefing.ts`가 `import type`). `FACT_SUBJECT_KINDS` 같은 상수를 쓰는 웹 파일도 없다. 그래서 `briefings.ts` 상수는 진입에 들어가지 않을 것이고, "+60B 이하 잡음 정도"라는 전제는 근거가 없다. 한도(709,610B)에는 영향이 없다. | "공유 계약의 상수는 웹이 값으로 가져오지 않아 진입 변화는 0B 기대, 코드 생성 첫 단계에서 Node 22·24로 재서 확인"으로 고친다. 값 가져오기가 생기면 그 파일을 코드 요약에 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/nfr-requirements/tech-stack-decisions.md > NFR9.342 | `fact-pack.ts`는 U33 소유(PATH_TARGETS)이고 U33 시험만으로 95%를 지켜야 한다. U34가 그 파일에 분기를 더하면 U33 시험은 그 분기를 덮지 못한다. "덮이는지 확인한다"만 있고 어떻게 하는지가 없다. 새 perf 파일이 `vitest.config.ts` perf `include`에 들어가야 한다는 말도 없다. | 새 순수 파일로 떼어 U34가 소유하고 `fact-pack.ts`에는 호출만 남기거나, `fact-pack.ts`의 소유를 U33+U34로 바꾸는 쪽을 NFR 설계에서 반드시 정한다고 적는다. perf 시험 새 항목은 `tests/u34-briefing-privacy/server/perf/`에 두고 perf `include`에 더한다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/nfr-requirements/performance-requirements.md > NFR1.342, NFR1.343 | 40ms 근거("warm GET 300ms 안에서 200ms 넘게 남긴다")는 어림이다. warm GET은 요청마다 `buildPack`을 다시 돌리므로 40ms가 warm 300ms 안에 들어가는 것은 맞다. 다만 이름 찾기 방식이 정해지지 않았고(NFR1.345), 되돌리기 "1ms 수준"은 따로 재지 않는다. 한도를 못 지키면 코드 생성 중에 한도를 올리고 싶어질 수 있다(팀 관행은 올리지 않음). | 이름 찾기 방식(색인·접두 사전 등)을 NFR 설계 안에서 고르고 실측한 값을 40ms 근거로 남긴다고 적는다. 되돌리기는 `ms` 한도 대신 응답 하나의 중앙값을 perf 시험에서 한 줄로 기록한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/nfr-requirements/traceability.json | NFR1~NFR12가 모두 덮여 있고 대상 ID가 요구 파일에 모두 있다. 다만 `NFR2.3491`은 `NFR2.349`의 하위처럼 읽히고 `NFR2.349`+1(`NFR2.350`)과 헷갈릴 수 있다. 기능 설계 BR 규칙(BR341~BR349)을 요구 ID와 잇는 줄은 없다. | ID 꼴은 두어도 된다. `NFR2.350`으로 바꾸는 편이 읽기 쉽다. 가능하면 각 요구 표에 근거 BR 번호 칸을 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| ESLint 정규식 규칙 대조 (`eslint.config.js`) | 막는 것은 `new RegExp`·`RegExp()` 실행 중 생성뿐이고 `js.configs.recommended`는 쓰지 않는다 | 고정 정규식 리터럴의 `\p{L}\p{M}\p{N}`과 부딪치지 않는다. tsconfig target ES2023이라 `u` 플래그도 된다 |
| 진입 묶음 가져오기 대조 (`src/web`) | `contracts/index.ts`를 `import type`으로만 가져온다 | 공유 상수가 진입에 들어간다는 전제는 근거가 없다(Minor 지적) |
| perf 시험 구조 대조 (`vitest.config.ts`, `briefing.perf.test.ts`) | 중앙값 5회, 예열 1회, CI ×2, perf 프로젝트 한 파일씩 | NFR1.341·1.342는 이 구조로 잴 수 있다. 사람 문 틀과 perf `include` 추가는 필요하다 |
| `npx vitest run --project perf tests/u33-briefing-thread` | 읽을 만한 출력이 없어 결과를 확인하지 못했다 | 현재 시간 여유는 직접 확인하지 못했다. 위 판단은 코드 구조 읽기에 바탕한다 |

### Summary

여섯 파일은 NFR1~NFR12를 모두 덮고, 0건 판정의 대부분은 시험으로 증명할 수 있다. 큰 흠은 두 가지다. 닫힌 쪽 실패(NFR2.347)가 문이 던지는 경우와 스냅샷이 다른 경우를 한 응답으로 뭉쳐 현재 코드와 어긋나고, NFR2.341·2.343이 요구하는 데모 기록·디스크 캐시·사람 문 시험 틀이 아직 없다. 둘 다 고치면 구현할 수 있다.
