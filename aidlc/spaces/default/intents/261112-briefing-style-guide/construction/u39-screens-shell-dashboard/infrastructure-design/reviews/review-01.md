## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-15
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u39-screens-shell-dashboard/infrastructure-design/cicd-pipeline.md > 2절 기준선 행, 시험+커버리지 행 | 시험 수 "2,908"은 건너뛴 2개를 포함한 숫자다. CI 로그(실행 43687248812, Node 22·24)는 "2906 passed, 2 skipped (2908)"로 찍는다. 기준선을 "2,908 통과"로 읽으면 첫 실행에서 숫자가 어긋나 보인다. | 기준선을 "2,906 통과 + 2 건너뜀 = 2,908"로 적고, 코드 요약의 비교도 같은 말로 한다. | New |
| R-02 | Minor | cicd-pipeline.md > 2절 CI 행 | "새 시험이 어느 작업도 1분 넘게 늘리지 않음"을 단일 실행 하나와 비교하는데, 이 기준은 CI 흔들림보다 작다. 같은 실행에서 e2e는 Node 22가 17분 42초, Node 24가 12분 58초로 약 5분 차이다. U31 푸시는 같은 코드인데 Node 22 23분 5초, Node 24 36분 28초였다(deferred-backlog.md CI 행). 게다가 푸시 전 e2e 어림 약 58초는 1분 한도에 2초만 못 미친다. 같은 단위 문서에서 불러오기 횟수도 다르다(nfr-requirements/tech-stack-decisions.md NFR9.392는 8회·약 49초, performance-design.md는 11회·약 54초이고 같은 문서 64줄은 6회로 적는다). 어느 값이 맞는지 알 수 없다. | (1) 불러오기 횟수와 어림을 한 숫자로 맞춘다. (2) 푸시 뒤 판정은 단일 값 비교 대신, 새 명세의 Playwright 항목별 시간과 Vitest 새 파일 시간을 직접 더한 값으로 한다. 두 Node 총시간 차이는 참고로만 둔다. (3) 38분 선은 그대로 둔다. | New |
| R-03 | Minor | cicd-pipeline.md > 2절 CI 행 ("새 시험 파일의 로컬 Vitest 시간 × 1.6") | verify 푸시 전 어림의 배수 1.6에 근거가 없다. 문서에 로컬 대 CI 비교값이 하나도 없다. 근거 없는 배수가 "1분 넘으면 명세를 나눈다"는 결정을 좌우한다. | 1.6의 출처(예: 앞 단위의 로컬 대 CI 쌍)를 적거나, 배수를 정하지 않고 "푸시 뒤 실측으로 판정"으로 바꾼다. | New |
| R-04 | Minor | cicd-pipeline.md > 3절 "넣지 않는 것" | 넣지 않는 파일 가운데 `.DS_Store`, `aidlc/.aidlc-subagent-inflight`, `.aidlc-scratch/`는 `.gitignore`에 없다. `git check-ignore`가 앞의 둘을 무시 대상으로 보지 않고 `git status`에도 `??`로 뜬다. 막는 것은 "경로 하나씩 지정"이라는 절차뿐이다. 또 `coverage/`는 이미 무시되므로 "coverage/ 아래 측정 스크립트"는 새어 나갈 길이 없는 항목이다. 반대로 폴더 단위 add(`construction/u39-screens-shell-dashboard/`)는 그 폴더 안의 뜻밖의 파일도 담는다. 계정 정보가 있는 `intent-briefs/2026-11-12-bedrock-briefing.md`도 같은 상태다. | 커밋 직전에 `git diff --cached --name-only`와 함께 `git status --short`의 `??` 목록이 위 네 파일뿐인지도 확인하라고 적는다. 폴더 add 뒤에도 같은 대조를 한다. `coverage/`는 목록에서 빼거나 "이미 무시됨"으로 고친다. | New |
| R-05 | Minor | cicd-pipeline.md > 1절 3단계, 3절 | 작업 단위 커밋과 기록 커밋을 따로 푸시하면 ci.yml의 `concurrency: cancel-in-progress: true` 때문에 앞 실행이 취소된다(U38 푸시 실행 43394601874가 cancelled였다). 문서는 "하나씩 만들고 푸시"라고만 해서 푸시 시점이 불분명하다. 기준선으로 쓰는 실행 43687248812도 기록 커밋 c622498의 푸시다. | 두 커밋을 한 번에 푸시한다고 적는다. 따로 푸시한다면 앞 실행이 취소되어도 판정은 뒤 실행으로만 한다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u39-screens-shell-dashboard/infrastructure-design/infrastructure-specification.md > 4절 되돌리기 | `git revert`로 되돌린다는 설명은 U39 직후에만 맞다. 뒤 단위(U40~U45, 진입 몫 표에 이름이 나온다)가 U39의 `ShellNotice` 확장이나 상단 표시줄 항목을 쓰면 단독 revert는 충돌하거나 타입이 깨진다. 이 한계가 적혀 있지 않다. 설정·서버·의존이 그대로라는 설명(`npm ci` 불필요)은 맞다. | "U39 다음 단위가 시작되기 전까지의 되돌리기"라고 범위를 적는다. 그 뒤에는 이전 태그나 커밋 체크아웃(팀 Deployment 방식)을 쓴다고 덧붙인다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `gh run view 43687248812 --json jobs` | verify Node 22 19분 43초, Node 24 18분 15초, e2e Node 22 17분 42초, Node 24 12분 58초 | 문서의 시간이 모두 맞다. |
| `gh run view 43687248812 --log` | Vitest Duration 1031.11초 / 946.70초, e2e `199 passed (16.5m)` / `(11.5m)`, 진입 Node 22 705,405B(한도 709,610) | 문서의 숫자와 일치한다. 시험 수는 2906 passed + 2 skipped로 찍힌다(Minor 1). |
| 저장소 대조 | `eslint.config.js`의 `message:` 52, `PATH_TARGETS` 항목 67, perf 프로젝트 include 9개 | 기준선 숫자가 맞다. 진입 여유 4,205B(709,610−705,405)도 맞고, 뒤 단위 몫 합 2,700B 대비 약 105B 여유라는 계산도 성립한다. |
| ci.yml · package.json · playwright.config.ts | verify·e2e·dependencies 다섯 작업, 각 45분, `test:e2e`, 두 e2e 서버(`ATLAS_DEMO_SELF=off`, 4782는 가짜 브리핑) | 문서의 CI 설명과 맞고 CI 설정 변경이 필요 없다는 판단도 맞다. 단계 명령은 모두 실행할 수 있다. |
| `deferred-backlog.md` 경로 | `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md` 존재, CI 행이 "나눈 뒤 시간을 더하는 일이 남았다"고 적음 | 기록 커밋 항목이 맞다. |
| traceability.json | NFR 21개 모두 OK, 대상 절이 실제 문서에 있다 | 빠진 항목이 없다. |

### Summary

이 단위는 서버·의존·CI 설정을 바꾸지 않으므로 인프라 영향이 작고, 기준선 숫자와 CI 시간은 실제 실행과 저장소에서 모두 확인했다. 막는 문제는 없다. 남은 것은 CI 시간 판정 기준이 흔들림보다 촘촘하다는 점, 불러오기 횟수 어림이 문서마다 다르다는 점, 금지 파일을 막는 장치가 절차뿐이라는 점이다.
