## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-design/logical-components.md > 계층과 스냅샷 맞추기 (의사코드 마지막 줄 `throw snapshot-changing (503 BUSY, U1 공통 오류)`) | 5번 다시 시도해도 스냅샷이 계속 바뀌면 "503 BUSY"를 돌려준다고 하지만, 그런 오류는 없다. `src/server/http/errors.ts`의 `ErrorCode`는 `NOT_FOUND`, `INVALID_INPUT`, `READ_IN_PROGRESS`, `CONFLICT`, `FORBIDDEN_ORIGIN`, `INTERNAL`뿐이다. `app.ts`의 `setErrorHandler`는 4xx가 아니면 모두 상태 500으로 바꾼다(`status = raw >= 400 && raw < 500 ? raw : 500`). 그래서 503은 U1 파일(`app.ts`, `errors.ts`)을 고치지 않고는 낼 수 없고, 그 파일은 선언된 예외 목록(`eslint.config.js`, `vitest.config.ts`, `main.ts` 한 줄)에도 없다. U4의 같은 반복(`index.ts` `view()`)은 평범한 `Error`를 던져 `500 INTERNAL`이 된다. | 실패 방식을 실제 계약에 맞춰 적는다. 선택지 (1) U4와 같이 일반 `Error`를 던져 `500 INTERNAL`로 두고 화면은 칸 단위 '불러오지 못함'으로 처리, (2) 기존 코드 `READ_IN_PROGRESS`를 `HttpError(409, 'READ_IN_PROGRESS')`로 사용(다시 읽는 중이라는 문구가 이미 있음). "503 BUSY" 문구는 `reliability-design.md`·`logical-components.md`에서 삭제하고, 시험에는 "5번 모두 스냅샷이 바뀌면 이 오류가 나온다"를 한 줄 더한다. U7·U8의 `costSummary` 호출자가 같은 예외를 받는다는 점도 적는다. | Resolved (reviewer) |
| R-02 | Minor | construction/u5-cost/nfr-design/security-design.md > NFR2.30 (`U1 CSP의 style-src`) 및 NFR2.29 (`removeAdditional`(U1 Ajv 설정)) | 두 문장이 코드와 다르다. (a) U1 CSP(`app.ts`의 `CONTENT_SECURITY_POLICY`)에는 `style-src`가 없고 `default-src 'self'`만 적용된다. 결론은 맞다: React 클라이언트 렌더링은 CSSOM으로 `style`을 넣으므로 막히지 않고, `DecisionGraph.tsx`가 이미 `style={{}}`을 쓴다. 그러나 근거 문장이 틀렸다. (b) `removeAdditional`은 U1 설정이 아니라 Fastify 기본 Ajv 옵션이며, 스키마에 `additionalProperties: false`가 있어야 모르는 query 이름이 버려진다(U3 `routes.ts`는 그렇게 한다). U5 스키마 설명에는 이 조건이 없다. | 근거 문장을 "CSP에 `style-src`가 없어 `default-src 'self'`가 적용되고, React의 `style` 속성은 CSSOM으로 설정되므로 막히지 않음(기존 `DecisionGraph.tsx`와 같음)"으로 고친다. 보안 설계에 "두 라우트의 querystring 스키마는 `additionalProperties: false`"를 명시하고, 모르는 query 이름이 버려지는 시험을 더한다. | Resolved (reviewer) |
| R-03 | Minor | construction/u5-cost/nfr-design/performance-design.md > NFR1.48, logical-components.md > 비용 칸 | 목록 칸이 "보이는 줄의 키를 모아 한 번 부른다"고 하지만 방법이 없다. C13 칸 구성 요소는 `SlotProps.context`로 자기 줄의 키만 받으므로(`slots.tsx`의 `contextOf(item)`) 형제 줄의 키를 알 수 없다. 또 "U4 `use-load.ts`와 같은 방식, 자리마다 AbortController"라 했지만 실제 `use-load.ts`는 AbortController 없이 `active` 깃발과 `sharedRequest` 맵을 쓰고 키 모으기 기능도 없다. 이대로면 줄마다 요청이 나가 NFR1.48·BR42.1이 깨질 수 있다. | 같은 틱에 들어온 키를 모아 50개·8,000자 단위로 `/cost/intents`를 한 번씩 부르는 배치 로더(중복 제거, `dataVersion` 열쇠로 결과 보관)를 `src/web/u5-cost/api.ts`(또는 `slots/`)에 두는 것으로 명시한다. AbortController를 쓸지 U4처럼 무시 깃발을 쓸지, `use-load`를 복사할지 U4 파일을 import할지(다른 단위 파일 의존 금지)를 정해 적는다. | Resolved (reviewer) |
| R-04 | Minor | construction/u5-cost/nfr-design/performance-design.md > NFR1.45 및 scalability-design.md > NFR1.50, NFR1.51 | 날짜 변환 캐시의 위치가 서로 다르다. 성능 설계는 "변환기는 요청당 하나"이면서 "StageCost의 UTC 날짜 글자를 묶음에서 시간대별로 한 번만 계산해 둔다(시간대 열쇠 Map)"고 한다(기술 스택 결정은 "묶음당 하나"). 이는 "얼린 객체"(NFR1.50)와 "순수 함수 `summarize`"에 맞지 않는 묶음 안 가변 Map이고, 시간대가 프로세스당 하나인데 열쇠 Map이 필요한 이유도 없다. | 변환기와 날짜 글자 캐시를 한 곳으로 정한다. 시간대가 주입되는 시험 때문에 필요하면 `createPeriod`가 가진 요청 단위 Map으로 하고, 묶음은 얼린 채로 둔다. NFR1.45의 800ms 안에 4,000번 변환이 드는지 합성 시험으로 확인한다고 적는다. | Resolved (reviewer) |
| R-05 | Minor | construction/u5-cost/nfr-design/logical-components.md > 경계 규칙, reliability-design.md > NFR11.7·NFR8.5 | ESLint 설계 두 곳이 모호하다. (a) "다른 단위가 `u5-cost/ledger/**`·`u5-cost/index.ts` 외 파일을 import하지 못하게"는 읽기에 따라 ledger를 허용하는 말처럼 보이는데, 신뢰성 설계는 `index.ts`의 `costSummary`만 허용한다. (b) 평면 설정은 같은 파일에 맞는 뒤쪽 블록이 앞 블록의 같은 규칙을 통째로 바꾼다. 현재 `src/server/u[4-8]-*/**` 블록은 `no-restricted-imports`만, U4 블록은 `no-restricted-syntax`만 두고 있어, U5 블록이 U1~U4의 제한(프로세스·쓰기 fs·`u3Internals`·`timeRulesInternals`)에 읽기 fs·네트워크 모듈을 더해 다시 적어야 하고 `ledger/**`용 시계 금지 선택자(`clockSelectors`)는 별도 블록이 필요하다. 문서는 일부만 적었다. | 허용을 "다른 단위는 `u5-cost/index.ts`만"으로 한 문장으로 고친다. 필요한 ESLint 블록을 `eslint.config.js` 목록으로 적는다: ① `src/server/u5-cost/**` — `paths`(프로세스, 모든 fs, `http`·`https`·`net`·`dgram`·`tls` 등과 `node:` 형제) + `patterns`(U4 블록과 같은 네 개) + `no-restricted-globals`(`fetch`, `XMLHttpRequest`, `WebSocket`), `no-restricted-syntax`(동적 로드 + 런타임 RegExp 여부는 정하기), ② `src/server/u5-cost/ledger/**` — ①에 `clockSelectors` 추가, ③ 다른 `u[4-8]-*` 블록과 `src/web/**`에 `**/u5-cost/*` 중 `index.ts` 제외 패턴 추가. 각 규칙을 어기는 임시 파일로 lint가 실패한다는 시험을 더한다. | Resolved (reviewer) |
| R-06 | Minor | construction/u5-cost/nfr-design/reliability-design.md > NFR7.12 | 추정치 '*'를 `aria-label="추정치"`로 읽게 한다고 했으나, 역할 없는 `span`의 `aria-label`은 스크린 리더가 무시하는 경우가 많아 "스크린 리더가 '추정치'로 읽는다"(NFR7.12)를 보장하지 못한다. | '*' 옆에 화면 밖 글자(시각적으로 숨긴 "추정치")를 두거나 `role="img"`와 `aria-label`을 함께 쓴다고 정한다. 검증은 접근성 트리(`getByRole`/`getByLabelText`) 확인 시험으로 고정한다. | Resolved (reviewer) |
| R-07 | Minor | construction/u5-cost/nfr-design/reliability-design.md > NFR6.47, NFR6.43 | (a) 합산 넘침 처리가 "그 단계를 broken으로 돌린다"로만 적혀 NFR6.47의 "빼서 다시 더한다"와 합 단계(요청 시점 합산인지 묶음 시점인지)가 불분명하다. 한 단계 상한이 10^10 센트이고 단계가 최대 20,000개이면 합은 2×10^14로 안전 정수(약 9×10^15) 안이라 넘침은 실제로 일어나지 않는다. (b) NFR6.43 원문은 "snapshotId 또는 계층 상태(조직 지정)가 바뀌면 다시 만든다"인데, 설계는 열쇠를 snapshotId 하나로 한다. 결론은 타당하나(묶음은 소속에 의존하지 않음) 원문과 다름을 명시하지 않았다. | (a) 넘침 방어는 `addCents`의 불변식 점검이며 설계 한계 안에서는 도달 불가임을 적고, 상한을 낮춘 시험 값으로 "빼고 다시 더함"을 검증한다고 정한다. (b) 신뢰성 설계에 "묶음은 소속·하니스·상태를 담지 않으므로 열쇠는 snapshotId 하나이며, 조직 지정 변경은 요청 때 C11에서 받는다. NFR6.43 원문과 달리 조직 지정 저장 뒤 재구성은 필요 없다"고 한 줄 더하고, 같은 snapshotId에서 조직 지정을 바꿔 새 값이 나오는 시험을 명시한다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-design/logical-components.md > 비용 칸(배치 로더) | 결과 Map의 열쇠가 "응답 meta의 snapshotId"인데, 칸이 `load(intentKey)`를 부르는 시점에는 현재 snapshotId를 모른다. 그래서 다시 읽기 뒤 칸이 다시 불러올 때 이전 결과를 쓸지 새로 부를지를 무엇으로 가를지가 비어 있다. 셸이 가진 것은 숫자 `dataVersion`뿐이다(`src/web/app-shell/shell-context.tsx`). | 코드 생성 때 정한다. 로더 Map의 열쇠를 `${intentKey}#${dataVersion}`(U4 `use-load.ts`의 `fullKey`와 같은 방식)으로 하고 snapshotId는 응답 확인용으로만 쓰는 쪽을 권한다. 필요하면 한 줄만 고쳐 적는다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-design/logical-components.md > 경계 규칙 3번 | 다른 단위가 `u5-cost/index.ts`만 import한다는 원칙(NFR11.7)과 달리, ③의 금지 패턴은 `ledger/**`와 `routes*`만 나열한다. `register.ts` 등 나머지 U5 서버 파일은 막히지 않는다. U7·U8가 아직 없어 당장 문제는 아니다. | ③을 "`**/u5-cost/*` 중 `index.ts` 제외 전부 금지"처럼 허용 목록 방식으로 적거나 `register.ts`도 목록에 넣는다. 시험에 "U7 폴더에서 `register.ts` import 실패"를 한 줄 더하면 좋다. | New |

