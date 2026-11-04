## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-02T14:53:43Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/server/record-reader/intents.ts > isSafeSegment, checkRecordDir | `intents.json`의 `dirName`이 `"."`이면 안전한 한 조각으로 통과한다. `join(intents, ".")`는 `intents/` 폴더 자신으로 풀리고 `realpath` 접두사 검사와 `isDirectory` 검사도 모두 통과하므로, 실제 기록 폴더가 아닌 곳을 인텐트로 취급해 상태 파일 없음(missing) 인텐트가 만들어진다. BR1.8의 "폴더 이름은 정확히 한 개의 안전한 경로 조각"과 어긋나지만, 워크스페이스 밖을 읽지는 않는다. | `isSafeSegment`에서 `"."`도 거부하고(`unsafe-path`), 이를 확인하는 시험 항목을 `record-reader.test.ts`의 unsafe-path 시험에 더한다. | New |
| R-02 | Minor | src/server/record-reader/intents.ts > readIntentsList, src/server/record-reader/state.ts > readIntentState, src/server/record-reader/remote.ts > readRemote | 워크스페이스 안의 `intents.json`, `aidlc-state.md`, `atlas-workspace.json` 파일 자체가 워크스페이스 밖을 가리키는 심볼릭 링크여도 `readFile`이 그대로 따라간다. `realpath` 접두사 검사는 인텐트 폴더에만 걸려 있다. 노출은 파싱된 필드(Scope, Start Date, remote 등)로 제한되고 앱은 로컬 전용이라 영향은 작지만, NFR2.7의 의도(워크스페이스 밖을 읽지 않음)가 폴더 이름에만 적용되어 있다. | 파일 읽기 전에 `lstat`으로 심볼릭 링크 여부를 보거나 `realpath` 접두사를 확인하도록 맞추거나, 이 범위를 의도적으로 남긴다면 security-design.md에 "파일 링크는 따라간다"를 명시한다. | New |
| R-03 | Minor | package.json > devDependencies (typescript ~6.0.3, eslint ^9.39.5); code-summary.md > 계획과 다른 점 1 | 계획의 TypeScript 7.x, ESLint 10 대신 TypeScript 6.0.3, ESLint 9.39.5를 썼다. 사유는 기록되어 있으나, npm이 ESLint 9를 지원 종료로 표시한다. 개발 전용 의존이고 `npm run audit`(high 이상)는 0건이라 지금은 막히지 않는다. | 이후 단위 또는 CI 단계에서 typescript-eslint와 eslint-plugin-react의 ESLint 10 지원이 나오면 올리는 항목을 남긴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u1-walking-skeleton` | PASS: 파일 13개, 시험 82개 통과 | code-summary.md의 82개와 일치 |
| `npx vitest run tests/u1-walking-skeleton --coverage` | PASS: 줄 93.56%, 문장 91.8%, 분기 81.91%, 함수 94.79%. `vitest.config.ts`의 `thresholds.lines: 80`은 그대로이고 `include`도 `src/**` 전체라 제외로 부풀린 흔적 없음 | team.md의 80% 기준 충족. 임계값 조작 없음. `main.ts`(58.7%)의 프로세스 진입부는 단위 시험이 아니라 e2e가 다룸 |
| `npx playwright test tests/e2e/u1-walking-skeleton` | PASS: 6개 통과 (첫 화면 265ms, 트리 이동 400ms, 키보드, axe, CSP 위반 0, serve 시작 250ms) | 뼈대의 끝-끝 결과(데모 6개 인텐트가 브라우저에 보임)를 실제로 확인 |
| `npm run lint` | PASS: ESLint와 `prettier --check` 모두 통과 | 경계 규칙(`child_process`, `fs`, record-reader 입구) 위반 없음. `src/server`에는 프로세스 실행·쓰기 호출이 없고(`grep` 확인), 쓰는 호출은 `scripts/build.mjs`의 dist 빌드에만 있음 |
| `npm run typecheck` | PASS: 서버·웹·루트 `tsc` 모두 오류 없음 | |
| `aidlc engine sensor-traceability ...traceability.json` | PASS: `pass: true`, gaps·orphans·invalid 모두 0 | 추적성 완전 |
| 직접 실행 확인 (`ATLAS_PORT=4799 node dist/server/main.js` + `curl`) | Host `evil.com` 및 `127.0.0.1:4799.evil.com` 403, Origin 없는/타 출처 POST 403, 같은 출처 POST는 검사를 통과(404는 라우트 없음), `..%2f`·`%2e%2e` 정적 경로 이탈 404/403, `/package.json` 404, `/intents/__proto__` 404, `page=0`·`page=abc` 400, 모르는 매개변수 무시 200, 보안 헤더 3종 확인 | BR4.3, BR4.6, NFR2.2~2.5 동작이 규칙과 일치 |

### Summary

적대적으로 검토했으나 Critical·Major 결함을 찾지 못했다. Host·Origin 검사, `127.0.0.1` 고정 바인딩, 읽기 전용 `safe-fs` 입구, ESLint 경계 규칙, 원격 주소의 사용자 정보 제거, 데모 데이터(실제 이름·주소 없음), 80% 줄 커버리지 기준이 코드와 시험 양쪽에서 확인되었고, 시험은 실제 동작(읽기 전후 해시 비교, 심볼릭 링크 이탈, 호스트 위조 등)을 검증한다. 남은 것은 `dirName: "."` 처리와 파일 심볼릭 링크 따라가기, 의존 버전 편차의 Minor 3건이다.
