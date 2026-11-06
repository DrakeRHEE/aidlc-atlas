## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-design/logical-components.md > 2절 연결, reliability-design.md > 3절 | 설계는 "TraceIndex가 SnapshotStore를 구독해 새 스냅샷이 오면 지난 signal을 abort한다"고 적었다. 지금 `SnapshotStore`(`src/server/snapshot/index.ts`)에는 `get()`만 있고, main.ts가 넘기는 `RereadManager`(`src/server/reread/manager.ts`)에도 subscribe·on·listener가 없다. U8은 요청마다 `store.get().snapshotId`를 비교하는 방식이다. 구독 API가 없는데 설계가 있다고 가정하고 있다. 또 `createU9({ store, directory, logger, timeZone? })`에는 출처 루트·`fsFor`(`readOptions`)가 없어, TraceIndex가 `createSafeFs(root)`로 읽을 파일 시스템을 어디서 얻는지(snapshot.workspaces의 rootPath + 같은 fsFor) 정해지지 않았다. | 둘 중 하나를 고르고 적는다. (가) 요청 때마다 `store.get().snapshotId`를 지난 값과 비교해 달라졌으면 그때 abort·캐시 비움(U8 방식, 새 API 없음). (나) RereadManager에 구독 훅을 더하고 그 변경을 logical-components의 공유 자원 표에 올린다. 아울러 createU9 의존성에 출처 루트와 fsFor(또는 파일 시스템 공급자)를 명시하고 데모·실제 모드에서 같은 경로로 읽음을 적는다. | New |
| R-02 | Major | performance-design.md > 1절 추적 전용 제한 도구, 인텐트 단위 한도; reliability-design.md > 2절; logical-components.md > 1절 조각 표 | 인텐트 하나만 끊는다는 설계가 지금 `limitFs`와 맞지 않는다. `limitFs`는 출처 하나의 `stop()` 한 번으로 전부 멈추는 구조이고, 대기열의 일감(Waiter)을 신호별로 취소할 수 없다. 동시 8짜리 새 제한 도구가 필요한데, 어느 파일(limit.ts인지 trace.ts인지)에 두는지, 대기 중인 일감이 인텐트 signal로 취소되는지, 취소된 인텐트가 자리를 돌려주는지가 적혀 있지 않다. 조각 표에는 limit.ts 변경이 없고 `limitFs`는 record-reader index.ts에서 내보내지도 않는다. 또 limitFs는 출처 읽기에도 쓰이므로, 추적 제한 도구가 같은 출처의 SafeFs를 따로 감싸 동시 2 + 동시 8이 합쳐 10이 되는지도 모호하다. libuv 스레드 풀(기본 4)이 실제 병렬 한도라는 점도 "동시 8 확인"의 전제로 다뤄지지 않았다. | 새 제한 도구의 위치·인터페이스(signal을 받아 대기열 취소, finally로 자리 반환)를 logical-components에 올리고, 스냅샷 읽기 제한 도구와의 합산(2 + 8)과 스레드 풀 한계를 규모 시험에서 어떻게 확인하는지 적는다. 출처 `stop()`은 쓰지 않는다는 NFR6.32를 이 구조로 어떻게 지키는지 한 문단으로 보인다. | New |
| R-03 | Major | performance-design.md > 4절 목록 첫 요청 어림, 6절 시험 | 2초 어림이 계산상 맞지 않는다. 사슬 계산을 작은 인텐트 0.6초 + 큰 인텐트 20개 × 목표 50ms = 1초로 보면 계산만 1.6초이고, 읽기 0.6~1.2초를 더하면 2.2~2.8초다. 그런데 합을 "약 1.5~2초"로 적었다. 200ms 상한을 쓰면 4초 이상이다. 읽기 어림도 파일 하나를 0.2~0.4ms로 잡았는데, 설계의 경로는 파일마다 realpath(openInside), open, handle.stat, read, close로 제한 도구를 5~6번 지나고(스레드 풀 4) 1절은 stat + readFile이라 보안 설계와도 다르다. 판정 한도 2초(CI 4초)에 여유가 없어, 바꿈 조건(5초 한가할 때 미리 만들기)이 실제로 쓰일 가능성이 크다. 또 "목록 계산 중 `/status` ≤ 100ms"는 큰 인텐트 하나의 계산을 200ms까지 허용하면서 인텐트 사이에서만 양보하는 설계와 맞지 않는다(한 번 양보 사이 최대 200ms 막힘). 시험의 재는 범위(요청 주입부터 응답 본문 직렬화까지인지, 이름 붙이기와 약 400KB 직렬화를 포함하는지)도 적혀 있지 않다. | 어림을 파일당 시스템 호출 수 기준으로 다시 쓰고 합이 맞게 한다. 읽기 경로를 하나로 정한다(performance 1절과 security 1절을 일치). 큰 인텐트 계산을 쪼개 양보하거나 `/status` 판정 조건을 낮춘다. 시험이 재는 시작·끝 지점을 표에 명시한다. 어림이 2초 근처이므로 바꿈 조건을 "필요하면"이 아니라 근거 있는 기본안 후보로 함께 비교해 적는다. | New |
| R-04 | Major | reliability-design.md > 3절 스냅샷 교체; performance-design.md > 3절 캐시 | 재시도 의사코드에서 `traceIndex.chain()`이 스냅샷 교체로 AbortError를 던지면 잡는 곳이 없어, 409 재시도가 아니라 예외(500)로 끝난다. "읽는 중" 약속을 기다리던 다른 요청도 같은 AbortError를 받는다. 목록 요약 쪽 재시도·409는 아예 설명이 없다. 캐시 쪽에서는 목록 요약을 만들 때 2,000개 사슬을 20개짜리 LRU에 넣으면 사용자가 열어 둔 상세 사슬이 밀려난다(목록을 한 번 부르면 상세 캐시가 전부 교체됨). 또 지금 기록 폴더는 AI-DLC 작업 중에 계속 바뀌어 다시 읽기가 잦을 수 있는데, 스냅샷이 바뀔 때마다 2초짜리 목록 요약 작업을 버리고 처음부터 하므로 끝나지 않을 수 있다(진행 중 작업 폐기 + 조건 없는 전체 폐기). 약속을 캐시에 넣는 순서(캐시 삽입 뒤에 읽는 중 Map에서 제거)도 정해지지 않았다. | AbortError를 재시도 반복문 안에서 잡아 다음 시도로 넘기고, 목록 요약에도 같은 규칙을 적는다. 목록 요약 생성에서는 사슬을 상세 LRU에 넣지 않고 요약만 남기거나 별도 경로로 둔다. 스냅샷이 자주 바뀔 때 목록 작업이 끝나지 못하는 경우의 동작(예: 인텐트별 결과를 스냅샷 사이에 재사용하는 조건, 또는 최대 시도 뒤 409)을 정한다. 캐시 삽입·약속 제거 순서를 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-design/security-design.md > 1절 ReadHandle로 한도까지만 읽기 | 지금 `openReadOnly`의 `read(position, length)`는 `Buffer.alloc(length)`로 요청한 길이만큼 먼저 확보한다. "한도까지만 읽는다"를 `read(0, 한도 + 1)`로 구현하면 작은 파일마다 1MB(요약은 2MB) 버퍼를 만들어 파일 2만 개에서 수십 GB를 할당·0으로 채운다. 반드시 `handle.stat().size`로 `min(size, 한도 + 1)`만 읽어야 한다. `limitFs.open`의 래퍼는 이 호출에 맞고, `openInside`/`openOf`와의 합성도 가능하다. | 읽을 길이 계산식(`min(size, limit+1)`, 초과면 too-large)을 설계에 적고, stat과 실제 크기가 다른 경우를 시험 목록에 넣는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-design/performance-design.md > 6절, logical-components.md > 3절 | 시험 데이터를 임시 폴더에 실제 형식으로 쓰고 진짜 SnapshotStore·RecordReader를 통과시키는 방식은 타당하다(U8 real-scale 선례와 같음). 다만 파일 약 21,000개 생성 시간·beforeAll 한도, 임시 폴더를 출처 루트로 인식시키는 방법(실제 모드 출처 등록 또는 fsFor), 끝난 뒤 정리, 파일 캐시가 데워진 상태라는 한계가 시험 조건에 정리돼 있지 않다. 메모리 프로젝트 판정(heapUsed, `--expose-gc`)은 U5 선례와 맞고 vitest.config.ts의 `memory` 프로젝트(forks, execArgv)도 실제로 있지만, 기존 server 프로젝트의 exclude 목록에 u9 memory 폴더를 더하는 변경이 설계에 한 줄로만 있다. | 생성기의 출처 등록 방식·타임아웃·정리를 시험 설명에 한 줄씩 더하고, server 프로젝트 exclude 항목 추가를 logical-components 3절 변경 목록에 명시한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-design/logical-components.md > 1절 | 조각 표가 `limit.ts`(새 제한 도구가 들어가는 곳이면)와 `src/server/main.ts`(createU9 연결), `eslint.config.js`(u9 서버·chain 블록)를 변경 대상으로 올리지 않았다. ESLint 블록 설계 자체는 u8 선례(서버 단위 블록, calc 시계 금지 블록, lint-boundaries 시험)와 맞다. | 변경 대상 파일 목록을 보강한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 현재 코드 대조(record-reader limit.ts·safe-fs.ts·index.ts, snapshot/index.ts, reread/manager.ts, main.ts) | limitFs는 stop()이 출처 전체용·신호별 취소 없음, SnapshotStore는 get()만, 구독 API 없음, createSafeFs·ReadHandle·openInside 있음 | 위 Major 1·2의 근거 |
| item 4 `AbortSignal.any` | package.json engines `node >=22`, CI 매트릭스 22·24, 기존 코드 `src/server/source-registry/git/sync.ts`·`http.ts`가 이미 `AbortSignal.any` 사용 | 사용 가능, 문제 없음 |
| item 8 vitest·ESLint | `memory` 프로젝트(forks, `execArgv: ['--expose-gc']`)와 U5 memory 선례 존재, `PATH_TARGETS` 현재 11개(`vitest-config.test.ts`가 11을 단언) → 세 줄 더해 14 맞음 | 설계와 일치 |
| item 10 선례 인용 | `u8-reports-analytics/index.ts`의 5회 재시도·409, `routes.ts`의 `attachValidation`, `u5-cost`의 `slowMs`, `react/no-danger`, `tests/u8-reports-analytics/server/lint-boundaries.test.ts`, u8 `real-scale.test.ts` 모두 실제로 있음. 다만 report-slow는 info 수준이고 trace-slow는 warn(인용 불일치는 아님, 수준 선택) | 인용 정확 |
| 검증 도구(validate-*) | 이 단계 정의에 지정된 도구 없음, 실행하지 않음 | 해당 없음 |

### Summary

이전 U12 지적(재는 범위, 데이터 경로, 캐시 정합성, 잘못된 선례)과 비교하면 선례 인용은 정확하고 시험 데이터 방식도 타당하다. 그러나 존재하지 않는 스냅샷 구독 API를 전제하고, 인텐트 단위 취소가 지금 `limitFs`와 맞지 않으며, 2초 어림의 합계가 틀리고, 스냅샷 교체 때 AbortError 처리와 LRU 밀어냄이 비어 있어 구현자가 추측해야 한다(Major 4건).
