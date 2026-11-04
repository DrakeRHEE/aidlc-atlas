## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U6 NFR 요구 여섯 문서와 traceability.json의 구조는 좋다. ID는 이전 단위 마지막 번호에서 이어져 충돌이 없다(NFR1.52~59, NFR2.32~36, NFR3.5, NFR4.4, NFR5.8, NFR6.48~56, NFR7.14~15, NFR8.6, NFR9.13, NFR10.8, NFR11.8). traceability.json은 U5와 같은 형식이고 NFR1~NFR11을 모두 덮는다. 쓰기 API 위협(CSRF, 본문 크기, 링크 XSS, 토큰 유출, 로그, 워크스페이스 읽기 전용)도 대부분 다룬다. 질문 파일이 없는 것은 타당하다. 새 의존이 없고 선택이 모두 기존 스택 안이며, 대안은 tech-stack-decisions.md 표에 적혀 있다.

그러나 세 곳은 실제 코드나 U6 자신의 기능 설계와 어긋나, 그대로 구현하면 시험이 스스로 모순되거나 통과할 수 없다. Origin 검사 설명이 U1 실제 구현과 다르다. 응답 크기 5MB와 파일 크기 2MB 상한은 자기 입력값의 산수와 맞지 않는다. 이 셋은 수정이 단순하지만 구현자가 추측해서 고칠 일이므로 Major 3건으로 보고 NOT-READY로 한다(Major가 2건을 넘는다).

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/security-requirements.md > NFR2.32 (및 tech-stack-decisions.md > 쓰기 보호 행) | NFR2.32는 "`Origin`(없으면 `Referer`)이 앱 자신(`http://127.0.0.1:<port>`)일 때만" 통과한다고 쓴다. 실제 검사는 `src/server/http/app.ts`의 U1 전역 `onRequest` 훅이고(U2 라우트가 아님), `Origin`이 없으면 Referer를 보지 않고 곧바로 403이며, 허용 Origin에 `http://localhost:<port>`도 들어 있다(U1 NFR2.3). 같은 요구의 확인 방법은 "Origin 없음 → 거절"이라 스스로 모순된다. Referer 대체는 U1 기준보다 느슨해 CSRF 방어를 약하게 만든다. tech-stack-decisions.md도 이 훅을 "U2의 Origin 검사 훅"이라 부른다 | NFR2.32를 "U1 전역 훅(NFR2.3)을 그대로 쓴다: `GET`·`HEAD`가 아닌 요청은 Origin이 `http://127.0.0.1:<port>`·`http://localhost:<port>`일 때만, 없으면 403 FORBIDDEN_ORIGIN, Referer 대체 없음"으로 고친다. 확인 방법에 `POST`·`PUT`·`DELETE` 각각과 `DELETE /catalog?scope=demo-section`을 넣는다. tech-stack-decisions.md의 출처 표기도 U1로 바로잡는다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/performance-requirements.md > NFR1.52 (응답 크기 5MB) 및 scalability-requirements.md > NFR1.58 (메모리 30MB) | NFR1.52는 칸 줄 최대 200,000개(200 프로젝트 × 500 항목 × 하니스 ≤2)를 한 응답으로 내리면서 5MB 이하라고 한다. 이는 칸 하나당 25바이트다. 그러나 PluginCell(entities.md)은 `projectKey`, `catalogId`('cat-' + 12자), `harness`, `state`, `clonesDiffer` 등을 항상 가지므로 JSON 키 이름까지 합쳐 칸당 약 100~150바이트, 전체 약 20~30MB다. 서버 쪽 쪽 나눔·거르기도 없다(`/plugin-status`는 `orgKey`·`projectKey`만 받고, 50행 쪽 나눔은 화면에서만 한다). 그래서 5MB 목표는 지킬 수 없고, 같은 규모의 직렬화 포함 "캐시 없음 1초"와 메모리 30MB(200,000 객체)도 근거 계산이 없어 믿기 어렵다 | 칸 하나의 직렬화 크기를 계산해 응답 크기 상한과 메모리 상한을 다시 정하고(계산을 문서에 적는다), 또는 `/plugin-status`에 서버 쪽 쪽 나눔·행 범위를 넣어 응답을 줄이고 NFR1.52·NFR1.57·NFR1.58을 거기에 맞춘다. 선택은 functional-spec의 API 모양과 함께 정한다. 설계 한계 규모의 1초·300ms 목표도 이 계산 뒤에 다시 확인한다 | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/scalability-requirements.md > NFR1.59 | "항목 500개 상한에서 구역 파일 2MB 이하(항목당 글자 상한의 합)"라고 하지만, BR44.1 상한을 합치면 항목당 name 100 + tool 100 + description 2000 + docLink 2000 + pluginIds(6 하니스 × 200) 1200 ≈ 5.4천 자이고 × 500 = 약 2.7M자다. 한글이 UTF-8로 3바이트라 최악은 약 8MB다. 단위 시험을 최대 입력으로 만들면 2MB로는 통과하지 못한다. 상한이 입력 검사 합과 모순이다 | 파일 크기 상한을 상한 합의 바이트 계산(글자 수 × UTF-8 최대 바이트)으로 다시 정해 그 값을 적거나, BR44.1의 글자 상한을 줄여 2MB가 되게 한다. 확인 방법에 한글 최대 입력을 명시한다. 성능 NFR1.53("항목 500개에서 쓰기 300ms")도 그 파일 크기로 측정하게 한다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/tech-stack-decisions.md > 쓰기 보호 행, security-requirements.md > NFR2.33 | "U2의 bodyLimit 재사용"이라 하나 U2 라우트에는 bodyLimit이 없고, 앱 전역 설정도 없다(Fastify 기본 1MB). 64KB 상한은 U3 `routes.ts`가 라우트마다 상수(`MAX_SMALL_BODY_BYTES`)로 건다. U6 쓰기 라우트마다 bodyLimit을 따로 걸어야 하는데 요구에 그렇게 적혀 있지 않다. 또 415(JSON 외 본문)·413이 C1 오류 형태로 나가는지도 적혀 있지 않다 | NFR2.33에 "U6 `POST`·`PUT` 라우트마다 `bodyLimit: 64KB`를 명시한다(U3 `MAX_SMALL_BODY_BYTES`와 같은 값을 쓸지 상수를 새로 둘지 정한다)"를 적고, 413·415가 C1 오류 형태(`errorBody`)로 나가는 시험을 확인 방법에 더한다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/security-requirements.md > NFR2.35 | 토큰 검사를 "U3 `contains-token`과 같음"이라 하지만, 어떤 필드(이름·도구·설명·pluginIds·docLink)를 검사하는지, 최소 길이(U2는 8자 이상)가 얼마인지 적지 않았다. 또 U3의 검사는 `routes.ts` 안에서 쓰인 것으로, 재사용할 수 있게 `secretValues`·`app-settings`에서 가져오는 경로가 정해져 있지 않다 | 검사할 필드 목록과 최소 길이(8자, U2 NFR2.9)를 적고, 재사용 대상을 `src/server/app-settings/secret-guard.ts`의 공개 함수로 지정한다 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/security-requirements.md > 위협 모델 표 | 몇 가지 위협이 빠졌다. (1) `harnessAvailability`·`pluginIds`의 키로 `__proto__` 같은 객체 키가 들어오는 경우(BR44.1이 알려진 하니스만 허용하나 요구로는 적혀 있지 않음), (2) 런타임 RegExp 사용 금지(U3 NFR2.19·U4 NFR2.26에는 있으나 U6 폴더는 빠짐: 이름 중복 검사와 버전 비교가 입력 글자를 다룬다), (3) docLink에 들어 있는 사용자 정보(`https://user:token@…`)를 저장 전에 거절하는지, (4) 같은 데이터 폴더를 쓰는 앱이 두 개 뜨는 경우 프로세스 안 잠금이 효력이 없다는 점(단일 프로세스 가정의 명시) | 위협 표와 요구에 위 네 항목을 더하거나 "범위 밖/단일 프로세스 가정"으로 명시한다. 린트에 U6 폴더의 `no-restricted-syntax`(RegExp 동적 생성 금지)를 포함한다 | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-requirements/reliability-requirements.md > NFR6.53 및 scalability-requirements.md > NFR1.58 | NFR6.53은 BR52.1과 C11 추가 뒤 U2·U3 시험이 그대로 통과함만 요구하고, BR44.2가 C10에 `catalog-demo` 구역을 더하는 변경(U2 파일 수정)은 빠졌다. 또 캐시 확인 방법에 "WeakRef"를 쓰는데, 캐시를 약한 참조로 두면 GC 때문에 "캐시 있음 300ms" 목표가 흔들린다. 의도가 메모리 시험용 관찰인지 캐시 방식인지 불분명하다 | NFR6.53에 C10 구역 추가 뒤 U2 시험 통과를 더한다. WeakRef는 "메모리 시험에서 캐시 해제를 확인하는 용도"로만 쓰는지, 캐시 자체인지 한 줄로 밝힌다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| ID 충돌 검사(U1~U5 nfr-requirements 대조) | 충돌 없음 | U6 ID가 모두 이전 마지막 번호 다음이다 |
| traceability.json | NFR1~NFR11 모두 OK, U5와 같은 형식 | 상위 ID 모두 덮음 |
| 코드 대조 | `src/server/http/app.ts` Origin 훅은 Origin 없음 → 403, Referer 대체 없음. U2 routes에 bodyLimit 없음, U3에만 라우트별 bodyLimit. `eslint.config.js`에 PROCESS_MODULES·fs 쓰기 제한 틀이 이미 있어 U6 폴더 추가만 필요 | Major 첫 건과 Minor 두 번째 건의 근거 |
| 산수 점검 | 칸 200,000 × 약 100~150B ≈ 20~30MB(요구는 5MB). 항목 상한 합 ≈ 2.7M자(요구는 2MB) | Major 둘째·셋째 건의 근거. 시험 도구는 실행하지 않았다(요구 단계라 산출물이 문서뿐) |

### Summary

ID, 추적성, 위협 모델의 큰 틀과 기술 선택 근거는 좋다. 그러나 Origin 검사 설명이 실제 구현과 어긋나고, 응답 크기 5MB와 파일 크기 2MB 목표가 U6 자신의 입력 상한과 맞지 않아 지금 상태로는 시험이 통과할 수 없다. 이 세 가지를 고치면 READY로 다시 볼 수 있다.

### Assumptions & Open Questions

None.
