## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/cicd-pipeline.md > 2절 "e2e" 행과 "CI" 행(폭 판정 NFR9.414) | 폭 판정이 "CI 글꼴이 정한다"고만 적혀 있고 푸시 전에 리눅스 글꼴로 확인하는 단계가 없다. U40은 같은 모양(로컬 macOS 글꼴 통과, CI 리눅스 글꼴 실패)으로 `CI fixes:` 한 번을 썼다. 이 파이프라인대로면 B5가 로컬에서 통과한 뒤 푸시해 같은 실패를 다시 겪을 수 있고, 그때 판정선을 어떻게 다루는지(기준을 낮추지 않음, 내용·줄바꿈을 고침)만 있다. 긴 이름 가짜 응답이 여유 역할을 하지만 글꼴 폭 차이를 재는 단계는 아니다. | e2e 행에 푸시 전 확인을 더한다. 예를 들어 리눅스 글꼴이 있는 Playwright 컨테이너나 같은 글꼴로 B5만 한 번 돌리고 그 결과를 코드 요약에 적는다. 그런 환경이 없으면 "CI 첫 실행의 B5 실패는 예상된 경로이고 `CI fixes:` 한 번까지 허용한다"고 적고, 폭 숫자(막대 열 비율, 잰 폭)를 실패 메시지에 넣게 해 한 번에 고치게 한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/cicd-pipeline.md > 2절 "e2e" 행 | e2e 개수가 맞지 않는다. 행은 "U41 명세 약 7개 = 약 226개"라고 쓰지만, 같은 행과 performance-design.md 5절은 한 명세 파일에 묶음 B1~B6(여섯)을 둔다. 상위 NFR9.412(`nfr-requirements/tech-stack-decisions.md`)는 불러오기 약 7회·axe 10회, 5절은 불러오기 6회·axe 12회로 숫자가 다르다. 시험 수 "약 7"은 어디에도 근거가 없다. | 새 e2e 시험 수를 묶음에서 세어 정확한 값으로 쓴다(B2를 B1에 합치는지 포함). 판정은 "219 + N, 모두 녹색"으로 한다. 상위 NFR9.412의 7회·10회가 5절의 6회·12회로 바뀐 것을 코드 요약 편차에 한 줄 남긴다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/cicd-pipeline.md > 2절 "묶음" 행과 "기준선" 행 | 판정선이 숫자로 적혀 있지 않다. 기준선은 "코드를 고치기 전에 잰다"고만 되어 있다. 직전 기록(U40 코드 요약: Node 22·24 703,554B)으로 판정선이 약 704,354B(한도 709,610B 안)라는 교차 확인 숫자가 없다. 기준을 측정하는 Node 버전별 명령(`npx -y node@22 scripts/check-bundle.mjs`, `node@24`)도 "같은 빌드 산출물의 gzip을 다른 Node로 잰다"는 점이 적혀 있지 않다. | 기준선 행에 예상 기준 703,554B와 판정선 약 704,354B를 적고, 잰 기준이 이 값과 다르면 이유를 코드 요약에 적게 한다. 두 Node 값이 서로 다를 때는 Node별로 따로 판정한다는 문장을 더한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/cicd-pipeline.md > 2절 "시험 항목" 행 | 시험 항목 (1)~(11)은 NFR 번호에는 묶여 있지만 파일·위치가 없다. "실제 시험에 대응하는가"를 파일 이름으로 확인할 수 없다. 예외는 e2e 명세 `tests/e2e/u41-screens-reports-cost/reports-cost.spec.ts`뿐이다(performance-design.md 5절). 러너 등록(`vitest.config.ts` server `.ts`, web `.tsx`)과 개수 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`의 `toHaveLength(71)`)은 실제와 맞다. 그러나 같은 파일에는 U40 선례처럼 단위 범위 실행 시험(`scopedUnits(['run','tests/u40-screens-intent-detail'])`)도 있어 U41 몫이 필요한지 적혀 있지 않다. | 항목마다 시험 폴더(`tests/u41-screens-reports-cost/web/…`, 이동한 U13 시험 등)를 한 줄로 적는다. 러너 등록 행에 U41 범위 실행 시험을 더할지 판단해 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/cicd-pipeline.md > 3절 기록 커밋 목록 | 목록이 현재 작업 트리와 어긋난다. `unit-of-work.md`, U40 `code-summary.md`(편차 11 변경 줄), `deferred-backlog.md`(U40 푸시 43814210392와 수정 43819534899)는 이미 작업 트리에서 고쳐져 있는데 문장은 "더한다"로 되어 있다. 반대로 U41 자신의 푸시 시간은 같은 푸시 안에서 알 수 없어 이 기록 커밋에 들어갈 수 없다(U40 선례는 앞 단위 시간을 다음 단위가 더함). 또 `git status --short`의 `??` 목록이 "넷뿐"이라는 대조는 그 넷이 실제로 있지 않을 때 맞지 않고, `M` 줄에 목록 밖 파일이 남는지는 대조하지 않는다. functional-design 변경 줄은 단위 기록 폴더로 덮이지만 이름으로 적혀 있지 않다. | "더한다"를 "이미 고쳐진 것을 확인해 담는다"로 바꾸고 U41 푸시 시간은 U42 기록에서 더한다고 적는다. 커밋 직전 대조에 `git status --short`에 목록 밖 `M`·`??` 줄이 없다는 조건과 "넷 이하"를 더한다. functional-design 변경 줄과 단계별 `memory.md`(functional-design·nfr-requirements·code-generation)가 이 단위 폴더 밖에 있어 따로 담긴다는 것을 이름으로 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/traceability.json > upstream_ids NFR1.44, NFR1.45 | 두 ID는 U41 NFR 요구에 자기 줄이 없다. NFR1.411 안에서 U13 시험을 가리키는 인용으로만 나온다(`tests/e2e/u13-cost-report-charts/charts.spec.ts`에 실제 시험은 있고 NFR1.44가 두 시험에 쓰임). 그래서 "OK"가 이 단위의 줄이 아니라 U13 줄에 의존한다. | coverage 목표에 "NFR1.411 인용, U13 시험이 판정"이라고 밝히거나 upstream_ids에서 빼고 NFR1.411 하나로 둔다. 같은 상위 ID가 비용 차트와 보고·히트맵 두 시험에 쓰이는 것도 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/cicd-pipeline.md > 2절 "CI" 행 | "새 시험 시간 합"을 CI에서 어떻게 뽑는지가 없다. e2e는 Playwright `list` 보고서의 시험별 시간으로 가능하지만, verify 작업의 Vitest는 파일별 시간이 기본 출력에 잘 드러나지 않을 수 있다. 작업 전체 시간은 같은 코드에서도 Node 24 e2e가 13분 8초와 19분 49초로 흔들려(U40 실행 두 번) 1분 기준 판정에 쓸 수 없다. | 합을 어디서 읽는지(Playwright list 줄, Vitest 파일별 Duration)를 적고, 전체 작업 시간이 아니라 이 합으로 판정한다고 못 박는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/infrastructure-design/infrastructure-specification.md > 4절 되돌리기 | 되돌리기 설명은 대체로 맞다(저장소·데이터 형식·실행 의존이 그대로라 `npm ci` 불필요, `git revert` 후 PATH_TARGETS·시험 폴더도 함께 사라짐). 빠진 점은 `git revert`가 U41 시험 폴더와 `vitest.config.ts` 등록을 함께 되돌리는 대신 이미 푸시된 기록 커밋의 상태가 앞서 있다는 것, 그리고 CI가 revert 뒤 다시 녹색인지 확인하는 단계다. | "revert 뒤 `npm run verify`와 푸시 후 CI 녹색까지 확인하고 기록 커밋에 되돌림 메모를 남긴다"를 한 줄 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `scripts/check-bundle.mjs` 상수 대조 | `ENTRY_GZIP_LIMIT` = 678,890 + 30,720 = 709,610B, `DECISION_GRAPH_LIMIT_BYTES` 30,720, 청크 한도 상수 존재 | 문서의 한도 숫자와 일치. 판정선(기준 + 800B)은 도구가 막지 않는다는 문서의 설명도 맞다. |
| `vitest.config.ts` / `vitest-config.test.ts` 대조 | `toHaveLength(71)`, server `.ts`·web `.tsx` 목록에 U40까지 등록, perf 묶음 폴더 8개 | PATH_TARGETS 71 → 72, 러너 등록 설명은 실제와 맞다. U41 범위 실행 시험 필요 여부는 미정(Minor). |
| `.github/workflows/ci.yml` 대조 | verify·e2e Node 22/24 각 45분, audit 작업, `cancel-in-progress` | "다섯 작업"과 "한 번에 푸시" 설명이 맞다. `playwright.config.ts`는 `workers: 1`, `list` 보고서. |
| traceability.json ID 해석 | 29개 중 27개가 NFR 요구 표에 자기 줄 있음, NFR1.44·NFR1.45는 인용만 | 위 Minor 참고. |
| `git check-ignore` | `.DS_Store`, `aidlc/.aidlc-subagent-inflight`, `.aidlc-scratch/`는 무시되지 않음 | 문서의 "경로 하나씩 담기 + 커밋 직전 대조" 방식이 필요한 이유와 맞다. |

### Summary

인프라 변화가 없고(새 청크·의존·서버 변경 없음) 기준선·판정선·측정 절차·되돌리기가 개발자가 따라 할 수 있을 만큼 구체적이어서 READY다. 다만 U40에서 실제로 실패한 글꼴 폭 판정에 푸시 전 보호 단계가 없다는 점(Major 1건)과, e2e 개수·판정선 숫자·기록 커밋 목록·시험 파일 대응의 정밀도 부족(Minor)은 게이트에서 반영 여부를 판단하면 된다.
