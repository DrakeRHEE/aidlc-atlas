## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### 전체 평가

1차 리뷰의 Major 3건은 모두 고쳐졌다. `src/server/http/app.ts`를 직접 확인한 결과 NFR2.32는 U1 전역 `onRequest` 훅과 일치한다. 이 훅은 `SAFE_METHODS`가 아닌 요청에서 `Origin`이 없거나 허용 목록(127.0.0.1·localhost)에 없으면 403 FORBIDDEN_ORIGIN을 보내고 Referer로 대신하지 않는다. 오류 처리기는 4xx를 C1 모양(`errorBody`)으로 보내므로 413·415도 그 모양으로 나갈 수 있다. `MAX_SMALL_BODY_BYTES`는 `src/shared/contracts/people.ts`에 64KB로 있다(U3 `routes.ts`가 사용 중). `secretValues`와 `MIN_SECRET_LENGTH = 8`은 `src/server/app-settings/secret-guard.ts`에 실제로 있다.

`/plugin-status`는 서버 쪽 쪽 나눔(50행)과 계산식을 갖췄다. NFR1.59는 BR44.1의 새 상한(description 500, docLink 500, pluginIds 100)으로 다시 계산해 약 1.8MB가 되었고, 이는 rules.md와 맞는다. 남은 것은 응답 크기 계산이 functional-spec §4의 칸 키를 모두 세지 않는 점과 문서 사이의 표기 불일치 같은 Minor뿐이다. 구현자가 구조적 추측 없이 만들 수 있는 수준이다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/security-requirements.md > NFR2.32 (및 tech-stack-decisions.md > 쓰기 보호 행) | NFR2.32는 "`Origin`(없으면 `Referer`)이 앱 자신(`http://127.0.0.1:<port>`)일 때만" 통과한다고 쓴다. 실제 검사는 `src/server/http/app.ts`의 U1 전역 `onRequest` 훅이고(U2 라우트가 아님), `Origin`이 없으면 Referer를 보지 않고 곧바로 403이며, 허용 Origin에 `http://localhost:<port>`도 들어 있다(U1 NFR2.3). 같은 요구의 확인 방법은 "Origin 없음 → 거절"이라 스스로 모순된다. Referer 대체는 U1 기준보다 느슨해 CSRF 방어를 약하게 만든다. tech-stack-decisions.md도 이 훅을 "U2의 Origin 검사 훅"이라 부른다 | NFR2.32를 "U1 전역 훅(NFR2.3)을 그대로 쓴다: `GET`·`HEAD`가 아닌 요청은 Origin이 `http://127.0.0.1:<port>`·`http://localhost:<port>`일 때만, 없으면 403 FORBIDDEN_ORIGIN, Referer 대체 없음"으로 고친다. 확인 방법에 `POST`·`PUT`·`DELETE` 각각과 `DELETE /catalog?scope=demo-section`을 넣는다. tech-stack-decisions.md의 출처 표기도 U1로 바로잡는다 | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/performance-requirements.md > NFR1.52 (응답 크기 5MB) 및 scalability-requirements.md > NFR1.58 (메모리 30MB) | NFR1.52는 칸 줄 최대 200,000개(200 프로젝트 × 500 항목 × 하니스 ≤2)를 한 응답으로 내리면서 5MB 이하라고 한다. 이는 칸 하나당 25바이트다. 그러나 PluginCell(entities.md)은 `projectKey`, `catalogId`('cat-' + 12자), `harness`, `state`, `clonesDiffer` 등을 항상 가지므로 JSON 키 이름까지 합쳐 칸당 약 100~150바이트, 전체 약 20~30MB다. 서버 쪽 쪽 나눔·거르기도 없다(`/plugin-status`는 `orgKey`·`projectKey`만 받고, 50행 쪽 나눔은 화면에서만 한다). 그래서 5MB 목표는 지킬 수 없고, 같은 규모의 직렬화 포함 "캐시 없음 1초"와 메모리 30MB(200,000 객체)도 근거 계산이 없어 믿기 어렵다 | 칸 하나의 직렬화 크기를 계산해 응답 크기 상한과 메모리 상한을 다시 정하고(계산을 문서에 적는다), 또는 `/plugin-status`에 서버 쪽 쪽 나눔·행 범위를 넣어 응답을 줄이고 NFR1.52·NFR1.57·NFR1.58을 거기에 맞춘다. 선택은 functional-spec의 API 모양과 함께 정한다. 설계 한계 규모의 1초·300ms 목표도 이 계산 뒤에 다시 확인한다 | Unresolved |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/scalability-requirements.md > NFR1.59 | "항목 500개 상한에서 구역 파일 2MB 이하(항목당 글자 상한의 합)"라고 하지만, BR44.1 상한을 합치면 항목당 name 100 + tool 100 + description 2000 + docLink 2000 + pluginIds(6 하니스 × 200) 1200 ≈ 5.4천 자이고 × 500 = 약 2.7M자다. 한글이 UTF-8로 3바이트라 최악은 약 8MB다. 단위 시험을 최대 입력으로 만들면 2MB로는 통과하지 못한다. 상한이 입력 검사 합과 모순이다 | 파일 크기 상한을 상한 합의 바이트 계산(글자 수 × UTF-8 최대 바이트)으로 다시 정해 그 값을 적거나, BR44.1의 글자 상한을 줄여 2MB가 되게 한다. 확인 방법에 한글 최대 입력을 명시한다. 성능 NFR1.53("항목 500개에서 쓰기 300ms")도 그 파일 크기로 측정하게 한다 | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/tech-stack-decisions.md > 쓰기 보호 행, security-requirements.md > NFR2.33 | "U2의 bodyLimit 재사용"이라 하나 U2 라우트에는 bodyLimit이 없고, 앱 전역 설정도 없다(Fastify 기본 1MB). 64KB 상한은 U3 `routes.ts`가 라우트마다 상수(`MAX_SMALL_BODY_BYTES`)로 건다. U6 쓰기 라우트마다 bodyLimit을 따로 걸어야 하는데 요구에 그렇게 적혀 있지 않다. 또 415(JSON 외 본문)·413이 C1 오류 형태로 나가는지도 적혀 있지 않다 | NFR2.33에 "U6 `POST`·`PUT` 라우트마다 `bodyLimit: 64KB`를 명시한다(U3 `MAX_SMALL_BODY_BYTES`와 같은 값을 쓸지 상수를 새로 둘지 정한다)"를 적고, 413·415가 C1 오류 형태(`errorBody`)로 나가는 시험을 확인 방법에 더한다 | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/security-requirements.md > NFR2.35 | 토큰 검사를 "U3 `contains-token`과 같음"이라 하지만, 어떤 필드(이름·도구·설명·pluginIds·docLink)를 검사하는지, 최소 길이(U2는 8자 이상)가 얼마인지 적지 않았다. 또 U3의 검사는 `routes.ts` 안에서 쓰인 것으로, 재사용할 수 있게 `secretValues`·`app-settings`에서 가져오는 경로가 정해져 있지 않다 | 검사할 필드 목록과 최소 길이(8자, U2 NFR2.9)를 적고, 재사용 대상을 `src/server/app-settings/secret-guard.ts`의 공개 함수로 지정한다 | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/security-requirements.md > 위협 모델 표 | 몇 가지 위협이 빠졌다. (1) `harnessAvailability`·`pluginIds`의 키로 `__proto__` 같은 객체 키가 들어오는 경우(BR44.1이 알려진 하니스만 허용하나 요구로는 적혀 있지 않음), (2) 런타임 RegExp 사용 금지(U3 NFR2.19·U4 NFR2.26에는 있으나 U6 폴더는 빠짐: 이름 중복 검사와 버전 비교가 입력 글자를 다룬다), (3) docLink에 들어 있는 사용자 정보(`https://user:token@…`)를 저장 전에 거절하는지, (4) 같은 데이터 폴더를 쓰는 앱이 두 개 뜨는 경우 프로세스 안 잠금이 효력이 없다는 점(단일 프로세스 가정의 명시) | 위협 표와 요구에 위 네 항목을 더하거나 "범위 밖/단일 프로세스 가정"으로 명시한다. 린트에 U6 폴더의 `no-restricted-syntax`(RegExp 동적 생성 금지)를 포함한다 | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/reliability-requirements.md > NFR6.53 및 scalability-requirements.md > NFR1.58 | NFR6.53은 BR52.1과 C11 추가 뒤 U2·U3 시험이 그대로 통과함만 요구하고, BR44.2가 C10에 `catalog-demo` 구역을 더하는 변경(U2 파일 수정)은 빠졌다. 또 캐시 확인 방법에 "WeakRef"를 쓰는데, 캐시를 약한 참조로 두면 GC 때문에 "캐시 있음 300ms" 목표가 흔들린다. 의도가 메모리 시험용 관찰인지 캐시 방식인지 불분명하다 | NFR6.53에 C10 구역 추가 뒤 U2 시험 통과를 더한다. WeakRef는 "메모리 시험에서 캐시 해제를 확인하는 용도"로만 쓰는지, 캐시 자체인지 한 줄로 밝힌다 | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/performance-requirements.md > NFR1.52 (응답 크기 계산) | 크기 계산이 칸 줄 모양을 `{ h, s, r?, f?, i?, d? }`로 적는데 functional-spec.md §4의 `/plugin-status`는 `{ h, s, r?, f?, i?, d?, k?, m? }`이다. `k`는 맞은 pluginKey(최대 100자), `m`은 matchedBy라서 켜짐 칸마다 붙으면 칸 줄이 70바이트를 넘고, 한 쪽 50,000줄은 4MB를 넘을 수 있다. 시험이 합성 입력으로 이 필드를 채우지 않으면 상한이 우연히 통과한다. | 계산에 `k`·`m`을 포함해 칸 줄 최대 크기를 다시 적고 4MB 상한을 맞추거나, 상한을 고친다. 통합 시험의 합성 스냅샷은 `k`·`m`이 모든 켜짐 칸에 있는 최악 입력으로 응답 바이트를 잰다고 확인 방법에 적는다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/functional-spec.md > §4 마지막에서 두 번째 글머리표 | "쓰기 요청은 U2와 같은 Origin 검사"라고 적었으나 실제 검사는 U1 전역 훅(`src/server/http/app.ts`)이고, NFR2.32가 이미 U1로 정정했다. 또 같은 문서가 `/plugin-status`의 `meta.page` 모양(page, 전체 행 수 등)을 정하지 않았다. | "U1 전역 훅의 Origin 검사"로 고치고, `meta.page`의 필드(`page`, `pageSize`, `totalRows` 등)를 한 줄로 적는다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/scalability-requirements.md > NFR1.59 | 2MB 계산은 글자를 UTF-8 최대 3바이트로 보지만 JSON 직렬화에서 따옴표·역슬래시·줄바꿈은 2바이트, 그 밖의 제어 글자는 `u00XX` 6바이트가 된다. BR44.1은 name·tool·description에서 이런 글자를 막지 않으므로 이론상 최악은 2MB를 넘는다(description 500자 × 6 = 3,000바이트만으로 계산의 2배). 한글 최대 입력 시험은 이를 잡지 못한다. | 계산 아래에 "제어 글자 이스케이프 최악은 상한 밖이며 목표는 일반 입력 기준"이라고 적거나, BR44.1이 제어 글자를 거절하게 해(`reason` 추가) 계산을 닫는다. 어느 쪽이든 한 줄로 밝힌다. | New |

