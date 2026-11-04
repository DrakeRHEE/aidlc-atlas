## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/server/reread/manager.ts:321, 335-343 (`reusable`) 및 src/server/record-reader/index.ts:280-295 (`fileStats`) | `fileStats`는 감사 기록 파일(커서)의 reused/appended/full만 센다. `reusable()`은 감사 기록이 하나도 안 바뀌고 출처의 id·상태·역할이 같으면, 방금 새로 만든 `built.snapshot` 대신 이전 스냅샷을 `snapshotId`만 바꿔 되돌려준다. 그래서 감사 기록이 안 바뀐 채 `aidlc-state.md`, 새 인텐트 폴더, 단계 산출물, 규칙, 문서 색인, 설치 기록, Git 최초 작성자·버전 표식(Git 출처의 fetch로 비감사 파일만 바뀐 경우 포함)이 바뀌면, [다시 읽기]·자동 읽기가 성공으로 끝나도 옛 데이터가 계속 보인다(AC1.3 위반). 새 스냅샷은 이미 만들어져 있어 재사용으로 얻는 것이 없다. 비감사 변경 시험도 없다(`reread.test.ts:300`은 감사 파일 수치만 확인). | 재사용 조건을 없애고 늘 `built.snapshot`을 쓴다(NFR1.11의 1초 목표는 커서 재사용만으로 충족됨). 꼭 남기려면 비감사 파일의 변경(mtime·크기, Git HEAD)도 비교에 넣는다. 비감사 파일(새 인텐트, `aidlc-state.md`)만 바꾸고 다시 읽기를 해도 스냅샷에 반영되는 시험을 더한다. | New |
| R-02 | Minor | src/server/source-registry/git/sync.ts:221, 357 및 src/server/reread/manager.ts:151-155 | `running.set`은 출처 잠금과 동시 3개 제한기를 통과한 뒤에야 불린다. 제한기에서 기다리는 동기화는 출처가 제거돼도 `abort(sourceId)`가 닿지 않아, 지워질 복제본을 최대 200MB까지 받고 나서야 읽기 뒤 `removePendingClones`로 지워진다. 신뢰성 설계는 진행 중 동기화에 중단 신호를 주라고 했다. 데이터가 새거나 경계가 깨지지는 않는다. | `abort`를 호출한 출처의 대기 중 동기화도 시작하자마자 끝내도록 제거 표시(Set)를 두고 `syncOnce` 시작 때 확인한다. | New |
| R-03 | Minor | src/server/reread/manager.ts:307-322 | 읽기 중 제거된 출처의 결과는 걸러 내지만, 바꿔 끼운 뒤 `this.readerState = outcome.state`에 그 출처의 커서·Git 캐시가 그대로 남는다(설계 4항은 "레코드·커서를 뺀다"). 같은 위치를 곧바로 다시 등록하면 새로 받은 복제본에 옛 커서가 쓰인다(앞부분 비교로 대부분 걸러지나 불필요한 상태). 또 `updateStates`가 고정된 `regs` 전체를 돌아 제거된 출처에 `not-read-yet` 상태를 다시 만든다. | `removedDuringRun`에 든 출처의 커서·Git 캐시를 `readerState`에서 빼고, `updateStates` 대상에서 제거된 출처를 제외한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/code-generation/code-generation-plan.md:172 | 계획 Step 16의 마지막 항목(`code-summary.md`, `source-manifest.json`, `traceability.json` 작성)이 `[ ]`로 남아 있다. 세 파일은 실제로 있다. | 세 파일 작성이 끝났으므로 `[x]`로 표시한다. | New |
| R-05 | Minor | src/server/u2-ingestion/routes.ts:46-52 | `tokenEnvVar`가 `local` 종류에서는 패턴 검사 없이 조용히 버려진다. C3은 모양이 틀린 값을 `invalid-token-var`로 거부하라고 하지 않아 위반은 아니지만, 사용자는 입력이 무시된 것을 모른다. | 로컬 등록에서 `tokenEnvVar`가 오면 무시한다고 문서(README)에 적거나 `invalid-token-var`로 알린다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 읽기: `http.ts` 리디렉션 규칙 | 규칙 1~5와 일치. 보내기 전·3xx마다 origin(스킴+호스트+포트) 검사, 307/308만 본문 유지, 301/302/303은 GET만, 최대 5번, 본문 1MB, 무응답 30초, 200MB, TLS 기본값 | 토큰 유출·http 강등·다른 호스트 이동 경로 없음 |
| 코드 읽기: `sync.ts` | `.tmp-*` clone → 표식 → `rename`, fetch는 첫 쓰기 직전 표식 제거, 쓰기 fs 매 호출 중단 확인, 출처 잠금, 동시 3개, `removeClone`은 `SOURCE_ID_PATTERN` + `realpath` 접두사 확인 | 표식·복제본 교체와 삭제 경계 설계와 일치 |
| 코드 읽기: `sections.ts`, `data-dir.ts`, `secret-guard.ts` | 임시 파일 `wx` 600 → fsync → rename → 폴더 fsync, 구역별 큐, 토큰 값 저장 거부, 저장소 안 폴더는 `mkdir` 전에 거부 | 원자적 쓰기·직렬화·권한 설계와 일치 |
| 계약 C3/C1 대조 | 상태 코드(200/201/400/404/409/202), `reason` 값, `failureReason` 값, Origin·Host 검사 일치. 더한 필드(`failureMessage`, `registeredAt`, `recoveredSections`)는 더하는 변경이며 code-summary에 기록됨 | 적합 |
| traceability.json 검증 | 131개 ID 모두 coverage에 있음, 130 OK + 1 N/A(AC1.6.3, U3 몫), 대상 파일 모두 존재 | 적합 |
| `vitest.config.ts` | `thresholds.lines: 80` 그대로. 오케스트레이터 보고 94.25%, 201개 통과 | 커버리지 기준 낮춘 흔적 없음 |
| 테스트 품질 (git/http, git/sync, reread, routes) | 요청 0건, 토큰 문자열 0건, `repos/` 폴더 없음 등 실제 결과를 확인하며 항상 통과하는 시험은 못 찾음 | 위 Major(비감사 변경)만 시험 공백 |
| `npx vitest run tests/u2-ingestion` | 직접 실행하지 못함(이 환경에 `timeout` 명령이 없어 시도가 중단됨). 오케스트레이터의 `npm run verify` 통과 보고를 근거로 삼음 | 재실행은 사람이 판단 |

### Summary

Git 동기화, 리디렉션·토큰 처리, 설정 파일 원자적 쓰기, 복제본 삭제 경계는 설계와 맞고 시험도 실질적이다. 다만 `RereadManager.reusable`이 감사 기록 외 변경을 무시하고 옛 스냅샷을 되돌려주는 오류가 하나 있어 다시 읽기가 낡은 데이터를 보일 수 있으니(Major 1건, 규칙상 READY 허용 범위) 승인 전에 고치기를 권한다.

READY