> R-01 Reviewer note: `logical-components.md`의 의사코드 끝이 `throw new HttpError(409, 'READ_IN_PROGRESS')`이고, 5번 모두 바뀌면 409라는 설명과 "스냅샷을 매번 바꾸는 가짜 저장소로 5번 뒤 409" 시험이 있다. `reliability-design.md` NFR6.43도 같은 오류를 가리킨다. 503 문구는 모두 사라졌다.

> R-02 Reviewer note: `security-design.md`가 CSP에 `style-src`가 없고 `default-src 'self'`가 적용되며 React `style`은 CSSOM이라 막히지 않는다고 바로잡았다. 두 라우트의 querystring 스키마를 `additionalProperties: false` + Fastify 기본 Ajv `removeAdditional`로 적고, "모르는 query 이름이 있어도 200" 시험을 더했다. U3·U4 `routes.ts`가 실제로 `additionalProperties: false`를 쓴다.

> R-03 Reviewer note: 같은 틱 배치 로더 `slots/intent-cost-loader.ts`(50개·8,000자, 중복 제거, snapshotId 열쇠 Map, 무시 깃발, U4 파일 import 없음)가 `logical-components.md`와 `performance-design.md`에 일관되게 적혀 있다. 남은 사소한 점은 아래 새 지적 1.

