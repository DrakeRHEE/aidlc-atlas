## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U6 NFR 설계는 U5 설계(한 칸 캐시, 스냅샷 다시 확인, 경계 ESLint 블록, 관측 줄)를 충실히 따르고, NFR 요구 ID는 traceability.json이 빠짐없이 덮는다(요구 문서의 `| NFRx.y |` 줄 전부가 coverage에 있음, 추가 10개는 앞 단위 기준선 N/A). 다만 설계가 "지금 코드가 이렇게 한다"고 쓴 부분 몇 곳이 실제 코드와 다르고, 동시 저장 잠금 코드는 그대로 구현하면 한 번 실패한 뒤 모든 저장이 막힌다. 아래 Major 셋은 개발자가 추측 없이 만들 수 없는 곳이다. 정해진 기준(Major 3개)에 따라 NOT-READY이며, 모두 설계 문장 몇 줄로 고칠 수 있다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR6.48 동시 저장 | `let chain = Promise.resolve(); chain = chain.then(() => readCompareWrite())`는 한 번 거절(409 stale-catalog, 400, 쓰기 실패)되면 `chain`이 거절 상태로 남아 이후 모든 저장이 `then`을 건너뛰고 같은 거절을 낸다. 409는 정상 경로에서 자주 나므로 한 번 충돌 뒤 앱을 다시 켜야 저장된다. 또 U2 `createSectionStore`가 이미 구역별 큐(`enqueue`)와 `update`(읽기-바꾸기-쓰기)를 제공해 같은 일을 이중으로 한다. 모드 전환 확인과 비교가 큐 안인지도 불분명하다 | 자체 `chain`을 없애고 U3 `mapping-store.save`처럼 `updateSection`의 `change` 안에서 `updatedAt` 비교와 `HttpError(409, 'CONFLICT', { reason: 'stale-catalog' })`를 던지게 쓴다(던지면 아무것도 쓰지 않음). 자체 큐가 꼭 필요하면 `chain = next.catch(() => undefined)` 형태로 거절을 삼키는 코드를 적는다. 모드 전환 확인은 큐에 들어가기 전에 둔다고 순서도 적는다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/security-design.md > NFR2.33 크기·키 | `harnessAvailability`·`pluginIds`의 그 밖 키를 "Ajv `removeAdditional`로 버려짐"으로 설계했다. Fastify 기본 Ajv는 `removeAdditional: true`라 모르는 하니스 키(`copilot2` 등)가 조용히 사라지고, 계약 C7과 functional-spec의 400 사유 `unknown-harness`는 절대 나지 않는다. 최상위 `additionalProperties: false`도 같은 이유로 거절이 아니라 제거가 된다. Fastify 기본 `coerceTypes: 'array'`도 `name: 123`을 `"123"`으로 바꿔 type 검사가 헐거워진다 | 본문 스키마는 모양(`type: object`, `entry`, `baseUpdatedAt`)만 보고 하니스 키 검사는 `validate.ts`가 `400 unknown-harness`로 하게 정한다(스키마에서 하니스 맵에 `additionalProperties` 제한을 두지 않음). 글자 칸은 `validate.ts`가 `typeof`로 직접 확인하게 적어 coerce에 기대지 않는다. 시험에 "모르는 하니스 키 → 400 unknown-harness"를 넣는다 | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR6.49 깨진 파일, NFR6.48 mode-switching; logical-components.md > U6 창구 | (a) "`readParsedSection`이 깨짐을 알리면" — 실제 `readParsedSection`은 깨진 파일을 개명(quarantine)하고 기본값 `T`만 돌려주며 신호가 없다. 신호는 `AppSettings.recovered()`(`{section, movedTo}`)뿐이다. U3의 `demoBroken`은 저장소 기본 파일(`demo/people-mapping.json`)의 깨짐이지 구역의 깨짐이 아니다. 또 `parse`가 null을 돌려주면 구역 전체가 개명되므로 "항목마다 검사해 실패 항목만 빼고 `droppedEntries`"를 하려면 `parse`가 느슨해야 한다는 점이 빠졌다. (b) "U3가 쓰는 같은 확인 함수"는 `u3-hierarchy-people/routes.ts`의 export 안 된 내부 함수 `ensureNotSwitching`(`settings.getSettings().dataMode !== store.get().dataMode`)이다. 재사용하려면 U3 파일 변경이 필요한데 선언된 교차 단위 변경 목록에 없다. (c) U6 조립 옵션(`settings`, `store`, `directory`, `logger`, 비밀 `env`)이 U5 `U5Options`처럼 적혀 있지 않아 (b)의 두 값을 어디서 얻는지 모른다 | (a) 깨짐 신호를 `recovered().some(r => r.section === 구역 이름)`(요청 전후 비교)으로 정하고, `parseCatalog`는 모양만 보는 느슨한 파서(항목 배열이 아니면 null)임을 적는다. 깨진 데모 기본 파일은 `demoBroken`처럼 `demo.ts`가 따로 알린다고 적는다. (b) `settings.getSettings().dataMode !== store.get().dataMode` 검사를 `u6-governance`에 두 줄로 다시 쓴다고 적고(U3 파일은 고치지 않음) "같은 확인 함수" 표현을 고친다. (c) `register.ts`의 `U6Options`를 적는다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/security-design.md > NFR4.4 데모 값 | "U2 데모 검사(`demo:audit:check`)의 허용 규칙 검사에 U6 데모 파일을 더한다(검사 대상 목록만)"는 사실이 아니다. `scripts/make-demo-audit.mjs --check`는 생성기 출력과 커밋된 감사 로그가 같은지만 보며 임의 데모 파일의 허용 목록이 없다. 이메일·URL 허용 규칙은 `tests/u2-ingestion/server/demo-audit.test.ts`가 감사 로그에 대해서만 한다 | 새 시험(`tests/u6-governance/server/demo-values.test.ts`)이 `demo/plugin-catalog.json`, `demo/workspaces/orders/.claude/settings.json`, documentkb 색인의 URL 호스트가 `example.com`뿐임을 확인한다고 적고 "검사 대상 목록만 더한다" 문장을 고친다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/security-design.md > NFR2.35 토큰 | `secretValues(settings, env)`로 적었으나 실제 시그니처는 `secretValues(tokenEnvVars: (string\|null)[], env)`이다(U3 `index.ts`는 `sources.map(s => s.tokenEnvVar)`를 넘김). 또 `updateSection`의 쓰기가 이미 파일 전체 글자에 `assertNoSecrets`를 걸어 `SecretInSettingsError`를 던진다(U3 `routes.ts`가 이를 `contains-token`으로 바꿈) | 인수를 `secretValues(settings.listSources().map(s => s.tokenEnvVar), env)`로 고치고, 칸별 400은 사전 검사, `SecretInSettingsError`는 안전망으로 같은 400으로 바꾼다고 적는다 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/logical-components.md > 경계 규칙, 첫 문단 | ESLint 경계가 "다른 단위는 U6 `index.ts`만"으로만 적혀 있다. U5 방식대로라면 U1~U5(U6보다 앞 단위)는 U6 파일을 아예 import하지 못하는 `u6Whole` 패턴을 U1~U5 블록(U4·U5 블록은 평면 설정이라 각각 다시 적어야 함)에 더해야 한다. 또 `.prettierignore`에는 이미 `demo/`가 있어 "한 줄 더함"이 필요 없다 | 경계 규칙에 `u6Internals`(U7·U8용)와 `u6Whole`(U1~U5용)을 구분해 적고, `.prettierignore` 변경은 목록에서 뺀다. `lint-boundaries.test.ts`가 U4·U5에서 U6을 import하면 실패함을 확인한다고 적는다 | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR6.51 캐시 열쇠; performance-design.md > NFR1.52 | 열쇠의 `mode`가 스냅샷의 `dataMode`인지 설정의 `dataMode`인지 안 적혀 있다(전환 중에는 둘이 다르다). 첫 요청 둘이 동시에 오면 전체 판정을 두 번 만드는데(진행 중 Promise를 공유하지 않음) 설계 한계 규모에서 1초 안팎 일이다 | 열쇠의 `mode`는 스냅샷 값(읽는 구역과 같은 것)이라고 적고, 판정 만들기를 진행 중 `Promise` 한 칸으로 공유한다고 적는다 | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/nfr-design/reliability-design.md > NFR7.14 접근성 | 요구(NFR7.14)의 "라이트·다크 axe 심각·중대 0" 확인 방법이 설계에 없다. 아이콘+글자, `FormField`, `Modal` 포커스 복귀만 있다. `DELETE`에 `Content-Type: application/json`을 붙이고 본문이 없으면 Fastify가 400을 내므로 `api.ts`가 `DELETE`에는 그 헤더를 붙이지 않는다는 점도 빠졌다 | 화면 시험이 두 테마에서 axe를 돌린다고 한 줄 더하고, `api.ts`의 `DELETE`는 본문·`content-type` 없이 보낸다고 적는다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability 대조(요구 문서 NFR ID 대 coverage) | 빠진 요구 0, 추가 10개(NFR1.1, 1.51, 2.1, 2.3, 2.19, 2.26, 2.31, 5.1, 5.7, 11.1)는 N/A 기준선 | 통과 |
| 코드 대조 `app.ts` | Origin 훅이 비안전 메서드에 걸리고 본문 파싱 전에 실행됨; 415는 `err.statusCode`가 4xx라 `INVALID_INPUT` C1 모양으로 나감 | 설계 주장 사실 |
| 코드 대조 `app-settings` | `readParsedSection`에 깨짐 신호 없음(`recovered()`만), `secretValues` 시그니처 다름, `updateSection`은 구역별 큐 제공 | Major 3과 Minor 2의 근거 |
| 코드 대조 `snapshot/index.ts` | `SourceSummary.kind` 있음 | C11 `listProjects()`의 sources `kind` 구현 가능 |
| 코드 대조 `u3 routes.ts` | `ensureNotSwitching`은 비공개 | Major 3 |
| 코드 대조 `scripts/make-demo-audit.mjs`, `vitest.config.ts` | demo check는 감사 로그 생성기 비교뿐; include/thresholds 확장은 U5 방식으로 가능 | Minor 1 |

### Assumptions & Open Questions

None.
