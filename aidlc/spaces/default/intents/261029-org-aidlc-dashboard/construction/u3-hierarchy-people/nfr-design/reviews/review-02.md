## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/reliability-design.md > NFR6.24, NFR6.26 (또한 security-design.md > NFR3.3, logical-components.md > 경계 규칙·조직 지정 저장·매핑표 저장) | 설계는 U2 창구가 `readSection(name, schema, defaults)`이고 스키마가 틀리면 파일 이름을 바꿔 기본값을 주며, 큐 안에서 "읽기 → 바꾸기 → 쓰기"를 할 수 있다고 쓴다. 실제 `src/server/app-settings/index.ts`의 `AppSettings`에는 `readSection(name)`(= `store.readRaw`, 스키마·기본값 없음, 깨진 파일은 이름을 바꾸지 않고 그냥 `null`)과 `writeSection(name, value)`(= `store.write`)만 있다. 둘은 각각 따로 큐에 들어가므로 `readSection` 뒤 `writeSection`은 원자적이지 않다. 그래서 서로 다른 프로젝트의 동시 지정 두 개 중 하나가 사라질 수 있다(NFR6.26 위반). 깨진 구역 파일은 `recoveredSections`에 오르지 않은 채 첫 `writeSection`에서 조용히 덮어써져(NFR6.24 위반) 복구 알림도 뜨지 않는다. 읽고-고쳐-쓰기·복구는 `SectionStore.read/update`에만 있고 `AppSettings`에는 노출돼 있지 않다 | `AppSettings`에 `store.read`/`store.update`를 그대로 노출하는 창구(예: `readSectionParsed(name, parse, defaults)`, `updateSection(name, parse, defaults, change)`)를 더하는 U2 변경을 설계에 명시한다(`OWN_SECTIONS` 보호와 U2 시험 갱신 포함). 매핑표 409(`baseUpdatedAt` 비교)는 `change` 안에서 `HttpError(409)`를 던지는 방식으로, 조직 지정·되돌리기도 `updateSection` 한 번으로 쓴다고 적는다. `readSection`/`writeSection`/`readSection(name, schema, defaults)` 표기를 실제 이름으로 고친다 | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/reliability-design.md > NFR7.5 (및 nfr-requirements/tech-stack-decisions.md > 조직 탐색 트리) | 설계는 U1 `ExplorerTree`를 "직접 만든 트리"로 보고 `role="tree"`/`treeitem`, `aria-expanded`, roving tabindex와 `nextFocus` 순수 함수를 새로 짠다고 한다. 실제 `src/web/u1-walking-skeleton/ExplorerTree.tsx`는 Cloudscape `TreeView`를 쓰며 트리 역할·펼침 상태·화살표 키를 이미 컴포넌트가 처리한다. 그 위에 역할·tabindex를 다시 얹으면 이중 처리나 접근성 충돌이 난다. BR23.1이 요구하는 키(Home/End, Enter·Space 선택 등) 중 `TreeView`가 못 하는 것이 무엇인지도 확인되지 않았다 | `TreeView`가 이미 주는 동작과 BR23.1 사이의 차이만 목록으로 만들고(예: Home/End, Enter로 범위 좁히기), 그 차이만 메우는 설계로 바꾼다. 직접 ARIA 역할을 붙이는 방식이 필요하면 `TreeView`를 대체한다는 결정과 이유를 적는다 | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/reliability-design.md > NFR7.6 (및 performance-design.md > NFR1.26) | Cloudscape `Autosuggest`는 `filteringType` 기본값이 `auto`라서 서버가 돌려준 `options`를 입력한 글자와 `label` 일치로 다시 걸러 낸다. 이메일·`projectKey`·`dirName`로 맞은 검색 결과(label에는 안 보임)가 화면에서 사라지고, 서버가 정한 순서(BR22.1)와 5개 한도도 흐트러질 수 있다 | `filteringType="manual"`, `statusType`/`loadingText`/`empty`/`enteredTextLabel`, `onLoadItems` 대신 자체 디바운스로 `value`·`options`를 제어한다고 설계에 적는다. 이메일로만 맞는 사람을 찾는 화면 시험을 더한다 | Resolved (reviewer) |
| R-04 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/performance-design.md > NFR1.23·NFR1.25·NFR1.26 행 ("종류별 5개를 찾으면 그 종류는 멈춤") | BR22.1은 종류 안에서 "앞부분 일치 먼저, 그다음 이름순"으로 정렬한 뒤 5개를 자르라고 한다. 배열을 훑다가 5개를 찾으면 멈추면 인덱스 순서의 처음 5개가 나가 순위가 틀리고, 앞부분 일치 항목이 빠질 수 있다 | 종류별로 전체를 한 번 훑어 앞부분 일치/부분 일치로 나눈 뒤 각 묶음을 이름순으로 정렬해(미리 이름순으로 얼려 둔 배열이면 정렬 생략) 5개를 자른다고 바꾼다. 2,000개 훑기 O(n)으로도 200ms 목표 안임을 근거로 적는다 | Resolved (reviewer) |
| R-05 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/reliability-design.md > NFR6.23 와 performance-design.md > NFR1.23~NFR1.26 (`directoryFor`/`peopleFor`) | 캐시 열쇠는 (snapshotId, 지정 버전)/(snapshotId, 매핑표 버전)인데, 캐시를 채울 때 지정·매핑표 내용을 어떻게 얻는지(요청마다 큐를 통해 읽는지, 메모리에 거울을 두는지)와 버전을 언제 읽는지가 정해져 있지 않다. 처리기가 데이터를 먼저 읽고 버전을 나중에 읽으면, 그 사이 저장이 끝나 버전이 오른 경우 낡은 데이터가 새 버전 열쇠로 캐시돼 다음 저장 때까지 낡은 결과가 남는다. 또 `buildDirectory`가 동기 함수인지 비동기인지도 불분명하다 | 처리기 순서를 "(1) 버전 읽기 → (2) 캐시 조회 → (3) 없으면 그 버전 아래에서 구역 읽기 → 만들기 → 같은 버전 열쇠로 저장"으로 고정해 적는다(또는 `updateSection`이 돌려준 값을 메모리 거울에 넣고 거울 갱신과 버전 올리기를 한 단계로). 버전을 저장 성공 뒤 올린다는 규칙과 함께 경쟁 시험(GET 중 PUT)을 더한다 | Resolved (reviewer) |
| R-06 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/security-design.md > NFR2.17 (및 observability-design.md > NFR6.4·NFR6.32) | 요청 로그는 `src/server/http/app.ts`의 공용 `onResponse` 훅(`path: pathOf(req.url)`)이 남기고, 500 오류 줄도 같은 `pathOf(req.url)`을 쓴다. 설계는 "U3 경로만 `req.routeOptions.url`"이라고 하지만 훅이 U3 경로를 구별할 수단이 없고, 공용 훅은 단위가 바꾸지 않는다는 약속(C13)이 있다. 또 C2 경로가 U3로 넘어오므로(`/projects/:projectKey` 등) 프로젝트 키(로컬 경로)가 든 경로 변수가 훅과 500 줄에 그대로 남는다. 404 처리기에서는 `routeOptions.url`이 비어 있어 대체 값이 필요하다 | 공용 훅 두 곳(`onResponse` debug 줄, `setErrorHandler`의 500 줄)을 모든 경로에서 `req.routeOptions.url ?? '(unmatched)'`를 쓰도록 바꾸는 변경을 `app.ts` 수정 항목으로 명시하고 U1 시험 갱신도 적는다. 500 줄의 `err.message`가 사람 정보를 담지 않는지(이름 고정 문장만)도 정한다 | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/security-design.md > NFR2.16·NFR2.19 | 설계는 query 문자열 전체를 `maxLength: 4096`으로 두는데, NFR2.19와 BR22.1은 `q`를 비어 있지 않은 200자 이하로 요구하고 위반 시 400이라 한다. 스키마에 `q` 별도 규칙(`minLength`(공백 제거 뒤), `maxLength: 200`)이 없다 | `/search`의 `q` 스키마를 200자 상한·빈 값 거부로 따로 적고 시험 항목에 넣는다 | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/security-design.md > NFR2.17 (2) | 설계는 400 응답이 고정 문장 "입력 값이 올바르지 않습니다"에 `details: { field }`만 담는다고 한다. 실제 `errors.ts`의 `INVALID_INPUT` 문장은 "요청 값이 올바르지 않습니다."이고, Fastify 스키마 검증 실패는 오류 처리기가 `details.fields[{ field, reason }]`(배열)과 `requestId`로 만든다. 의미 검사(`validateMapping`)의 `details.field`(단수)와 모양이 달라 화면이 칸 오류를 두 방식으로 읽어야 한다 | 두 경로의 `details` 모양을 하나로 맞춘다(예: 항상 `fields` 배열). 기존 고정 문장을 쓰고 설계 문장을 맞춘다. 화면이 읽는 모양을 계약 타입에 적는다 | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/scalability-design.md > NFR1.31 및 performance-design.md > 측정 방법 | `vitest.config.ts`의 `server`·`web`·`memory` 프로젝트 `include`는 `tests/u1-…`·`tests/u2-…`만 가리키고 `memory`는 `tests/u2-ingestion/server/memory/**`뿐이다. `tests/u3-hierarchy-people/**`와 `u3-directory.memory.test.ts`는 설정을 고치지 않으면 실행되지 않고 커버리지 80%에도 잡히지 않는다. 설계는 설정 변경을 언급하지 않는다 | `vitest.config.ts`(server·web·memory include, globalSetup)와 Playwright 설정 변경을 코드 생성 항목으로 적는다 | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/security-design.md > NFR2.17 (4) | 로거 `redact`는 `src/server/log.ts`의 `REDACT_PATHS`(U1 파일)에 있고, 추가 경로 `*.email`은 한 단계 깊이만 가린다. 수정 위치와 한계가 적혀 있지 않다 | `log.ts` 수정 항목으로 적고, 로그 줄이 수만 담는다는 규칙이 주된 방어이며 redact는 보조임을 밝힌다 | Resolved (reviewer) |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-design/logical-components.md > 경계 규칙 (`vitest.config.ts` 항목) | `memory` 프로젝트의 `globalSetup`은 `tests/u2-ingestion/global-setup.ts`를 가리키고, `web` 프로젝트의 `include`는 `*.test.tsx` 패턴이다. 설계는 `include` 확장만 말해 코드 생성자가 `web/**`를 `*.test.tsx`로 좁혀야 하는지 추측하게 된다. 막힐 정도는 아니다 | 코드 생성에서 `web` include를 `tests/u3-hierarchy-people/web/**/*.test.tsx`로 적는다 | New |

