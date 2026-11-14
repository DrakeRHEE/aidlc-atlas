## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-14
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/infrastructure-design/traceability.json > upstream_ids, coverage | NFR 설계의 추적성 파일은 44개 ID를 싣는데 이 파일은 35개만 싣는다. 빠진 12개는 NFR1.313(진행 값), NFR1.317(바뀐 것 없으면 디스크 쓰기 0회), NFR6.324(고아 캐시 파일 시작 때 지움), NFR6.319~6.322, NFR3.311, NFR4.311, NFR5.311, NFR7.311, NFR12.311이다. 이 가운데 NFR1.317과 NFR6.324는 앱 데이터 폴더 배치와 디스크 쓰기량에 직접 닿는데 인프라 명세 2절에 언급이 없다. 반대로 NFR5.1·NFR5.2·NFR11.1은 NFR 설계 목록에도, 이 단위의 요구사항 문서에도 ID로 없다. `eslint.config.js`의 기존 경계를 가리키는 이름이다. 이것을 상위 ID로 올려 N/A 행을 만들었다. 그래서 상위 목록과 어긋나 추적성 검사에서 빠진 ID가 GAP으로 나올 수 있다. | 추적성 도구를 `--write-upstream`으로 다시 돌려 44개를 그대로 채우고, 빠진 12개에 OK 또는 이유가 있는 N/A 행을 단다. 예를 들어 NFR1.317과 NFR6.324는 인프라 명세 2절의 폴더 배치(고아 파일 정리, 바뀐 것 없는 5분 다시 읽기는 쓰기 0회)로 단다. NFR5.1·NFR5.2·NFR11.1은 상위 ID에서 빼고, 기존 경계 확인은 NFR11.311 행의 target에 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/infrastructure-design/cicd-pipeline.md > 2절 CI 행, 3절 | CI 시간 기준이 "verify를 1분 넘게 늘리지 않음"인데 무엇과 비교하는지가 없다. 기준선인 U46 푸시는 Node 22 27분 17초, Node 24 21분 23초다(실행 43595385753, `gh run view`로 확인). 같은 구간의 실행 사이 편차(21~29분)가 1분보다 훨씬 크므로 전체 시간으로는 1분을 판정할 수 없다. 또 `ci.yml` 주석대로 남은 단위가 단위마다 +0.5~1분씩 더하면 38분 선에 닿을 수 있는데, 누적 판단 자리가 없다. | 비교 대상을 "시험+커버리지 단계의 Vitest Duration과 e2e 단계 시간"으로 정하고(전체 시간이 아니라), 기준선 값은 U46 실행에서 읽어 적는다. 이 단위의 시험 파일 수와 e2e 개수 증가분으로 예상 증가를 먼저 어림해 코드 요약에 남긴다. 누적은 deferred-backlog의 CI 시간 행에 이 단위 푸시 시간을 더해 이어 본다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/infrastructure-design/cicd-pipeline.md > 3절 기록 커밋에 함께 넣는 것 | 기록 커밋 목록이 인셉션 문서 다섯(requirements, stories, story-map, unit-of-work, contract-summary)과 deferred-backlog만 적는다. 문서 다섯은 작업 트리의 수정 파일과 맞다. 하지만 이 단위의 기록 폴더(`construction/u31-read-robustness/`), `aidlc-state.md`, 감사 파일, 단계 일기는 빠져 있다. 작업 트리에는 커밋하면 안 되는 `.DS_Store`, `aidlc/.aidlc-subagent-inflight`와, 어느 단위 몫인지 정해지지 않은 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`가 untracked로 있다. 인셉션 문서가 이미 수정된 채로 있어 이 단위 커밋과 섞일 위험도 있다. | 목록에 "이 단위 기록 폴더·상태·감사·일기"를 더하고, `.DS_Store`와 `.aidlc-subagent-inflight`는 제외한다고 적는다. intent-brief 파일은 요청자 문서이므로 이 커밋에 넣을지 따로 넣을지를 정한다. 커밋 전 `git status`로 목록과 대조한다는 한 줄을 둔다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/infrastructure-design/infrastructure-specification.md > 2절 앱 데이터 폴더 배치, 5절 되돌리기 | 배치도에 `large-files.json`의 깨진 파일 처리가 없다. `sections.ts`는 깨진 부분 파일을 `<이름>.broken-<UTC 시각>.json`으로 바꿔 남기고 기본값으로 시작한다. 이 파일은 어떤 sweep도 지우지 않아 폴더에 쌓인다. 읽기 캐시의 고아 파일 시작 정리(NFR6.324)와, `read-cache/`가 이미 있을 때 0700으로 좁히는 것·심볼릭 링크는 건드리지 않는 것(security-design SC-3·SC-5)도 배치 설명에 없다. 되돌리기 문단은 README에 남은 캐시를 지우는 법을 적는다고 하는데, README 변경이 어느 커밋에 드는지 pipeline에 없다. | 배치도에 `large-files.broken-*.json`이 생길 수 있음과 지우는 방법(손으로 지움, 캐시와 달리 자동 정리 없음)을 한 줄 적고, sweep이 하는 일(고아·임시 파일 삭제, 그 밖의 이름·심볼릭 링크는 무시)과 기존 폴더의 모드 좁히기를 한 줄로 요약한다. README의 캐시 지우기 안내를 작업 단위 커밋 내용에 넣는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/infrastructure-design/cicd-pipeline.md > 2절 단계 표 (러너 등록, 묶음 행) | 묶음 쪽 설정 변경이 단계 표에 없다. NFR 설계 4절은 `vite.config.ts`의 `read-settings` 청크 이름 묶음 항목과 `check-bundle.mjs`의 `READ_SETTINGS_*` 상수, `.d.mts`, U13 check-bundle 시험의 목록 기대값을 바꾼다고 했다. 이 설계 문서는 3절에서 `vite.config.ts`와 `check-bundle.mjs`만 언급하고 `.d.mts`·U13 시험은 말하지 않는다. 이 항목이 없으면 청크가 이름으로 만들어지지 않거나 진입에 섞이는데, 그 확인(정적 도달 없음)은 묶음 행에 있으나 선행 변경 단계가 없다. | "러너 등록" 행 옆에 "묶음 등록" 행을 두고 위 네 파일 변경과, 변경 뒤 `read-settings path` 줄과 정적 도달 검사 통과를 판정으로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `grep -c "message:" eslint.config.js` | 47 | 파이프라인의 기준선 47과 같다. 47 → 50은 경계 B1~B3 각 하나일 때 맞다. |
| `.github/workflows/ci.yml` | verify 두 매트릭스(Node 22·24, `timeout-minutes: 45`)와 dependencies 한 작업, 배포 작업 없음 | "세 작업 녹색"과 45분 한도·38분 나누기 규칙이 설정·주석과 맞다. CI 파일을 안 바꾼다는 판단도 맞다. |
| `gh run view 43595385753` | verify Node 22 12:33:09~13:00:26(27분 17초), Node 24 12:33:09~12:54:32(21분 23초) | 문서의 U46 푸시 시간과 일치한다. |
| 진입 여유 | 709,610 − 704,918 = 4,692B | 인프라 명세 3절의 "지금 여유 4,692B"와 일치한다. +800B 목표, +1,200B 멈춤 규칙은 NFR 설계 4절과 같다. |
| `vitest.config.ts` perf include | u15·u16·u21·u23·u25·u32 폴더 여섯 줄(+ u9 trace-scale = 7파일) | 기준선 perf 7 → 8파일과 맞다. |
| `data-dir.ts` `prepareDataDir` | 맨 위 `*.json.tmp-*`만 지우고 하위 폴더는 보지 않음, 폴더 0700 | 되돌리기 문단(옛 버전은 `read-cache/`를 건드리지 않음)과 일치한다. |
| `sections.ts` | `FILE_MODE = 0o600`, 임시 파일은 같은 폴더, 부분 이름은 `^[a-z][a-z0-9-]*$` | `large-files`(0600) 배치 주장과 맞다. |
| 추적성 대조(NFR 설계 44개 대 이 단계 35개) | 12개 빠짐, 3개는 상위 목록에 없는 이름 | Major 항목 참조. |

### Summary

로컬 전용 앱의 파이프라인은 CI 설정 변경 없이 기존 `npm run verify`와 Node 22 재측정으로 짜여 있고, 기준선 수치와 진입 구간·멈춤 규칙·앱 데이터 폴더 권한·되돌리기는 코드와 NFR 설계에 맞게 검증되었다. 가장 걸리는 것은 추적성 파일이 NFR 설계의 상위 ID 12개를 싣지 않고 코드 경계 이름 세 개를 ID처럼 올린 점이며, 나머지는 CI 시간 판정 기준·기록 커밋 목록·폴더 배치 설명의 보완이다.
