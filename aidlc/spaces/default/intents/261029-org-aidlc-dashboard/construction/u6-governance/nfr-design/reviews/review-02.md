## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR6.48 동시 저장 | `let chain = Promise.resolve(); chain = chain.then(() => readCompareWrite())`는 한 번 거절(409 stale-catalog, 400, 쓰기 실패)되면 `chain`이 거절 상태로 남아 이후 모든 저장이 `then`을 건너뛰고 같은 거절을 낸다. 409는 정상 경로에서 자주 나므로 한 번 충돌 뒤 앱을 다시 켜야 저장된다. 또 U2 `createSectionStore`가 이미 구역별 큐(`enqueue`)와 `update`(읽기-바꾸기-쓰기)를 제공해 같은 일을 이중으로 한다. 모드 전환 확인과 비교가 큐 안인지도 불분명하다 | 자체 `chain`을 없애고 U3 `mapping-store.save`처럼 `updateSection`의 `change` 안에서 `updatedAt` 비교와 `HttpError(409, 'CONFLICT', { reason: 'stale-catalog' })`를 던지게 쓴다(던지면 아무것도 쓰지 않음). 자체 큐가 꼭 필요하면 `chain = next.catch(() => undefined)` 형태로 거절을 삼키는 코드를 적는다. 모드 전환 확인은 큐에 들어가기 전에 둔다고 순서도 적는다 | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/security-design.md > NFR2.33 크기·키 | `harnessAvailability`·`pluginIds`의 그 밖 키를 "Ajv `removeAdditional`로 버려짐"으로 설계했다. Fastify 기본 Ajv는 `removeAdditional: true`라 모르는 하니스 키(`copilot2` 등)가 조용히 사라지고, 계약 C7과 functional-spec의 400 사유 `unknown-harness`는 절대 나지 않는다. 최상위 `additionalProperties: false`도 같은 이유로 거절이 아니라 제거가 된다. Fastify 기본 `coerceTypes: 'array'`도 `name: 123`을 `"123"`으로 바꿔 type 검사가 헐거워진다 | 본문 스키마는 모양(`type: object`, `entry`, `baseUpdatedAt`)만 보고 하니스 키 검사는 `validate.ts`가 `400 unknown-harness`로 하게 정한다(스키마에서 하니스 맵에 `additionalProperties` 제한을 두지 않음). 글자 칸은 `validate.ts`가 `typeof`로 직접 확인하게 적어 coerce에 기대지 않는다. 시험에 "모르는 하니스 키 → 400 unknown-harness"를 넣는다 | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR6.49 깨진 파일, NFR6.48 mode-switching; logical-components.md > U6 창구 | (a) "`readParsedSection`이 깨짐을 알리면" — 실제 `readParsedSection`은 깨진 파일을 개명(quarantine)하고 기본값 `T`만 돌려주며 신호가 없다. 신호는 `AppSettings.recovered()`(`{section, movedTo}`)뿐이다. U3의 `demoBroken`은 저장소 기본 파일(`demo/people-mapping.json`)의 깨짐이지 구역의 깨짐이 아니다. 또 `parse`가 null을 돌려주면 구역 전체가 개명되므로 "항목마다 검사해 실패 항목만 빼고 `droppedEntries`"를 하려면 `parse`가 느슨해야 한다는 점이 빠졌다. (b) "U3가 쓰는 같은 확인 함수"는 `u3-hierarchy-people/routes.ts`의 export 안 된 내부 함수 `ensureNotSwitching`(`settings.getSettings().dataMode !== store.get().dataMode`)이다. 재사용하려면 U3 파일 변경이 필요한데 선언된 교차 단위 변경 목록에 없다. (c) U6 조립 옵션(`settings`, `store`, `directory`, `logger`, 비밀 `env`)이 U5 `U5Options`처럼 적혀 있지 않아 (b)의 두 값을 어디서 얻는지 모른다 | (a) 깨짐 신호를 `recovered().some(r => r.section === 구역 이름)`(요청 전후 비교)으로 정하고, `parseCatalog`는 모양만 보는 느슨한 파서(항목 배열이 아니면 null)임을 적는다. 깨진 데모 기본 파일은 `demoBroken`처럼 `demo.ts`가 따로 알린다고 적는다. (b) `settings.getSettings().dataMode !== store.get().dataMode` 검사를 `u6-governance`에 두 줄로 다시 쓴다고 적고(U3 파일은 고치지 않음) "같은 확인 함수" 표현을 고친다. (c) `register.ts`의 `U6Options`를 적는다 | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/security-design.md > NFR4.4 데모 값 | "U2 데모 검사(`demo:audit:check`)의 허용 규칙 검사에 U6 데모 파일을 더한다(검사 대상 목록만)"는 사실이 아니다. `scripts/make-demo-audit.mjs --check`는 생성기 출력과 커밋된 감사 로그가 같은지만 보며 임의 데모 파일의 허용 목록이 없다. 이메일·URL 허용 규칙은 `tests/u2-ingestion/server/demo-audit.test.ts`가 감사 로그에 대해서만 한다 | 새 시험(`tests/u6-governance/server/demo-values.test.ts`)이 `demo/plugin-catalog.json`, `demo/workspaces/orders/.claude/settings.json`, documentkb 색인의 URL 호스트가 `example.com`뿐임을 확인한다고 적고 "검사 대상 목록만 더한다" 문장을 고친다 | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/security-design.md > NFR2.35 토큰 | `secretValues(settings, env)`로 적었으나 실제 시그니처는 `secretValues(tokenEnvVars: (string\|null)[], env)`이다(U3 `index.ts`는 `sources.map(s => s.tokenEnvVar)`를 넘김). 또 `updateSection`의 쓰기가 이미 파일 전체 글자에 `assertNoSecrets`를 걸어 `SecretInSettingsError`를 던진다(U3 `routes.ts`가 이를 `contains-token`으로 바꿈) | 인수를 `secretValues(settings.listSources().map(s => s.tokenEnvVar), env)`로 고치고, 칸별 400은 사전 검사, `SecretInSettingsError`는 안전망으로 같은 400으로 바꾼다고 적는다 | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/logical-components.md > 경계 규칙, 첫 문단 | ESLint 경계가 "다른 단위는 U6 `index.ts`만"으로만 적혀 있다. U5 방식대로라면 U1~U5(U6보다 앞 단위)는 U6 파일을 아예 import하지 못하는 `u6Whole` 패턴을 U1~U5 블록(U4·U5 블록은 평면 설정이라 각각 다시 적어야 함)에 더해야 한다. 또 `.prettierignore`에는 이미 `demo/`가 있어 "한 줄 더함"이 필요 없다 | 경계 규칙에 `u6Internals`(U7·U8용)와 `u6Whole`(U1~U5용)을 구분해 적고, `.prettierignore` 변경은 목록에서 뺀다. `lint-boundaries.test.ts`가 U4·U5에서 U6을 import하면 실패함을 확인한다고 적는다 | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR6.51 캐시 열쇠; performance-design.md > NFR1.52 | 열쇠의 `mode`가 스냅샷의 `dataMode`인지 설정의 `dataMode`인지 안 적혀 있다(전환 중에는 둘이 다르다). 첫 요청 둘이 동시에 오면 전체 판정을 두 번 만드는데(진행 중 Promise를 공유하지 않음) 설계 한계 규모에서 1초 안팎 일이다 | 열쇠의 `mode`는 스냅샷 값(읽는 구역과 같은 것)이라고 적고, 판정 만들기를 진행 중 `Promise` 한 칸으로 공유한다고 적는다 | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR7.14 접근성 | 요구(NFR7.14)의 "라이트·다크 axe 심각·중대 0" 확인 방법이 설계에 없다. 아이콘+글자, `FormField`, `Modal` 포커스 복귀만 있다. `DELETE`에 `Content-Type: application/json`을 붙이고 본문이 없으면 Fastify가 400을 내므로 `api.ts`가 `DELETE`에는 그 헤더를 붙이지 않는다는 점도 빠졌다 | 화면 시험이 두 테마에서 axe를 돌린다고 한 줄 더하고, `api.ts`의 `DELETE`는 본문·`content-type` 없이 보낸다고 적는다 | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/logical-components.md > 논리 구성 요소 표 "카탈로그 저장" 행, 공유 자원 표 "카탈로그 구역" 행 (그리고 같은 폴더 traceability.json 181행 target) | "구역마다 Promise 사슬 잠금", "잠금 + `updateSection`", "reliability-design.md: 구역별 Promise 사슬 잠금"이 그대로 남아 있다. NFR6.48은 "자체 잠금을 두지 않는다"로 바뀌어 서로 어긋나고, 구현자가 `logical-components.md`만 보고 자체 사슬을 다시 만들 수 있다(1차 R-01의 독 걸림 문제가 되살아난다). | 두 곳을 "U2 `updateSection`의 구역별 큐 + `change` 안 baseUpdatedAt 비교(자체 잠금 없음)"로 고치고, `traceability.json`의 target 문구도 NFR6.48 새 내용에 맞춘다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/performance-design.md > NFR1.53 카탈로그 읽기·쓰기 | "읽기는 U2 `readParsedSection`(메모리 거울)"이라 했지만 `readParsedSection`은 `store.read`로, 큐에 들어가 매번 파일을 읽고 파싱한다(`readValidated`). 메모리 거울은 U3가 `mapping-store`/`assignments`에서 직접 두는 것이다. 캐시 열쇠가 요청마다 `catalogUpdatedAt`을 필요로 하므로 요청마다 최대 2MB 파일을 읽는 설계가 된다. | `catalog/store.ts`가 모드별 거울(값 + updatedAt, 저장 성공 때만 교체)을 두고 요청은 거울에서 `updatedAt`을 읽는다고 적거나, 요청마다 읽는 비용을 허용한다고 NFR1.53에 분명히 적는다. | New |

