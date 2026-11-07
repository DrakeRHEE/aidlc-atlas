## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-07 (요청서에 `Date for this review:` 줄이 없어 실행일만 적음)
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u15-plugin-records/code-generation/source-manifest.json > writes | `tests/e2e/u6-governance/governance.spec.ts`와 `tests/e2e/u9-traceability/trace.spec.ts`는 작업 트리에서 바뀌었고 code-summary.md의 "바뀐 지난 기대값" 표에도 적혀 있지만, 소스 매니페스트 88개 경로에는 없다. 변경 파일과 매니페스트가 어긋나 있다. | 두 파일을 매니페스트 `writes`에 더하거나, 이 단위의 변경이 아니라면 이유를 코드 요약에 남긴다. | New |
| R-02 | Minor | src/server/record-reader/extras.ts > `readOptionalText` (반환값 `'unreadable'` 문자열 -> `false`) | 기존 읽기 동작을 고친 변경이다. 이전에는 읽지 못한 파일(예: 루트 밖으로 링크된 JSON)이 `unsafe-path`와 `unreadable-file` 두 문제를 냈고, 이제는 하나만 낸다. 코드 주석에는 NFR6.153 때문이라고 적혀 있지만 code-summary.md의 "만든·고친 파일"과 "바뀐 지난 기대값" 표에는 이 동작 변화가 없다. 기존 작업 공간에서 `unreadableLines`가 줄어들 수 있다. | 코드 요약의 `extras.ts` 항목에 이 동작 변화와 영향 범위를 적고, 기존 기록의 `unreadableLines`에 영향이 없는지(또는 의도한 변화인지) 한 줄로 밝힌다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u15-plugin-records/code-generation/code-summary.md > 묶음 크기 | entry 묶음이 708,092 B로 한도 709,610 B에 1,518 B(약 0.2%)만 남겨 두고 있다. 한도는 낮추지 않았다. 다음 단위(U16 등)가 화면 코드를 조금만 더해도 `check:bundle`이 실패한다. | 한도를 올리지 말고, U16 계획에 entry 묶음 여유가 거의 없다는 점을 적고 지연 로딩 후보를 정해 둔다. | New |
| R-04 | Minor | 작업 트리(매니페스트 밖): aidlc/spaces/default/codekb/aidlc-atlas/*, aidlc/spaces/default/memory/team.md, aidlc/spaces/default/intents/261104-value-visualization/*, aidlc/spaces/default/intents/intents.json | U15 매니페스트에 없는 변경이 작업 트리에 함께 있다(코드베이스 지식 문서, 팀 규칙, 이전 인텐트 상태·감사 기록). 이 단위가 만든 것으로 볼 근거는 없지만, 단위 커밋에 섞여 들어갈 수 있다. | 단위 커밋을 만들 때 위 경로를 제외하거나 별도 커밋으로 나눈다. | New |
| R-05 | Minor | tests/u9-traceability/web/trace-tree.test.tsx (code-summary.md "흔들림 관찰") | verify 부하 중 이 키보드 트리 시험이 1회 실패했다는 기록이 있다. 이 리뷰의 전체 `npm run verify`에서는 통과했지만 CI(Node 22·24)에서 다시 흔들릴 수 있다. | 푸시 뒤 GitHub Actions에서 흔들리면 별도 커밋으로 포커스 대기를 안정시킨다(제한값을 올리지 않는다). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u15-plugin-records --coverage` | Test Files 10 passed (10), Tests 74 passed (74). `plugins.ts` 문 97.27% / 분기 92.09% / 함수 100% / 줄 100%. `harness-plugins.ts` 문 96.11% / 분기 87.32% / 함수 100% / 줄 100% | 기대한 74개 통과. 두 새 파일 모두 줄 95% 기준을 넘는다. 전체 80% 줄 기준은 범위 실행이라 못 맞추는 것이 설계상 정상이며 finding이 아니다. |
| `npm run verify` (린트·형식, typecheck, demo:audit:check, `npm test`, `npm run test:e2e`, `check:bundle`) | 종료 코드 0. 단위·통합 267파일 1,531개 모두 통과. 전체 커버리지 문 94.57% / 분기 85.33% / 함수 94.49% / 줄 96.61%. 끝-끝 95개 통과(2.5분). 묶음 검사 통과(entry 708,092 B gzip, 한도 709,610; cost-charts 50,905 B, 한도 153,600; report-charts 7,393 B, 한도 10,905; export 경로 129.7 KB, 한도 150 KB) | 기록된 Construction 검증 명령이 끝까지 통과했다. `demo:audit:check`도 통과해 studio 감사 기록이 고정 시드와 일치한다. 24곳 경로 기준 통과는 verify 안의 커버리지 단계가 확인한다. |
| 매니페스트 대조(88개 경로 vs `git status`) | 매니페스트에 있는데 없는 파일 0, 매니페스트에 있는데 안 바뀐 파일 0. 매니페스트에 없는데 바뀐 코드·시험 파일은 `governance.spec.ts`, `trace.spec.ts` 2개 | 위 Minor 1번. |
| 기존 시험 단언 수 비교(바뀐 기존 시험 파일별 추가/삭제 `expect` 줄) | 모든 파일에서 추가 줄 수 >= 삭제 줄 수(예: `governance.spec.ts` +8/-5). `trace.spec.ts`는 기대값 9->10만 바뀌었고 이유 주석이 붙어 있다 | 값만 고쳤고 단언은 줄지 않았다. 이유는 code-summary.md 표에 적혀 있다. |
| 한도 낮춤 여부 | `vitest.config.ts` diff에는 include/exclude 추가, `perf` 프로젝트, `PATH_TARGETS` 22->24곳(추가)뿐이다. 80% 줄 기준·경로별 95% 값 변경 없음. `scripts/check-bundle.mjs`, `package.json`, `package-lock.json`, 기존 성능 시험의 한도 값은 diff 없음 | 어느 기준·한도도 낮추지 않았다. 새 `perf` 프로젝트는 팀 규칙의 "시험 나누기"에 해당하며 한도는 그대로다. |

### 규칙 대조 (코드 읽기)

- 경로 안전(BR108.1, BR108.2): 하위 항목은 디렉터리 또는 링크만 후보로 삼고, `.` 시작 이름과 `dist`는 제외한다. 링크는 `lstat`로 확인한 뒤 `realpath`로 풀고, 루트 밖이면 `unsafe-path` 하나를 더한 뒤 건너뛴다. 이미 본 실제 경로는 건너뛰고, 링크 고리(ELOOP)와 끊긴 링크는 조용히 건너뛴다. 매니페스트는 `stat`으로 일반 파일인지 확인한 뒤에만 연다(폴더나 FIFO는 열지 않고 `unreadable-file` 하나). 이후 읽기는 `openInside` 핸들을 쓴다.
- 한도(BR110.6, NFR2.152): 매니페스트 64KB, frontmatter 앞 16KB, 합성 도장 16KB·200개, stage-graph 2MB, 폴더당 매니페스트 200개, 종류별 파일 200개, 후보 1,000개. 모두 한 곳에 상수로 있다. 한도 초과는 `too-large` 하나이며, 한도+1바이트만 읽는다.
- 파일당 문제 하나, `harness.json` 한 번 읽기(BR110.3): `readHarnessFields`가 기존 `readJsonFile` 결과를 `HarnessJsonRead`로 넘기고, 그 읽기가 이미 문제를 냈으면 추가 문제를 만들지 않는다(`selectionOf`).
- `.claude`만(BR110.1): `harnessDir !== '.claude'`이면 `noHarnessPlugins()`(빈 목록, `absent-file`)를 돌려준다.
- `unreadableLines`(BR111.1): `UNREADABLE_REASONS` 배열은 그대로이고, `countUnreadable`이 플러그인 폴더 출처 또는 정확한 `.claude` 플러그인 파일 세 종류의 `unsafe-path`만 더한다. `unsafe-path`가 배열에 없으므로 이중 계산은 없다.
- 계약 변경은 더하기만(BR112.1, C30·C31): `records.ts`에서 삭제된 줄이 없다. `HarnessRecord`의 새 필드 4개는 선택 필드이고, `Snapshot.pluginFolders`는 선택 필드이며, 새 `SOURCE_REQUIRED_FIELDS`가 더해졌다. 기존 `*_REQUIRED_FIELDS`는 건드리지 않았다.
- `sourceIdFor`(BR107.3): 접두어 표 `local`/`git`/`plugin`, 해시 입력은 `plugin-folder\n실제 경로`이다. `SOURCE_ID_PATTERN`에 `plugin`이 더해졌다.
- 등록(BR107.1, BR107.2): `validateRegistration`이 local과 같은 순서로 경로 검사를 하고 `aidlc/spaces` 검사만 건너뛰며, 비어 있지 않은 `tokenEnvVar`는 `invalid-token-var`로 거절한다. `registerBody` enum과 `parseRegistration`이 `plugin-folder`를 받는다.
- 워크스페이스 아님(BR107.5): `assignRoles`가 플러그인 폴더를 후보에서 제외하고, `roleOf`·`projectKey`는 항상 null이며, `workspaceCount`·계층·디렉터리·`projectKeyFor`에 들어가지 않는다. 실패한 플러그인 폴더는 `folder-unreadable` 보기로 `pluginFolders`에만 실린다.
- 샘플(BR113, BR114): `demo:plugins` 출처와 `GET /sources` 샘플 줄(`location: demo/plugins`, `sample: true`, 필수 필드 전부)이 있고, 실제 모드에는 줄이 없다. 샘플 UI는 삭제 버튼이 없다. `demo/` 아래 데이터를 훑었을 때 `example.com`·`github.com/demo-*` 밖의 이메일이나 URL은 없었고, 링크 파일도 없다.
- 읽기 전용·의존성: 새 두 파일에 쓰기 호출(`writeFile`·`mkdir` 등)과 `child_process`가 없고, 외부 명령 실행이 없다. `package.json`·`package-lock.json`은 바뀌지 않았다. 새 런타임 의존성은 없다.

### Summary

BR107~BR114의 구현이 설계와 일치한다. 경로 안전·한도·문제 하나·`unreadableLines` 공식(이중 계산 없음)·`harness.json` 한 번 읽기·더하기만 하는 계약 변경을 코드와 시험에서 확인했고, 74개 단위 시험과 전체 `npm run verify`(1,531개 단위·통합, 95개 끝-끝, 묶음 검사)가 모두 통과했으며 어떤 기준도 낮추지 않았다. 남은 것은 매니페스트 누락, 기존 읽기 동작 변화의 기록 누락, 묶음 크기 여유 부족 같은 Minor뿐이라 READY이다. 참고로 이 리뷰가 verify 로그를 프로젝트 루트의 `.aidlc-verify-u15.log`로 남겼으니 단위 커밋 전에 지워 주기 바란다.