> R-04 Reviewer note: 날짜 변환기와 completedAt → 날짜 글자 Map을 요청 단위 `createPeriod({ timeZone, now })` 한 곳으로 정했고, 묶음은 얼린 채 날짜를 담지 않는다. 4,000번 변환이 800ms 안에 드는지는 설계 한계 규모 성능 시험으로 확인한다고 적었다.

> R-05 Reviewer note: ESLint 블록을 ① `src/server/u5-cost/**`(`paths`·`patterns`·`no-restricted-globals`·`no-restricted-syntax`), ② `ledger/**`(`clockSelectors` 추가), ③ 다른 `u[4-8]-*`·`src/web/**`(U5 내부 금지)로 나눠 적었다. `eslint.config.js`의 현재 구조(U4-U8 블록은 `no-restricted-imports`만, U4 블록은 `no-restricted-syntax`만 덮어씀, `clockSelectors` 정의)와 맞는다. 임시 파일 lint 시험은 U4 `lint-boundaries.test.ts` 방식으로 지정했다. 다만 ③의 금지 목록이 "index.ts만 허용"과 완전히 같지는 않다. 아래 새 지적 2.

> R-06 Reviewer note: `aria-label` 대신 '*' 뒤에 시각적으로 숨긴 "(추정치)" 글자를 두고, 접근성 트리에서 '$6.28* (추정치)'로 읽히는 시험을 지정했다.

