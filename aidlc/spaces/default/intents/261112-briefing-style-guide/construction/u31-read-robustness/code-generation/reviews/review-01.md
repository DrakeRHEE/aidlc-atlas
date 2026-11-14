## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-15
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/server/reread/manager.ts:433-443 (`clearCache`), src/server/u2-ingestion/routes.ts (`POST /read-cache/clear`) | 샘플(데모) 모드에서 `POST /read-cache/clear`를 부르면 모드 검사 없이 `readCache.clear()`가 돈다. `clear()`는 `ready()` → `prepare()`를 거치므로 `read-cache/` 폴더(0700)를 새로 만든다. BR315.1·AC7.5.4("샘플 모드는 캐시를 읽지도 쓰지도 않는다", "샘플 모드에서 read-cache 폴더 없음")과 어긋난다. 같은 단위의 `large-files` 경로는 실제 모드가 아니면 409를 돌려주므로 두 경로의 규칙도 다르다. 화면에서는 실제 모드에서만 단추가 보여 사람이 부딪히지는 않지만 API로는 닿는다. | `clearCache`(또는 라우트)에서 `dataMode !== 'real'`이면 폴더를 만들지 않고 409 CONFLICT로 돌려준다. "샘플 모드에서 clear를 불러도 `read-cache/`가 생기지 않는다" 시험을 `routes.test.ts`에 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u31-read-robustness/code-generation/code-summary.md 2절 편차 4, src/server/reread/manager.ts:1006-1021 (`cachePayload`), src/server/reread/cache-codec.ts 머리말 | 캐시에는 감사 커서만 담고 텍스트 커서(상태·인텐트 목록·규칙·문서·memory·documentkb·하니스 JSON)는 뺐다. BR315.2("그 출처의 커서·Git 캐시·마지막 정상 결과")와 AC7.5.1("첫 읽기는 바뀐 파일만 다시 읽는다")을 글자대로 보면 부분 충족이다. 가장 큰 파일인 감사 파일은 건너뛰므로 목적(재시작 비용)은 대부분 달성되지만, 텍스트 파일은 매 시작마다 통째로 다시 읽고 해석한다. 이 편차는 구현자가 정했고 규칙 문서(rules.md BR315.2)나 요청자 승인에는 반영되어 있지 않다. 한 파일이 최대 64 MiB(허락 시 256 MiB)까지 갈 수 있는 memory·documentkb JSON은 "작은 파일"이라는 전제와도 맞지 않을 수 있다. | 요청자가 편차를 받아들일지 정한다. 받아들이면 BR315.2·AC7.5.1 문구에 "감사 커서만"을 반영하거나 deferred-backlog에 남긴다. 받아들이지 않으면 text 커서의 해석 값(파일 종류별 모양)을 검사기에 더한다. | New |
| R-03 | Minor | src/server/reread/manager.ts:469-487 (`loop`), 501-509 (`removePendingClones`) | `execute`는 안쪽 try/catch가 있지만 `loop`에는 catch가 없다. `removePendingClones`의 `applyResults`(스냅샷 만들기)나 `scheduleAuto`가 던지면 `this.running`에 담긴 약속이 거부되고, `request()`는 그 약속을 아무도 받지 않는 채로 둔다(`idle()`만 던짐). 프로세스 전역 `unhandledRejection` 핸들러가 이름·코드만 로그에 남기므로 원문이 새지는 않지만, 읽기 줄기가 조용히 끝나고 `failed`·`lastFailureAt`도 갱신되지 않는다. 검토 요청의 "최상위 catch" 항목에 해당한다. | `loop`의 while 본문(또는 `removePendingClones` 호출)을 try/catch로 감싸 `logError` + `failed = true`로 처리하고, `request()`에서 `this.running = this.loop(...)`에 `.catch`를 붙인다. 던지는 `removePendingClones` 시험을 하나 더한다. | New |
| R-04 | Minor | src/server/reread/manager.ts:388-426 (`loadCache`), src/server/app-settings/read-cache.ts (`load`, `unlinkRegular`, `sweep`) | 캐시 한 파일의 `lstat`/`readFile`/`unlink`가 권한 오류 등으로 던지면 바깥 catch 하나가 `loadCache` 전체를 끝낸다. 그러면 정상인 다른 출처의 캐시도 모두 쓰이지 않고(첫 읽기 전 화면이 비어 있음), 로그는 `read cache load failed` 한 줄뿐이다. 데이터는 안전하지만 캐시 하나의 문제가 전체 캐시 기능을 끈다. | `loadOne` 호출을 출처별 try/catch로 감싸 실패한 출처만 `read-cache-discarded`(이유 `invalid` 또는 새 이름)로 건너뛴다. `sweep`도 파일 하나의 `unlink` 실패가 나머지 정리를 막지 않게 한다. | New |
| R-05 | Minor | src/server/reread/manager.ts:433-443 (`clearCache`) | `this.running` 검사 뒤에 `await Promise.all(writeQueues)`와 `await readCache.clear()`가 이어지는 동안 자동·sources-change 읽기가 시작될 수 있다. 그 뒤 `applyResults([{kind:'reset'}])`가 진행 중인 읽기의 `readerStates`·표를 중간에 비운다. 결과는 읽기가 끝날 때 다시 채워져 데이터가 틀리지는 않고, 그 읽기가 쓰는 캐시도 새 세대의 신선한 결과라서 해롭지 않다. 다만 "지운 뒤 처음부터 읽는다"는 순서가 보장되지 않고, 첫 읽기가 시작 시점의 오래된 커서로 읽을 수 있다. | `clear` 도중임을 나타내는 표식(예: `clearing` 플래그)을 세워 그 사이의 `request`를 `queued`로 돌리거나, reset 직전에 `this.running`을 다시 확인해 `busy`로 돌려준다. | New |
| R-06 | Minor | src/server/u11-briefing/anomalies/scope.ts:117-130 (`readStateOf`), src/server/snapshot/load.ts (`snapshotFromTable`) | `snapshotFromTable`은 데이터가 없는 "읽는 중" 출처를 `sources`에서 뺀다. 실제 모드 첫 실행(캐시 없음)에서는 서버가 먼저 열리므로, 첫 읽기가 끝나기 전 `GET /anomalies`의 `readStateOf`가 `sources.length === 0` → `unreadable`로 판정해 화면이 "일부(전부) 읽지 못함" 문구를 보일 수 있다. 읽는 중과 읽지 못함이 구분되지 않는다. 코드 읽기로 확인한 것이고 실행으로 재현하지는 않았다. | 읽는 중 출처가 있는 동안에는 `unreadable` 대신 별도 상태를 쓰거나, `snapshot.partial`에서 읽는 중 출처 수를 함께 넘겨 "읽는 중" 안내로 대체한다. 또는 의도라면 설계 문서(BR322.3과 BR315.3 상호작용)에 기록하고 시험으로 고정한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u31-read-robustness` | PASS: 23 파일, 129개 | 코드 요약의 수치와 같다. |
| `npx vitest run --project web tests/u31-read-robustness` | PASS: 4 파일, 14개 | 같다. |
| `npx vitest run --project perf tests/u31-read-robustness/server/perf` | PASS: 1 파일, 2개 | 캐시 시작·64 MiB parse/stringify 시간 한도 안. |
| `npx playwright test tests/e2e/u31-read-robustness` | PASS: 6개(라이트·다크 × 3), 10.1s | axe 0건과 키보드 조작 포함. |
| `npm run lint` (eslint + prettier) | PASS | B1~B3 합침과 경계 메시지 50개가 린트에서 통과한다. 기존 `patterns: [movedOrgDirectory]` 한 줄만 삭제됐고 같은 내용이 합친 블록에 있다. |
| `npx vitest run --coverage tests/u31-read-robustness` | 새 순수 파일 줄 커버리지: audit-chunks 100%, freshness 100%, cache-codec 99.13%, 나머지(progress, error-fields)는 코드 요약 수치와 같은 방향. 전체 80% 임계값 실패는 단위 한정 실행에서 예상된 결과 | 경로 목표 95% 이상. 출력에서 `progress.ts 6.25%` 한 줄은 다른 단위의 `u3-hierarchy-people/directory/progress.ts`이고 이 단위의 파일이 아니다. |
| `source-manifest.json` 대 `git diff`/`git ls-files --others` | 일치. 매니페스트 밖 변경은 `.DS_Store`뿐(소스 아님), 이 단위와 무관한 경로는 없다 | 매니페스트의 파일 모두 이 단위의 계약·읽기·캐시·화면·시험·설정이다. |
| 기존 시험 기대값(`tests/u2-ingestion/server/reread.test.ts`) | `expect(` 개수 36 → 36(HEAD와 현재 비교). 바뀐 것은 "모두 실패, 같은 모드" 단언 하나(snapshotId 같음 → 같은 데이터) | BR311.7(같은 표에서 다시 만들어 id가 새로 생김)에 맞는 변경이고 단언 수와 이유가 코드 요약 4절에 있다. 시험 삭제·약화는 없다. 나머지 세 파일(u13, u10, u32 lint)은 개수 값만 갱신. |

### Summary

관리자 다시 쓰기(`applyResults` 단일 교체 지점, `isStalled` 우선 제때 시점, 세대+출처 표식 이어 읽기)와 record-reader(진척 기반 한도, 부분 커서, 조각 읽기, 꼬리 검증, 64 MiB·256 MiB 상한), 캐시 검사기, 상태 표·메타, 오류 로그 제한이 설계와 일치하고 위 네 가지 시험이 모두 통과해 구현 가능하다고 본다. Critical·Major는 없고, 요청자가 알아야 할 판단은 캐시를 감사 커서로만 한정한 편차 4(BR315.2·AC7.5.1 문구와의 차이)와 샘플 모드에서 `read-cache/` 폴더가 생길 수 있는 점이다. 새 실행 의존 없음, 로그 새 줄은 `{ name, code, kind }`·id·숫자만 쓰는 것을 확인했다.
