## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-15
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/infrastructure-design/cicd-pipeline.md > 2절 "e2e 서버 등록" 행 | 이 행은 두 번째 서버를 "차례로 띄우는지 확인"하라고 하고, 차례가 아니면 대안을 쓰라고 한다. 설치된 Playwright 1.64.1에서 확인해 보니 `webServer` 배열은 서버마다 플러그인 설정 작업이 되고(`node_modules/playwright/lib/runner/index.js` 6542~6551행), 작업은 `await task.setup`으로 하나씩 실행된다(6341행). 첫 서버의 health 응답을 받은 뒤에 두 번째가 시작되므로, 첫 서버 명령의 `npm run build`가 끝난 뒤 두 번째가 `dist/`를 쓴다. 가정은 맞다. 그런데 이 행의 확인 방법인 "시작 로그에 `briefing-fake-enabled` 한 줄"은 `stdout: 'pipe'` 설정 때문에 `DEBUG=pw:webserver` 없이는 보이지 않는다. 그리고 4782 서버의 명령이 어디에도 적혀 있지 않다. 명세는 "자기 임시 앱 데이터 폴더, 변수"라고만 한다. | 이 행을 "차례 실행은 Playwright 1.64.1 코드로 확인했다. Playwright를 올릴 때 다시 확인한다"로 바꾼다. 로그 확인은 이미 O4 서버 시험이 맡으니 이 행에서 뺀다. 두 번째 서버의 완성된 명령과 설정을 명세에 적는다. 명령은 `rm -rf "<임시 폴더>" && ATLAS_DATA_DIR=<별도 임시 폴더> ATLAS_DEMO_SELF=off ATLAS_PORT=4782 ATLAS_E2E_FAKE_BRIEFING=1 npm run serve`다. 설정은 `url` health, `reuseExistingServer: false`, 빌드가 없으므로 첫 서버보다 짧은 `timeout`이다. 4781용 `E2E_DATA_DIR`과 다른 폴더여야 한다는 점도 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/infrastructure-design/infrastructure-specification.md > 4절 "설정과 모드" (e2e는 서버 둘) | Host·Origin 검사는 서버가 받은 `ATLAS_PORT` 하나로 허용 목록을 만든다(`src/server/http/app.ts`의 `allowLists(port, …)`). 그래서 4782 서버는 `127.0.0.1:4782`와 `localhost:4782`만 받고, 문제가 없다. 다만 기존 e2e 명세 여럿(u13·u14·u17·u24 등)이 `E2E_PORT`로 만든 `ORIGIN` 상수(4781)를 쓴다. 새 명세가 그 상수나 헬퍼(`csp.ts` 등)를 그대로 가져오면 4781을 부르게 된다. 명세에는 이 점이 없다. | 4782 포트 상수(예: `E2E_BRIEFING_PORT`)를 `playwright.config.ts`에서 내보낸다고 적는다. 새 명세는 `test.use({ baseURL })`와 이 상수에서 만든 `ORIGIN`만 쓴다고 적는다. 기존 `E2E_PORT` 내보내기는 그대로 둔다고 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/infrastructure-design/cicd-pipeline.md > 3절 "넣지 않는 것" | 실제 저장소 상태에서 `.DS_Store`와 `aidlc/.aidlc-subagent-inflight`는 추적 안 됨이고 `.gitignore`에도 걸리지 않는다(`git check-ignore`가 아무것도 내지 않는다). `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`도 추적 안 됨이다. 기록 커밋은 `aidlc/` 아래 파일을 많이 담으므로 `git add aidlc`나 `git add -A`는 이 셋을 모두 쓸어 담는다. 문서는 "`git status`로 대조한다"고만 해서, 사람이 눈으로 거르는 방식이다. 또 이 커밋에 들어갈 deferred-backlog의 경로(`aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`)가 적혀 있지 않다. 이 파일은 방금 말한 금지 파일과 같은 `knowledge/` 아래에 있다. | 커밋은 경로를 하나씩 지정해 만들고(`git add` 대상 목록에 위 세 파일이 없음), 커밋 직전에 `git diff --cached --name-only`로 금지 목록과 대조한다고 적는다. deferred-backlog의 전체 경로를 적는다. `.DS_Store`는 U33과 무관하니 요청자가 원하면 `.gitignore` 항목을 따로 더한다고만 알린다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/infrastructure-design/cicd-pipeline.md > 2절 "CI" 행 | CI 시간 위험이 푸시 뒤에야 판정된다. 지난 푸시 값은 U32가 Node 22 29분 51초·Node 24 23분 23초였고 U31이 Node 22 23분 5초·Node 24 36분 28초다(내가 `gh run view`로 확인: 43617951909 verify Node 22 16:52:15~17:15:20, Node 24 16:52:15~17:28:43). 두 Node 사이를 오가며 6~13분씩 흔들리는데, 38분 기준까지 남은 몫은 1분 32초뿐이다. 이 단위의 새 시험이 1분(NFR9.332)을 쓰면 37분 30초 언저리가 된다. 문서의 처리는 "코드 요약에 예상 증가를 먼저 적고 푸시 뒤 실측"이다. 그런데 38분을 넘으면 "다음 단위 전에" 묻는다는 것은 이미 푸시한 뒤라는 뜻이다. 45분 제한과 `cancel-in-progress` 때문에 푸시 두 번이 겹치면 실행이 취소될 수도 있다. | 푸시 전 어림 규칙을 하나 더한다. 예를 들어 Node 24 기준선 36분 28초에 새 e2e 수 × 평균 5.4초(17.3분 ÷ 193)와 새 시험 파일의 Vitest 증가분을 더해, 37분을 넘으면 푸시 전에 요청자에게 e2e 나누기를 묻는다. 푸시 뒤 측정 판정에는 두 Node 중 긴 쪽을 쓴다고 적는다. 시간 값은 올리지 않는다는 원칙은 그대로다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u33-briefing-thread/infrastructure-design/cicd-pipeline.md > 2절 "기준선" 행과 "perf" 행 | 같은 표에서 기준선은 "perf 8파일", perf 행은 "perf 프로젝트(9파일)"와 "지금 perf 8파일 그대로"라고 적는다. 실제 `vitest.config.ts`의 perf include는 줄 8개(폴더 7개와 `trace-scale.test.ts`)다. 새 `briefing.perf.test.ts`를 더하면 9개이므로 숫자 자체는 맞다. 다만 "그대로"와 "9파일"이 한 칸에 있어 읽는 사람이 모순으로 볼 수 있다. 팀 관행 문서의 "지금 6파일"과도 달라 후속 단위에서 헷갈리기 쉽다. | "8 → 9(새 `briefing.perf.test.ts` 하나)"로 쓴다. 기준선 행에 "perf include 줄 8개"라고 센 대상을 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Playwright 1.64.1 소스 확인(`node_modules/playwright/lib/runner/index.js`) | `webServer` 배열은 플러그인 작업으로 순서대로 `await` 실행됨 | 두 번째 서버가 첫 서버의 build·health 뒤에 시작한다는 가정은 맞다. Host·Origin 허용 목록은 서버가 받은 `ATLAS_PORT`로 만들어져 4782에서도 동작한다. CI 설정(`ci.yml`) 변경은 필요 없다 |
| 기준선 숫자 대조(`vitest.config.ts`, `eslint.config.js`, 직전 커밋 메시지) | PATH_TARGETS 62줄, `message:` 50개, perf include 8줄, 진입 705,342B(Node 22)·한도 709,610B(여유 4,268B), anomalies 3,453B, 시험 2,689개·97.17%·e2e 193개가 모두 일치 | 문서의 기준선은 정확하다. 5개 파일을 더하는 62 → 67과 메시지 50 → 52는 NFR 설계와 같다. NFR 설계 `logical-components.md` LC15의 "PATH_TARGETS +3"은 같은 문서 3절의 +5와 어긋나지만, 이 단계의 산출물이 아니다 |
| CI 실행 43617951909 시간 대조(`gh run view`) | Node 22 23분 5초, Node 24 36분 28초 | 문서의 시간과 일치한다. 이 값은 아직 deferred-backlog에 없으므로(U31 푸시 행 없음) 기록 커밋에 더한다는 계획은 필요하다 |
| 되돌리기 주장 대조(`src/server/app-settings/data-dir.ts`) | `prepareDataDir`는 최상위 이름 중 `*.json.tmp-*`만 지우고 `briefings/`는 건드리지 않음. U31 `read-cache.ts`의 `readdir`는 자기 폴더만 봄 | 옛 버전이 `briefings/`를 그대로 두는 주장은 맞다 |
| `git status`·`git check-ignore` | `.DS_Store`·`aidlc/.aidlc-subagent-inflight`·intent-brief 문서가 추적 안 됨이고 무시되지도 않음 | 위 Minor 3의 근거다 |

### Summary

인프라 설계는 코드와 맞는다. 순서 가정, 포트별 Host·Origin 허용 목록, 기준선 숫자, 되돌리기 주장 모두 확인됐고 클라우드 변경과 새 의존은 없다. 남은 것은 모두 Minor다. 4782 서버 명령을 명세에 완성해 적고, 커밋을 경로 지정으로 만들고, 푸시 전 CI 시간 어림 규칙을 더하면 개발자가 질문 없이 따를 수 있다.