> R-01 Reviewer note: NFR2.32가 U1 전역 훅을 그대로 쓰고, Referer 대체가 없으며, `POST`·`PUT`·`DELETE`·`DELETE /catalog?scope=demo-section`마다 시험을 둔다. `app.ts` 훅(Origin 없으면 403, localhost 허용)과 일치한다. tech-stack-decisions.md의 출처도 U1로 바로잡혔다. 다만 functional-spec.md §4의 "U2와 같은 Origin 검사" 표기가 남았다(아래 새 Minor).

> R-02 Reviewer note: 쪽 나눔(NFR1.52, NFR1.57)과 `Uint8Array` 기반 메모리 계산(NFR1.58)이 들어가 Major 우려는 해소되었다. 남은 문제: NFR1.52의 칸 줄 크기 계산은 `{ h, s, r?, f?, i?, d? }`만 세는데 functional-spec §4의 칸 줄에는 `k`(pluginKey, 최대 ASCII 100자)와 `m`(matchedBy)도 있다. 켜짐 칸이 대부분인 입력에서는 칸당 70바이트를 넘을 수 있어 4MB 상한이 빠듯하다. 새 Minor로 다시 적었으니 아래 표를 본다. 심각도는 Major에서 Minor로 낮춘다.

> R-03 Reviewer note: BR44.1 상한이 줄었고(description 500, docLink 500 ASCII·사용자 정보 없음, pluginIds 100 ASCII) NFR1.59가 3,600바이트 × 500 ≈ 1.8MB로 다시 계산되었다. 산식 300+300+1500+500+600+400 = 3,600을 확인했다. 한글 최대 입력 시험과 NFR1.53 연결도 있다.