> R-01 Reviewer note: 자체 사슬을 없애고 `change` 안 비교 + 409로 바꿨고, 모드 전환 확인을 큐 앞에 두는 순서도 적었다. 다만 `logical-components.md` 12행과 33행, `traceability.json` 181행에 옛 문장("Promise 사슬 잠금", "잠금 + updateSection")이 남아 있다(아래 새 지적 1).

> R-02 Reviewer note: NFR2.33이 스키마는 모양만 보고 칸·하니스 키 검사는 `validate.ts`가 `typeof`와 400 `unknown-harness`로 하게 정했고, 시험 두 개(모르는 하니스 키, `name: 123`)를 넣었다.

> R-03 Reviewer note: (a) 느슨한 `parse` + `recovered()` 신호 + `droppedEntries` + `demoBaseBroken`으로 정리됐다(`readParsedSection`은 `parse`가 null일 때만 개명하고 기본값을 돌려주므로 맞다). (b) 모드 전환 확인을 `settings.getSettings().dataMode !== store.get().dataMode`로 U6 안에 다시 쓴다고 적었고, `ensureNotSwitching`(U3 `routes.ts` 266행, 비공개)와 같은 식이다. (c) `createU6` 옵션이 적혔다.

> R-04 Reviewer note: 새 시험 `demo-values.test.ts`로 바꾸고 `demo:audit:check`는 손대지 않는다고 적었다.