> R-01 Reviewer note: `logical-components.md > 경계 규칙`이 `readParsedSection`/`updateSection`을 `SectionStore.read`/`update`에 위임하는 U2 변경으로 명시하고, `OWN_SECTIONS` 보호와 U2 시험 추가도 적었다. 실제 `sections.ts`의 `update`는 구역 큐 안에서 읽고-고쳐-쓰며, `change`가 던지면 `writeNow`에 닿지 않고 큐도 `next.catch`로 유지된다. 그래서 409·404를 `change` 안에서 던지는 설계가 성립한다. 깨진 파일은 `readValidated`가 이름을 바꾸고 `recovered()`에 올린다(NFR6.24). 모든 문서의 표기가 실제 이름과 맞는다

> R-02 Reviewer note: NFR7.5가 `TreeView` 유지로 바뀌었고, 역할·tabindex를 다시 얹지 않으며 BR23.1과의 차이(Enter·Space, Home·End)만 메운다. Home·End는 끝-끝 시험으로 먼저 확인한다

> R-03 Reviewer note: NFR7.6과 NFR1.26에 `filteringType="manual"`, 제어되는 `value`·`options`, 자체 200ms 대기, `statusType`·`empty`·`enteredTextLabel`이 적혔고 이메일로만 맞는 사람의 화면 시험이 있다

