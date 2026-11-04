## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U5 NFR 설계는 대체로 구체적이고 U4 설계와 결이 같다. NFR1.45~NFR1.51, NFR2.29~NFR2.31, NFR5.7, NFR6.41~NFR6.47, NFR7.12~NFR7.13, NFR8.5, NFR9.12, NFR10.7, NFR11.7이 모두 `traceability.json`에 있고, 앞 단위 기준선 ID는 N/A로만 인용한다. 캐시 열쇠를 snapshotId 하나로 하고 소속은 요청마다 C11 `listIntents()`로 받는 선택은, 묶음이 소속에 의존하지 않는 한 NFR6.43의 의도(조직 지정 저장 뒤 새 값)를 지키며 "열쇠 섞임" 위험도 앞뒤 snapshotId 확인으로 막는다. `IntentSummary`에 `orgKey`·`projectKey`·`spaceKey`·`harness`·`status`가 있어 범위 고르기에 필요한 재료도 충분하다. 다만 스냅샷 맞추기 실패 시 반환하는 "503 BUSY, U1 공통 오류"는 실제 코드에 없는 오류 계약이라 그대로 구현할 수 없다(Major). 그 밖에 구현자가 추측해야 하는 모호한 부분이 몇 가지 있다(Minor).

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-design/logical-components.md > 계층과 스냅샷 맞추기 (의사코드 마지막 줄 `throw snapshot-changing (503 BUSY, U1 공통 오류)`) | 5번 다시 시도해도 스냅샷이 계속 바뀌면 "503 BUSY"를 돌려준다고 하지만, 그런 오류는 없다. `src/server/http/errors.ts`의 `ErrorCode`는 `NOT_FOUND`, `INVALID_INPUT`, `READ_IN_PROGRESS`, `CONFLICT`, `FORBIDDEN_ORIGIN`, `INTERNAL`뿐이다. `app.ts`의 `setErrorHandler`는 4xx가 아니면 모두 상태 500으로 바꾼다(`status = raw >= 400 && raw < 500 ? raw : 500`). 그래서 503은 U1 파일(`app.ts`, `errors.ts`)을 고치지 않고는 낼 수 없고, 그 파일은 선언된 예외 목록(`eslint.config.js`, `vitest.config.ts`, `main.ts` 한 줄)에도 없다. U4의 같은 반복(`index.ts` `view()`)은 평범한 `Error`를 던져 `500 INTERNAL`이 된다. | 실패 방식을 실제 계약에 맞춰 적는다. 선택지 (1) U4와 같이 일반 `Error`를 던져 `500 INTERNAL`로 두고 화면은 칸 단위 '불러오지 못함'으로 처리, (2) 기존 코드 `READ_IN_PROGRESS`를 `HttpError(409, 'READ_IN_PROGRESS')`로 사용(다시 읽는 중이라는 문구가 이미 있음). "503 BUSY" 문구는 `reliability-design.md`·`logical-components.md`에서 삭제하고, 시험에는 "5번 모두 스냅샷이 바뀌면 이 오류가 나온다"를 한 줄 더한다. U7·U8의 `costSummary` 호출자가 같은 예외를 받는다는 점도 적는다. | New |
| R-02 | Minor | construction/u5-cost/nfr-design/security-design.md > NFR2.30 (`U1 CSP의 style-src`) 및 NFR2.29 (`removeAdditional`(U1 Ajv 설정)) | 두 문장이 코드와 다르다. (a) U1 CSP(`app.ts`의 `CONTENT_SECURITY_POLICY`)에는 `style-src`가 없고 `default-src 'self'`만 적용된다. 결론은 맞다: React 클라이언트 렌더링은 CSSOM으로 `style`을 넣으므로 막히지 않고, `DecisionGraph.tsx`가 이미 `style={{}}`을 쓴다. 그러나 근거 문장이 틀렸다. (b) `removeAdditional`은 U1 설정이 아니라 Fastify 기본 Ajv 옵션이며, 스키마에 `additionalProperties: false`가 있어야 모르는 query 이름이 버려진다(U3 `routes.ts`는 그렇게 한다). U5 스키마 설명에는 이 조건이 없다. | 근거 문장을 "CSP에 `style-src`가 없어 `default-src 'self'`가 적용되고, React의 `style` 속성은 CSSOM으로 설정되므로 막히지 않음(기존 `DecisionGraph.tsx`와 같음)"으로 고친다. 보안 설계에 "두 라우트의 querystring 스키마는 `additionalProperties: false`"를 명시하고, 모르는 query 이름이 버려지는 시험을 더한다. | New |
| R-03 | Minor | construction/u5-cost/nfr-design/performance-design.md > NFR1.48, logical-components.md > 비용 칸 | 목록 칸이 "보이는 줄의 키를 모아 한 번 부른다"고 하지만 방법이 없다. C13 칸 구성 요소는 `SlotProps.context`로 자기 줄의 키만 받으므로(`slots.tsx`의 `contextOf(item)`) 형제 줄의 키를 알 수 없다. 또 "U4 `use-load.ts`와 같은 방식, 자리마다 AbortController"라 했지만 실제 `use-load.ts`는 AbortController 없이 `active` 깃발과 `sharedRequest` 맵을 쓰고 키 모으기 기능도 없다. 이대로면 줄마다 요청이 나가 NFR1.48·BR42.1이 깨질 수 있다. | 같은 틱에 들어온 키를 모아 50개·8,000자 단위로 `/cost/intents`를 한 번씩 부르는 배치 로더(중복 제거, `dataVersion` 열쇠로 결과 보관)를 `src/web/u5-cost/api.ts`(또는 `slots/`)에 두는 것으로 명시한다. AbortController를 쓸지 U4처럼 무시 깃발을 쓸지, `use-load`를 복사할지 U4 파일을 import할지(다른 단위 파일 의존 금지)를 정해 적는다. | New |
| R-04 | Minor | construction/u5-cost/nfr-design/performance-design.md > NFR1.45 및 scalability-design.md > NFR1.50, NFR1.51 | 날짜 변환 캐시의 위치가 서로 다르다. 성능 설계는 "변환기는 요청당 하나"이면서 "StageCost의 UTC 날짜 글자를 묶음에서 시간대별로 한 번만 계산해 둔다(시간대 열쇠 Map)"고 한다(기술 스택 결정은 "묶음당 하나"). 이는 "얼린 객체"(NFR1.50)와 "순수 함수 `summarize`"에 맞지 않는 묶음 안 가변 Map이고, 시간대가 프로세스당 하나인데 열쇠 Map이 필요한 이유도 없다. | 변환기와 날짜 글자 캐시를 한 곳으로 정한다. 시간대가 주입되는 시험 때문에 필요하면 `createPeriod`가 가진 요청 단위 Map으로 하고, 묶음은 얼린 채로 둔다. NFR1.45의 800ms 안에 4,000번 변환이 드는지 합성 시험으로 확인한다고 적는다. | New |
| R-05 | Minor | construction/u5-cost/nfr-design/logical-components.md > 경계 규칙, reliability-design.md > NFR11.7·NFR8.5 | ESLint 설계 두 곳이 모호하다. (a) "다른 단위가 `u5-cost/ledger/**`·`u5-cost/index.ts` 외 파일을 import하지 못하게"는 읽기에 따라 ledger를 허용하는 말처럼 보이는데, 신뢰성 설계는 `index.ts`의 `costSummary`만 허용한다. (b) 평면 설정은 같은 파일에 맞는 뒤쪽 블록이 앞 블록의 같은 규칙을 통째로 바꾼다. 현재 `src/server/u[4-8]-*/**` 블록은 `no-restricted-imports`만, U4 블록은 `no-restricted-syntax`만 두고 있어, U5 블록이 U1~U4의 제한(프로세스·쓰기 fs·`u3Internals`·`timeRulesInternals`)에 읽기 fs·네트워크 모듈을 더해 다시 적어야 하고 `ledger/**`용 시계 금지 선택자(`clockSelectors`)는 별도 블록이 필요하다. 문서는 일부만 적었다. | 허용을 "다른 단위는 `u5-cost/index.ts`만"으로 한 문장으로 고친다. 필요한 ESLint 블록을 `eslint.config.js` 목록으로 적는다: ① `src/server/u5-cost/**` — `paths`(프로세스, 모든 fs, `http`·`https`·`net`·`dgram`·`tls` 등과 `node:` 형제) + `patterns`(U4 블록과 같은 네 개) + `no-restricted-globals`(`fetch`, `XMLHttpRequest`, `WebSocket`), `no-restricted-syntax`(동적 로드 + 런타임 RegExp 여부는 정하기), ② `src/server/u5-cost/ledger/**` — ①에 `clockSelectors` 추가, ③ 다른 `u[4-8]-*` 블록과 `src/web/**`에 `**/u5-cost/*` 중 `index.ts` 제외 패턴 추가. 각 규칙을 어기는 임시 파일로 lint가 실패한다는 시험을 더한다. | New |
| R-06 | Minor | construction/u5-cost/nfr-design/reliability-design.md > NFR7.12 | 추정치 '*'를 `aria-label="추정치"`로 읽게 한다고 했으나, 역할 없는 `span`의 `aria-label`은 스크린 리더가 무시하는 경우가 많아 "스크린 리더가 '추정치'로 읽는다"(NFR7.12)를 보장하지 못한다. | '*' 옆에 화면 밖 글자(시각적으로 숨긴 "추정치")를 두거나 `role="img"`와 `aria-label`을 함께 쓴다고 정한다. 검증은 접근성 트리(`getByRole`/`getByLabelText`) 확인 시험으로 고정한다. | New |
| R-07 | Minor | construction/u5-cost/nfr-design/reliability-design.md > NFR6.47, NFR6.43 | (a) 합산 넘침 처리가 "그 단계를 broken으로 돌린다"로만 적혀 NFR6.47의 "빼서 다시 더한다"와 합 단계(요청 시점 합산인지 묶음 시점인지)가 불분명하다. 한 단계 상한이 10^10 센트이고 단계가 최대 20,000개이면 합은 2×10^14로 안전 정수(약 9×10^15) 안이라 넘침은 실제로 일어나지 않는다. (b) NFR6.43 원문은 "snapshotId 또는 계층 상태(조직 지정)가 바뀌면 다시 만든다"인데, 설계는 열쇠를 snapshotId 하나로 한다. 결론은 타당하나(묶음은 소속에 의존하지 않음) 원문과 다름을 명시하지 않았다. | (a) 넘침 방어는 `addCents`의 불변식 점검이며 설계 한계 안에서는 도달 불가임을 적고, 상한을 낮춘 시험 값으로 "빼고 다시 더함"을 검증한다고 정한다. (b) 신뢰성 설계에 "묶음은 소속·하니스·상태를 담지 않으므로 열쇠는 snapshotId 하나이며, 조직 지정 변경은 요청 때 C11에서 받는다. NFR6.43 원문과 달리 조직 지정 저장 뒤 재구성은 필요 없다"고 한 줄 더하고, 같은 snapshotId에서 조직 지정을 바꿔 새 값이 나오는 시험을 명시한다. | New |