> R-05 Reviewer note: `secretValues(settings.listSources().map(s => s.tokenEnvVar), env)`와 `SecretInSettingsError` 안전망이 코드(`secret-guard.ts`, `app-settings/index.ts` 146행)와 맞다.

> R-06 Reviewer note: `u6Whole`(U1~U5)과 `u6Internals`(U7·U8)를 구분하고 `.prettierignore` 변경을 뺐다. `eslint.config.js`의 `u5Whole`/`u5Internals` 구조와 같은 방식이고, U4·U5 평면 블록에 다시 적는 점도 적혀 있다.

> R-07 Reviewer note: 열쇠의 mode는 스냅샷 `dataMode`이고, 판정은 진행 중 `Promise` 하나를 공유한다고 적었다.

> R-08 Reviewer note: NFR7.14에 라이트·다크 axe가 들어갔고, `api.ts`의 DELETE는 본문과 `content-type` 없이 보낸다고 NFR2.32에 적었다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine review-brief context --stage nfr-design --unit u6-governance` | 열린 지적 R-01~R-08 확인 | 위 Prior findings 표에 모두 반영 |
| 코드 대조 (`app-settings/{index,sections,secret-guard}.ts`, `u3-hierarchy-people/{routes,people/mapping-store}.ts`, `eslint.config.js`) | 설계의 주장과 일치 (`update`는 `change`가 던지면 쓰지 않음, `enqueue`가 거절을 삼킴, `recovered()`는 누적, 섹션 이름 `catalog-demo`는 정규식 통과) | 근거 있음 |

### Summary

1차의 Major 셋이 설계와 코드에서 모두 해소돼 구현자가 추가 질문 없이 만들 수 있는 수준이다. 남은 두 Minor(낡은 "잠금" 문장, 거울 설명)는 차단 사유가 아니지만 승인 전에 고치는 것이 좋다.

READY

### Assumptions & Open Questions

None.