> R-04 Reviewer note: NFR1.23~26 행이 전체를 한 번 훑어 앞부분/부분 일치로 나눈 뒤 이름순 배열 순서로 이어 붙이고 앞 5개를 자른다. 약 3,000개 O(n)이 200ms 안이라는 근거도 있다

> R-05 Reviewer note: NFR6.23이 모드별 거울과 버전을 같은 동기 단계에서 올리고, 처리기 순서를 (스냅샷+거울 동기 집기 → 캐시 조회 → 동기 순수 함수로 만들기)로 고정했다. GET 중 PUT 경쟁 시험도 있다. 구현에서 거울은 첫 사용 전에 `await`로 채워진 뒤에 동기 집기를 해야 하는데, 문장상 암묵적이지만 막힐 정도는 아니다

> R-06 Reviewer note: `app.ts`의 `onResponse`와 500 줄(`pathOf(req.url)`는 103·125행)을 모든 경로에서 `req.routeOptions.url ?? '(unmatched)'`로 바꾸는 변경이 `security-design.md`·`logical-components.md`·`observability-design.md`에 일관되게 적혔고 U1 시험 갱신도 포함한다. 알 수 없는 오류는 `err.name`만 남긴다

> R-07 Reviewer note: `/search`의 `q`에 `minLength: 1`, `maxLength: 200`과 공백 제거 뒤 빈 값 400이 따로 적혔다

> R-08 Reviewer note: 스키마 실패와 의미 실패 모두 `details.fields: [{ field, reason }]`로 통일했고 `errors.ts`의 고정 문장 "요청 값이 올바르지 않습니다."를 쓴다. `app.ts` 오류 처리기의 `details.fields` 모양과 일치한다

> R-09 Reviewer note: `logical-components.md`에 `vitest.config.ts`의 `server`·`web`·`memory` include 변경이 적혔다. `playwright.config.ts`는 `testDir: tests/e2e` 그대로 하위 폴더가 자동 포함됨을 확인했다

> R-10 Reviewer note: `log.ts`의 `REDACT_PATHS` 수정 위치와 "수만 담는 줄이 주된 방어, redact는 보조"가 적혔다

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 실제 소스 대조 (`app-settings/index.ts`, `sections.ts`, `http/app.ts`, `errors.ts`, `log.ts`, `vitest.config.ts`, `playwright.config.ts`) | 설계의 참조와 일치 | `update`의 throw 안전성, `INVALID_INPUT` 문장, `details.fields` 모양, 훅 위치가 설계 서술과 맞다 |

### Summary

이전 라운드의 Critical 1건, Major 5건, Minor 4건이 모두 해결되었고, 개정이 만든 새 차단 요소는 없다. 개발자가 건축 지침을 더 묻지 않고 구현할 수 있다.

READY
