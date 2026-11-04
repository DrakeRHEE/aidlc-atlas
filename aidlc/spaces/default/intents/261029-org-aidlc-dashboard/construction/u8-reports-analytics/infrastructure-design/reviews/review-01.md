## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/infrastructure-design/traceability.json > coverage 항목 NFR1.68, NFR1.69, NFR1.70, NFR7.19 (대상: cicd-pipeline.md 2번과 8번) | 추적표는 NFR1.70(그림 높이 16,000px 나눔, PDF 여러 쪽, 조직 200개 합성 요약)을 `cicd-pipeline.md 8(PDF 여러 쪽)`이 덮는다고 OK 표시하지만, cicd-pipeline.md 8번에는 여러 쪽 PDF 시험이 없다. 8번은 샘플(조직 2개) 기준 내려받기만 다루고 `%PDF-`만 확인한다. 쪽 나누기 논리는 `render.ts`에 있는데 이 파일은 `coverage.exclude`에 들어 있어 줄 커버리지도 잡히지 않고, jsdom 화면 시험은 캔버스를 그릴 수 없다. 결국 NFR1.70을 확인하는 CI 시험이 어디에도 지정되지 않았다. NFR1.68(N과 2N 시간 비 2.5배 이하), NFR1.69(응답 1MB 이하, 캐시 8개), NFR7.19(문구 키 같음)도 가리키는 2번 항목은 설정 변경만 적고 그 시험들을 적지 않았다. | cicd-pipeline.md에 NFR1.70 확인 방법을 명시한다. 예: 쪽 나누기 계산을 DOM 없는 순수 함수로 `render.ts` 밖에 두고 경로 기준 95%에 넣거나, 합성 요약(조직 200개)을 쓰는 끝-끝 시험을 8번에 더한다. 그리고 NFR1.68, NFR1.69, NFR7.19 시험이 어느 프로젝트(server 또는 web)의 어떤 파일인지 2번에 한 줄씩 적고, 추적표 대상 문구를 실제 문서 내용과 맞춘다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/infrastructure-design/cicd-pipeline.md > 9. 기존 시험 고치기 목록 | 목록이 빠뜨리거나 틀린 곳이 실제 코드에서 확인된다. (1) `tests/u3-hierarchy-people/server/demo-mapping.test.ts`가 `known.size toBe(9)`와 미연결 클론 셋(`billing:261021-tax-rule-update` 등)을 고정하는데 목록에 없다. 새 클론 둘이 생기면 11개가 되고, 연결 여부에 따라 미연결 목록도 달라진다. (2) 새 클론을 '기존 사람에 잇거나 미확인으로 둔다'고만 적어 어느 쪽인지 정하지 않았고, 잇는다면 `demo/people-mapping.json`이 바뀌는데 이 파일은 infrastructure-specification.md 샘플 데이터 행과 6번 순서에 없다. (3) `tests/u7-demo/server/demo-guide.test.ts` 34번째 줄은 `loadDemoGuide(APP_ROOT)` 결과를 `{projectKey, intentKey}`와 `toEqual`로 비교한다. 실제 파일에 `reportPeriod`가 생기고 반환 모양에 들어가면 깨지므로 '시험 그대로'라는 문구가 맞지 않는다(별도 함수로 읽거나 반환 모양을 따로 두면 유지됨). (4) `tests/u2-ingestion/server/demo-audit.test.ts`의 `first.size toBe(9)`도 11로 바뀐다. 코드 생성 첫 작업의 '실행해서 확정' 규칙이 이들을 잡기는 하지만 설계 문서의 단정과 파일 목록이 틀렸다. | 목록에 demo-mapping.test.ts와 demo-audit.test.ts의 크기 단언을 더하고, 새 클론을 사람에게 잇는지 정한 뒤 잇는다면 `demo/people-mapping.json`을 샘플 데이터 파일 목록과 6번 순서에 넣는다. demo-guide.test.ts는 '반환 모양을 바꾸지 않고 reportPeriod를 별도 입구로 읽는다'로 설계를 정하거나 목록에 넣는다. '실행해서 확정' 규칙은 유지하되, 첫 작업이 `npm test`와 `npm run test:e2e` 둘 다 실행한 결과로 목록을 확정한다고 명시한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/infrastructure-design/cicd-pipeline.md > 8. 끝-끝 시험 (내려받기 처리) | '내려받기를 `.scratch`가 아닌 Playwright 임시 출력 폴더(`test-results/`)에서 읽음'이라고 적었으나 실제로는 `download.path()`가 운영체제 임시 폴더의 `playwright-artifacts-*` 아래를 돌려주고 `test-results/`가 아니다(이 환경의 Chromium으로 직접 확인했다). 또 같은 확인에서 `data:` 주소 요청은 `page.on('request')`에 나타나지 않고 `blob:` 내려받기는 `download` 이벤트로 잡힌다. 그래서 '앱 밖 요청 0' 단언은 통과하지만 `data:`·`blob:` 쪽은 보지 못한다는 점이 문서에 없다. | `download.saveAs(testInfo.outputPath(파일 이름))` 후 읽거나 `createReadStream()`으로 읽는다고 고쳐 적는다. 앱 밖 요청 감시는 `data:`·`blob:`을 보지 못하므로 CSP 위반 감시가 그 쪽의 유일한 검사라고 한 줄 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/infrastructure-design/cicd-pipeline.md > 6. 샘플 데이터 (1)번과 (5)번 | 기존 감사 기록 파일 불변 확인을 `.scratch/`의 shasum 목록 비교로 정했는데, `.scratch/`는 `.gitignore`, `.prettierignore`, `eslint.config.js`의 ignores 어디에도 없어 지금도 `git status`에 `??`로 나온다. 그대로 `git add -A`나 `npm run lint`(prettier 전체 검사)를 하면 섞여 들어갈 수 있다. 또 그 파일들은 이미 커밋되어 있어 `git diff --exit-code -- demo/workspaces`와 `npm run demo:audit:check`(기존 파일과 생성 결과의 바이트 비교)로 같은 확인이 되므로 해시 목록은 중복이다. 생성기 변경이 실행 가능한지는 확인했다: 새 항목이 맨 끝이고 새 선택 필드가 난수를 쓰지 않는 한 앞 항목의 난수 흐름은 그대로이며, `startOffsetHours` 클론은 `WORKFLOW_STARTED`를 건너뛰는 기존 경로를 쓴다. | 불변 확인을 `git diff --exit-code`로 바꾸거나, shasum 파일을 둔다면 `.scratch/`를 ignore 목록에 넣고 쓰고 나서 지운다고 적는다. 새 선택 필드 처리 코드가 `rand()`를 호출하지 않는다는 조건을 6번 (3)에 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/infrastructure-design/cicd-pipeline.md > 1. 의존, 4. 빌드·묶음 검사 | jsPDF 4.2.1은 선택 의존(canvg, dompurify, core-js 등)을 가진다. 이 환경에서 두 의존만 잠금 파일로 풀어 보니 설치 대상 24개 중 16개가 선택 의존이었고 `npm audit --audit-level=high`는 0건이었다(감사 관문은 새 의존 기준 통과 예상). 다만 문서는 선택 의존이 `npm ci`로 설치된다는 점, 그리고 jsPDF가 `import()`로 부르는 그 의존들이 Rolldown에서 `report-export` 그룹 밖의 별도 지연 조각으로 나뉠 수 있다는 점을 다루지 않는다. 그 조각은 `check:bundle`의 '정확히 하나'와 gzip 150KB 검사 대상 밖이다. | 4번에 jsPDF 선택 의존의 처리(그룹 포함 또는 별도 조각 허용과 위치)를 코드 생성 때 실제 빌드로 확인해 적는다고 쓴다. 감사 관문은 실제 전체 잠금 파일로 첫 `npm run audit` 결과를 기록한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 실제 코드 대조: `playwright.config.ts` webServer | `npm run build` 뒤 `npm run serve`, `reuseExistingServer: false` | 끝-끝은 실제 제공 경로를 쓰므로 `src/server/http/app.ts`의 CSP 헤더가 그대로 적용된다. 문서의 CSP 위반 감시 설계는 유효하다 |
| 실제 코드 대조: `scripts/make-demo-audit.mjs` | 한 시드의 난수 흐름을 인텐트·클론 순서로 공유, `startOffsetHours` 지원, `REVIEW_COMPLETED`는 항상 READY, 승인의 지적 처리는 심각도 없는 한 건 고정 | 맨 끝 항목과 그 항목만 쓰는 선택 필드 방식은 현재 코드로 실행 가능하다. 지적 심각도는 U4 `parseDispositions`가 `severity`를 읽으므로 형식이 맞는다 |
| Playwright 프로브(Chromium) | `data:` 요청 이벤트 없음, `blob:` 내려받기는 `download` 이벤트, `path()`는 임시 폴더 | 내려받기 처리 문구 수정 필요(Minor) |
| `npm install --package-lock-only` + `npm audit --audit-level=high` (두 새 의존만, 임시 폴더, 지금은 삭제함) | 취약점 0건 | 감사 관문 통과 예상 |
| 무료 실행 시간 계산 | U7의 19~25분에 `verify` 두 개 x 1~2분을 더해 21~29분, 30회 870분 | U7 값과 일관되고 월 2,000분 안 |
| NFR 설계 일관성 | 경로 기준 95%, `render.ts` 제외, `report-export` 검사, CSP 한 항목은 nfr-design과 같음 | 위 Major의 NFR1.68~NFR1.70 시험 지정 누락만 어긋남 |

### Summary

인프라 명세와 모니터링 설계는 NFR 설계와 일관되고, 샘플 데이터 절차·CSP 끝-끝 감시·감사 관문·무료 시간 계산은 실제 저장소 코드로 확인해 실행 가능하다. 주된 문제는 NFR1.70(여러 쪽 PDF와 큰 요약)을 확인하는 CI 시험이 어디에도 지정되지 않았는데 추적표가 OK로 표시된 점이고, 그 밖에 기존 시험 영향 목록의 누락(demo-mapping 시험, people-mapping.json, demo-guide 시험)과 작은 사실 오류는 비차단이라 Critical 없음과 Major 하나로 READY로 판단한다.