> R-07 Reviewer note: (a) 합산 넘침은 설계 한계(2×10^14)로는 도달 불가한 불변식 점검이며 상한을 낮춘 주입 값으로 "빼고 다시 더함"을 시험한다고 적었다. (b) 열쇠가 snapshotId 하나라는 점이 NFR6.43 원문과 다름을 명시하고, 같은 snapshotId에서 조직 지정을 바꾸면 새 소속이 나오는 시험을 더했다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine review-brief context --stage nfr-design --unit u5-cost` | 열린 R-01~R-07 확인, 결정된 지적 없음 | 위 Prior findings 표가 이 일곱 건을 모두 다룬다. |
| 코드 대조(`errors.ts`, `u2-ingestion/routes.ts`, U3·U4 `routes.ts`, `eslint.config.js`, `use-load.ts`, `shell-context.tsx`) | 409 READ_IN_PROGRESS, `additionalProperties: false`, ESLint 블록 구조, 무시 깃발 방식이 문서 설명과 일치 | 문서가 근거로 든 코드 주장은 모두 맞다. U5 소스 폴더는 아직 없다(설계 단계이므로 정상). |

### Summary

1차의 막는 지적이 해소됐고 모든 설계 문서가 서로, 그리고 현재 코드와 맞는다. 남은 Minor 둘(배치 로더의 열쇠, U5 내부 파일 금지 범위)은 코드 생성 때 정하면 되며 READY를 막지 않는다.

### Assumptions & Open Questions

None.