> R-04 Reviewer note: NFR2.33이 `bodyLimit`에 `MAX_SMALL_BODY_BYTES`(U3 상수) 재사용을 적고 413·415가 `errorBody` 모양인지 시험한다. `__proto__` 처리도 적혔다.

> R-05 Reviewer note: NFR2.35가 검사 칸(name, tool, description, docLink, pluginIds 값), 최소 8자, 재사용 대상(`secret-guard.ts`의 `secretValues`)을 적었다. 코드에 모두 존재한다.

> R-06 Reviewer note: 위협 표에 `__proto__`, docLink 사용자 정보, 단일 프로세스 가정이 들어갔고, NFR2.34·tech-stack-decisions.md 경계 규칙이 런타임 `new RegExp` 금지를 린트로 둔다.

> R-07 Reviewer note: NFR6.53이 C10 `catalog-demo` 구역 추가와 C11 뒤 U2·U3 시험 통과를 포함한다. NFR1.58이 WeakRef를 시험 관찰용으로만 한정하고 캐시는 강한 참조임을 밝혔다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine review-brief context --stage nfr-requirements --unit u6-governance` | 열린 이전 지적 R-01~R-07 | 위 Prior findings 표에서 모두 다뤘다. |
| 코드 대조(`src/server/http/app.ts`, `src/shared/contracts/people.ts`, `src/server/app-settings/secret-guard.ts`) | 훅·상수·함수 모두 존재하고 문서와 일치 | NFR2.32, NFR2.33, NFR2.35의 참조가 유효하다. |
| traceability.json 대조 | NFR1~NFR11 모두 OK, 대상 ID가 문서에 존재 | 고아 항목 없음. |

### Summary

1차의 Major 3건(Origin 검사 불일치, 응답 크기·메모리 근거, 카탈로그 파일 크기)이 코드와 맞게 고쳐져 Critical·Major가 없다. 남은 Minor 3건(응답 크기 계산에서 `k`·`m` 누락, functional-spec의 U2 표기와 `meta.page` 모양 미정, JSON 이스케이프 최악)은 구현을 막지 않는다.

verdict: READY

### Assumptions & Open Questions

None.