### 점검한 사실

- C11: `listIntents(filter?)`는 `Promise<IntentSummary[]>`이고 계층 버전 열쇠는 없다. 설계가 snapshotId 앞뒤 확인(U4 `MAX_ATTEMPTS = 5`와 같은 패턴)으로 맞추는 것은 타당하다.
- 오류 모양: 스키마 위반은 `app.ts`의 공통 처리로 `400 INVALID_INPUT` + `details.fields[{field, reason}]`가 되며 받은 값은 싣지 않는다. 설계의 400·404 모양은 코드와 맞는다.
- C13: `SLOT_OWNERS`에 `dashboard.card.cost`, `project.summary.cost`, `space.intentList.cost`, `intentList.cost`가 `u5-cost` 소유로 이미 있다. 설계가 채우는 칸 넷과 일치한다.
- 다른 단위 파일 수정: 설계는 `eslint.config.js`, `vitest.config.ts`, `src/server/main.ts` 한 줄을 선언된 예외로 둔다. 웹 등록(`register.ts`)은 U4와 같은 `UnitRegistration` 방식이라 추가 예외가 없다. `vitest.config.ts`의 `thresholds`는 U4 방식(경로별 `lines`)으로 확장 가능하다.
- 시간대·시계 주입: `createPeriod({ timeZone, now })`을 `index.ts`에서만 호출하는 설계는 U4 `time-rules`의 `clockSelectors` 선례와 맞는다.
- 메모리·한 칸 캐시: `{ snapshotId, bundle }` 한 칸에 새 id면 교체하는 설계는 NFR1.51을 만족하며, 묶음 만들기에 `await`이 없어 단일 실행 흐름에서 동시 두 번 만들지 않는다.
- 추적성: 대상 요구 ID가 모두 `upstream_ids`와 `coverage`에 있고, 앞 단위 ID(NFR1.1, 1.10, 1.16, 1.19, 1.30, 1.33, 1.41, 1.44, 2.1, 2.16, 2.28, 5.1, 5.6, 10.5)는 N/A로만 인용한다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조(`errors.ts`, `app.ts`, `directory.ts`, `hierarchy.ts`, `slots.tsx`, `use-load.ts`, `eslint.config.js`, `vitest.config.ts`) | "503 BUSY" 코드 없음, 나머지 참조는 존재 | Major 1건 확인, 나머지는 Minor |
| 요구 ID 대조(`traceability.json` 대 요구 문서) | 누락 없음 | 추적성 통과 |

### 요약

설계는 요구마다 구현 가능한 수준이고 캐시·스냅샷 맞추기 구조도 건전하지만, 스냅샷 맞추기 실패 시의 "503 BUSY" 반환은 현재 C1 오류 계약과 U1 오류 처리기에 없어 구현할 수 없다. 이 한 가지를 U4와 같은 `500 INTERNAL`(또는 기존 `READ_IN_PROGRESS`)로 바로잡고 Minor 항목(배치 로더, ESLint 블록 목록, 접근성 '*' 처리 등)을 보강하면 READY로 볼 수 있다.

### Assumptions & Open Questions

None.
