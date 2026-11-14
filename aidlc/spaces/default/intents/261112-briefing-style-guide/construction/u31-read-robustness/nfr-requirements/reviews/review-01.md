## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-14
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/security-requirements.md > NFR2.317 (통째로 해석하는 파일 512 MiB) | 상한을 512 MiB로 두고 "상한, 상한 + 1" 경계 시험을 요구한다. 512 MiB는 536,870,912바이트인데, Node(V8)의 문자열 최대 길이는 약 536,870,888자라서 파일 전체를 글자로 바꾸는 방식이면 상한 바로 아래에서 이미 실패한다. 경계 시험이 구현 불가이거나 상한 이전에 `ERR_STRING_TOO_LONG`이 난다. 어떤 파일이 "통째로 해석"되는지(감사 파일이 아닌 JSON 등)도 적혀 있지 않다. | 대상 파일 종류를 적고, 상한을 V8 문자열 한계보다 충분히 낮은 값으로 정하거나 해당 파일도 조각 읽기로 바꾼다. 경계 시험은 가짜 stat으로 하고 실제 읽기 한계 시험을 따로 둔다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/reliability-requirements.md > NFR6.316, security-requirements.md > NFR2.312·NFR2.314 | 반쯤 쓴 임시 파일을 "시작 때 지운다"고 하지만, 지금 `prepareDataDir`는 앱 데이터 폴더 최상위에서 `*.json.tmp-*`만 지우고(`readdir(dir)`, 하위 폴더 안 봄) `read-cache/` 안은 보지 않는다. 임시 파일 이름 모양도 정해져 있지 않다. 또 "깨진 캐시는 버린다"는 말이 삭제인지, 앱 설정 `sections.ts`처럼 이름만 바꿔 남기는 것인지 불분명하다. 이름만 바꿔 남기면 사람 이름·의사결정이 담긴 파일이 지우는 길 밖에 남는다. 출처 목록에서 없어진 id의 고아 캐시 파일을 정리하는 요구도 없다. | `read-cache/` 안의 임시 파일 정리를 시작 요구로 명시하고 이름 모양을 정한다. 버림은 삭제(이름 바꿔 보관 금지)로 못박는다. 시작 때 현재 출처에 없는 캐시 파일을 지우는 요구와 시험을 더한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/reliability-requirements.md > NFR6.313, NFR6.315 / security-requirements.md > 2절 "지우는 길" | 캐시 쓰기는 스냅샷 교체 뒤 비동기로 하는데, 세대(generation) 규칙은 이어 읽기 "결과"에만 적용된다고 되어 있다. [읽기 캐시 지우기]나 출처 삭제가 진행 중인 캐시 쓰기와 겹치면, 이름 바꾸기가 지운 뒤에 일어나 방금 지운 파일이 되살아날 수 있다. 개인정보 판단은 이 지우는 길이 믿을 만하다는 데 기대고 있다. | 캐시 쓰기도 세대를 확인하고, 지우기·출처 삭제는 진행 중인 쓰기를 기다리거나 취소하도록 요구한다. 겹침 시험(쓰기 중 지우기, 쓰기 중 출처 삭제 → 파일 없음)을 판정 기준에 더한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/performance-requirements.md > NFR1.315, NFR1.316 / tech-stack-decisions.md > NFR9.312 | NFR1.315는 "서버 시험(실제 시계)"인데 NFR9.312는 실제 시간 시험을 perf 프로젝트에 두라고 한다. NFR1.316만 perf 1파일이라 NFR1.315가 바쁜 server 풀에서 도는지 불분명하다. 2초와 1초가 CI 여유 2배를 이미 곱한 값인지도 없다. 64 MiB 가까운 캐시의 해석+검증이 1초 안에 드는지 실측 근거도 없다(JSON.parse만이 아니라 검증 후 새 객체 만들기 포함). 또 캐시를 서버가 열리기 전에 읽는지 후에 읽는지, 읽는 동안 이벤트 루프를 1초까지 막아도 되는지(API 지연 시험과 충돌)가 적혀 있지 않다. | NFR1.315도 perf 파일에 넣거나 이유를 적는다. 2초·1초가 한도 값인지 여유 포함 값인지 밝힌다. NFR Design에서 실측하고, 넘으면 한도를 올리지 말고 측정 방식을 안정시키는 팀 규칙대로 가는 경로(조각 해석, 출처별 양보)를 정한다. perf 파일을 더하면 `vitest.config.ts`의 server 프로젝트 제외 목록과 perf include 둘 다 갱신해야 함을 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/tech-stack-decisions.md > 1절 "가짜 시계" | "Vitest 가짜 타이머 또는 주입한 시계 함수"로 열어 두었다. 가짜 타이머를 실제 파일 핸들·`fs/promises`와 섞으면 흔들리기 쉽다. NFR1.312·NFR6.312의 판정이 이 선택에 달려 있다. | 주입한 시계 함수(`now`, 지연 타이머)로 정한다. 시험에서 실제 파일 입출력이 필요한 경우는 가짜 핸들만 쓴다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/security-requirements.md > NFR2.316 | 로그 규칙의 대상에 `unhandledRejection`, `uncaughtException`, 다시 읽기 관리자는 들어 있지만, 지금 `main.ts`의 "server failed to start"·"start-up failed"(`err.message` 기록)와 `main.ts:232`의 오류 줄은 빠져 있다. 캐시를 시작 때 읽는 새 경로에서 같은 모양이 생길 수 있다. | 대상에 시작·종료 경로의 오류 줄을 더하거나, 이 단위가 건드리는 줄만 대상임을 밝힌다. 출처 id가 사용자가 붙인 이름일 수 있는지 확인하고, 그렇다면 로그 값 허용 목록에서 id의 성격을 정한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/security-requirements.md > NFR2.315 / 2절 | 새 POST 경로에 본문 크기 상한·`Content-Type` 검사, relPath 비교 방식(문자열 그대로 비교, 유니코드 정규화 없음)이 없다. 또 "저장소 밖이라 Forbidden과 어긋나지 않는다"는 판단은 `prepareDataDir`가 저장소 안 경로를 거부한다는 사실(`isInsideRepo`)에 기대는데 그 근거를 적지 않았다. | 본문 상한(수백 바이트)과 정확 비교 규칙을 한 줄 더한다. 개인정보 판단에 `prepareDataDir`의 저장소 안 거부를 근거로 인용한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/tech-stack-decisions.md > NFR9.311, NFR11.311 / reliability-requirements.md > 되돌리기 | PATH_TARGETS 소유 단위를 이 단위가 새로 만드는 순수 파일로만 말한다. 공유 파일(`safe-fs.ts`의 `ino` 추가, `manager.ts`, 감사 해석기)은 소유자가 아니어도 전체 실행에서 95%를 지켜야 한다는 팀 규칙을 적지 않았다. ESLint 경계는 NFR Design으로 미뤘는데, 캐시 모듈이 쓰기를 하는 `reread/`에 대한 기존 쓰기 금지 경계가 있는지 확인이 없다. 되돌리기에서 "옛 버전은 모르는 설정 부분을 그대로 둔다"도 시험으로 확인한 문장이 아니다. | 공유 파일의 95% 유지 문장을 더한다. NFR Design에서 경계 블록을 정할 때 `reread/` 쓰기 허용 범위를 함께 정한다. 되돌리기 주장을 옛 `sections.ts` 규칙으로 확인하는 시험이나 확인 기록을 요구한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/nfr-requirements/performance-requirements.md > NFR8.311~NFR8.313 | 진입 +800B와 띠 규칙(1,200B)은 현재 여유 4,692B(U46 뒤 Node 22)와 `ENTRY_GZIP_LIMIT` 709,610과 맞고, 팀의 CI 숫자 규칙과도 맞다. 다만 새 청크 `read-settings`는 `check-bundle.mjs`에 상수와 경로 줄을 더해야 하는데 이를 구현 작업으로 적지 않았다. 남는 몫(U33~U36, U39~U45)이 이 단위 +1,200B 뒤 얼마인지도 없다. | NFR8.313에 `READ_SETTINGS_CHUNK`·한도 상수 추가를 판정 기준으로 적는다. 남는 여유 계산을 한 줄 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 읽기 전용 코드 대조 (`scripts/check-bundle.mjs`, `vitest.config.ts`, `app-settings/data-dir.ts`, `sections.ts`, `main.ts`, `shell-context.tsx`) | `ENTRY_GZIP_LIMIT` 678,890+30,720 = 709,610 일치. perf include 7개 일치. `STATUS_FAST_POLL_MS` 1,000 일치. 임시 파일 정리는 최상위 `*.json.tmp-*`만. `main.ts` 275~279, 232, 295에 `message` 기록 줄 있음. | 수치 주장은 코드와 맞는다. 임시 파일 정리 범위와 오류 줄 범위는 요구가 코드를 앞서 있다(Major 2, Minor 3). |
| 빌드·시험·번들 측정 | 실행하지 않음 | NFR 단계라 구현이 없다. 기록한다. |

### Summary

수치(진입 한도, 여유, perf 파일 수, 폴링 간격)와 추적표(NFR1~NFR12, NFR10 해당 없음)는 맞고 프라이버시 판단도 대체로 타당하다. 그러나 512 MiB 상한이 V8 문자열 한계와 맞지 않고, 캐시의 임시 파일 정리·삭제 의미·쓰기와 지우기의 경쟁이 비어 있어 개인정보 판단이 기대는 "지우는 길"이 보장되지 않는다. 이 셋을 고치면 READY에 가깝다.
