# 코드 요약 — u31-read-robustness

> 계획: `code-generation-plan.md`(Step 1~17). 방법은 test-after다. 층마다(계약 → record-reader → 스냅샷 → 캐시 → 관리자 → 특이점 → API → 화면 → 설정·묶음) 먼저 구현하고, 같은 단위 안에서 그 층의 시험을 쓰고 돌렸다. 새 실행 의존은 없다(`package.json`·`package-lock.json` 그대로). 시험은 바깥 모델·네트워크를 부르지 않고, 64 MiB 같은 큰 파일은 만들지 않는다(가짜 stat·가짜 핸들, 메모리 속 글자).

## 1. 한 일

- **계약(LC14, C57 변경)**: `common.ts`에 `StaleCause`·`StaleSource`·`Meta.staleSources?`·`ReadPhase`·`ReadProgress`·`ReadStatus.progress?`, `sources.ts`에 `SourceStatus` `'reading'`·`LargeFile`·`Source.largeFiles?`를 더했다. 기존 `*_REQUIRED_FIELDS`는 그대로다.
- **record-reader(LC4~LC6)**
  - 새 `limits.ts`(64 MiB·256 MiB·조각 4 MiB·하위 읽기 1 MiB·줄 4 MiB·끝 16 KiB, `fileLimit`).
  - 새 순수 `progress.ts`: `ProgressClock`(주입한 시계·타이머, 시작 = 첫 진척, `tick`마다 정지 타이머를 다시 검, 정지 뒤 `tick` 무시, `isStalled(at)`, `markStalled`)과 `ProgressCounter`(찾은·끝낸 파일과 바이트, 끝낸 값은 찾은 값으로 자름).
  - 새 순수 `audit-chunks.ts` `splitChunk`: 조각 경계의 줄은 그 줄 하나만 이어 붙이고(가장 큰 버퍼 = 줄 상한 4 MiB), 4 MiB 넘는 줄은 broken-line 하나로 세고 다음 LF까지 건너뛴다. BOM·CRLF는 이전과 같다.
  - `audit.ts`: 항목 판정은 그대로 두고 한 줄씩 받는 `AuditEntryParser`로 바꿨다. `parseAuditChunk`는 그 위의 얇은 감싸개다(기존 시험 그대로 녹색).
  - `cursor.ts`: `prefixDigest`를 없애고 `ino`·`tailDigest`·`tailLength`를 더했다. 열지 않는 재사용은 크기·mtime·inode가 같고 캐시 커서가 아닐 때만이다. 새 바이트는 4 MiB 조각을 1 MiB 읽기 넷으로 채워 읽고, 조각마다 그 파일의 임시 커서를 `next`에 둔다. 64 MiB(허락이 있으면 그때 크기 × 2) 넘는 감사 파일은 `too-large` + LargeFile로 빼고 커서·데이터를 남기지 않는다. 통째로 읽는 파일은 `readInsideCapped`(stat → 상한 + 1 바이트 읽기, 허락이 있어도 256 MiB)로 읽는다(`state.ts`·`intents.ts`·`extras.ts`의 memory·documentkb·하니스 JSON).
  - `safe-fs.ts`: `FileInfo.ino`(10진 글자. 2^53 넘는 inode는 bigint stat을 한 번 더 물음).
  - `limit.ts`: 작업이 끝날 때마다 `onSettle`(진척), 정지 뒤에는 진척 없음. `SOURCE_STALL_MS`(= 기존 `SOURCE_TIMEOUT_MS` 이름도 남김), `withTimeout` 삭제.
  - `index.ts`: 출처마다 손잡이를 주는 `startSourceReads()`(약속·진행·`isStalled`·`stall`·`abort`·`peek`). 실패한 출처는 이전 커서 ∪ 이번에 끝낸 커서를 돌려준다. `readSources()`는 손잡이를 모두 기다리는 감싸개다. 읽기 오류 로그는 `errorFields`만 남긴다.
- **스냅샷(LC1~LC3)**: 새 순수 `snapshot/freshness.ts`(상태 표 → status·failedSources·partial·staleSources·SourceFreshness). `snapshot/load.ts` `snapshotFromTable`(BR311.5: 이번에 읽은 출처가 오래된 출처보다 primary). 스냅샷에 `partial`·`freshness`·`staleSources`. 공용 `metaOf(snapshot)`을 만들고 u1~u11 라우트 11곳의 `metaOf`가 이것을 부른다.
- **캐시(LC8~LC10)**: 새 순수 `reread/cache-codec.ts`(직렬화, reviver 없는 `JSON.parse` + 알려진 필드만 복사하는 검사, 금지 키, 범위, 이유 셋, 64 MiB 판정). 새 `app-settings/read-cache.ts`(0700 폴더·0600 파일, 원자 쓰기, 이름 바꾸기 직전 `isCurrent()`, load·remove·clear·sweep, 링크면 끔, 넓은 모드 좁힘). `sections.ts`에 `large-files` 부분과 AppSettings의 `listLargeFiles`·`allowLargeFile`·`removeLargeFilesOf`.
- **관리자(LC7)**: `reread/manager.ts`를 SourceResult 표 기반으로 다시 썼다. 표 변경과 `this.current =`는 동기 `applyResults()`와 생성자에만 있다(구조 시험). 제때 시점(시작 + 10초 또는 모두 끝남)은 한 번의 동기 단계로, 먼저 `isStalled(지금)`인 출처를 timeout으로 끝내고 나머지를 이어 읽기로 넘긴다. 이어 읽기는 세대·출처 표식이 맞을 때만 반영한다. 캐시 쓰기는 출처마다 줄 하나, 교체 뒤, 바뀐 것이 있을 때만이다. `loadCache()`(sweep → load → 캐시 스냅샷), `clearCache()`(세대 올림 → 이어 읽기 중단 → 쓰기 줄 기다림 → clear → 빈 스냅샷 → 처음부터), 출처 삭제(표식 새로 발급 → 쓰기 줄 기다림 → 파일·허락 삭제). 새 `reread/log-events.ts`(줄 이름·필드 표).
- **오류 로그(LC13)**: 새 순수 `src/server/error-fields.ts` `errorFields(x)` → `{ name, code, kind }`. `main.ts`의 `unhandledRejection`·`uncaughtException`·"server failed to start"·"start-up failed", 관리자 `logError`, 읽기 오류, 캐시 쓰기 실패가 이것만 쓴다.
- **특이점(LC12)**: `detect.ts`에 `IntentFacts.staleAsOf?`·`SpaceFacts.staleAsOf?`. 인텐트 기준 시각 = min(asOf, staleAsOf), 그 대상의 특이점은 `stale: true`·`staleAsOf`. `service.ts`는 스냅샷 freshness에서 프로젝트별 lastGoodAt을 찾아 넘긴다. id·정렬·상한 그대로.
- **경로(LC11)**: `GET /status`의 progress(있을 때만), `GET /sources`의 status reading·largeFiles(있을 때만), `POST /sources/:sourceId/large-files`(1 KiB, JSON만 415, 목록과 글자 단위 일치만 202, 아니면 400, 모르는 출처 404, 실제 모드가 아니면 409), `POST /read-cache/clear`(202, 제때 구간이면 409). Host·Origin 검사는 앱 훅 그대로다.
- **화면(LC15~LC17)**
  - app-shell 실패 알림 줄 끝에 " · 마지막 정상 데이터 {시각} 기준"(staleSources cause failed). 실패 알림은 이제 failedSources가 있을 때만 나온다(partial은 읽는 중에도 true라서).
  - "기록을 읽는 중입니다" 알림은 web-u2 알림(`notices.tsx`)에 틀과 한 줄만 두고, 출처별 줄(이름 있는 미터, "파일 n/m", "지금 보이는 데이터: {시각} 기준")은 지연 청크 `read-settings`의 `ReadingRows`다. 진행이 있으면 상태를 1초마다 읽는다.
  - 설정 화면: 상태 "읽는 중", 실제 모드에서 출처 표 아래 지연 자리 `ReadSettingsPlace`(큰 파일 목록·[이 파일 읽기]·[읽기 캐시 지우기]·결과 알림).
  - 특이점 줄: `stale`이면 `TintedBadge`(neutral) "오래됨" + "{시각} 기준"(지연 청크 `anomalies`).
- **설정·묶음(LC18)**: `vitest.config.ts` include·exclude 네 줄과 PATH_TARGETS 57 → 62(새 순수 파일 다섯, 소유 `u31-read-robustness`), perf 7 → 8파일. `vite.config.ts` `read-settings` 이름 묶음. `scripts/check-bundle.mjs`(+`.d.mts`) `READ_SETTINGS_CHUNK`·`READ_SETTINGS_LIMIT_BYTES = 4_096`. `eslint.config.js` B1(record-reader·safe-fs 블록 patterns에 합침), B2(순수 파일 다섯 새 블록 하나, 앞 블록 값 되풀이 + 시계 선택자), B3(web 공용 patterns에). 메시지 47 → 50.
- **README**: "다시 읽기"에 오래됨·진척 없음 10초·64 MiB 큰 파일 줄과 "읽기 캐시와 지우는 법" 절, 앱 데이터 폴더 목록에 `large-files.json`·`read-cache/`.

## 2. 결정과 편차

1. **실제 모드 시작 순서.** BR315.3·NFR1.315("서버가 열린 뒤 캐시를 읽고, 첫 읽기보다 먼저 캐시 데이터를 보인다")를 지키려고 실제 모드에서는 `listen` → `loadCache()` → 첫 읽기 → 제때 시점까지 기다림 → 읽기 요약 로그 순서로 바꿨다. 샘플 모드는 지금 순서(첫 스냅샷이 다 된 뒤 열림, BR4.5)를 그대로 둔다. `startServer`가 돌려주는 `snapshot`은 두 모드 모두 첫 읽기의 제때 시점 스냅샷이다(기존 시작 시험 그대로 녹색).
2. **읽는 중 알림의 자리와 진입 몫(NFR8.312 적용).** 처음에는 설계대로 app-shell `ShellLayout`에 Cloudscape `ProgressBar` 줄을 넣고 진입 측정 2를 했더니 Node 22 +2,183B로 +800B를 넘었다. 구간 규칙대로 출처별 줄을 지연 청크 `read-settings`로 옮겼다. app-shell은 unit 파일을 가져오지 않으므로(지금 구조), 알림 틀은 web-u2의 단위 알림(`useU2Notices`)에 두었다. 그 뒤 진입 +499B였다.
3. **진행 막대 = VisualKit `GaugeCell`.** `ProgressBar`를 지연 청크로 옮기자 `read-settings` 경로가 4,899B로 한도 4,096B를 넘었다(ProgressBar JS 1,785B + CSS 1,360B). U38이 같은 이유로 앱 전체의 ProgressBar를 `GaugeCell`(이름 있는 meter, 한 줄 글자)로 바꾼 선례를 따라 `GaugeCell`로 그린다. 새 색·간격 값은 없고, 이름 없는 meter도 없다. 한도는 바꾸지 않았다.
4. **캐시에는 감사 커서만 넣는다.** 텍스트 커서(상태·인텐트 목록·규칙·문서·하니스 파일)의 해석 값은 파일 종류마다 모양이 달라 검사기가 너무 커진다. 이 파일들은 작아서 다시 켤 때 다시 읽는다. 감사 커서(항목 포함)·Git 캐시·마지막 정상 결과(작업 공간·플러그인 폴더 결과 전체 모양 검사)는 넣는다.
5. **멈춘 조각의 임시 커서 크기.** 임시 커서는 크기를 "읽은 바이트"로 적는다. 그래야 다음 읽기가 크기·시각이 같다고 열지 않고 재사용하지 않고, 끝 16 KiB를 맞춘 뒤 이어 읽는다(시험으로 찾은 문제를 고침).
6. **BR311.7 같은 모드의 모두 실패.** 이제 이전 스냅샷 객체를 그대로 두지 않고 같은 표로 다시 만들어 snapshotId가 바뀐다. 기존 시험 한 곳의 기대값을 바꿨다(아래 4절).
7. **큰 파일 목록의 자리.** 출처 표의 줄마다 펼치는 대신, 출처 표 바로 아래 한 묶음(출처 위치 → 파일 줄)으로 그린다. Cloudscape 표 줄 안에 목록·단추를 넣으면 표 키보드 이동과 겹친다.
8. **큰 파일 목록은 관리자가 쥔다.** 라우트의 "목록과 정확 비교"는 최근 읽기의 LargeFile 목록(관리자)과 비교한다. 스냅샷 데이터에는 넣지 않았다.
9. **large-files 409.** 계약은 202·400이고 계획은 202·400·404·409다. 409는 "실제 모드가 아님"(CONFLICT)으로 정했다. 본문의 모르는 필드는 Fastify 기본값대로 지워지고(400 아님) `relPath`만 본다.
10. **`errorFields`의 이름 거르기.** `name`은 식별자 모양(영문·숫자·`_`·`$`, 64자 안)일 때만 남기고 아니면 null이다. BR318.1보다 엄격한 쪽이다(이름에 글자를 넣은 오류 방지).
11. **sweep 로그.** 남은 임시·고아 파일은 파일 이름이 해시라 출처를 모르므로 `read-cache-discarded`의 `sourceId`를 null로, `reason` temp·orphan으로 한 줄씩 남긴다.
12. **작업 방식 메모(브리프의 파일·명령 규칙).** (a) 형식을 맞추려고 이 단위가 만들거나 고친 파일에 `npx prettier --write`를 한 번 돌렸다(공백·줄바꿈만, 다른 파일은 바뀌지 않음). (b) 디버깅 중 내용 없는 heredoc을 `/dev/null`로 보낸 명령이 한 번 있었다. 만든 파일은 없다. (c) `npm run verify` 출력은 파일로 보내지 않고 도구 결과로 읽었다.

## 3. 측정

### 진입 묶음 (판정 Node 22, 한도 709,610B)

| 지점 | Node 26 | Node 22 | Node 22 증가 |
|---|---|---|---|
| 1. 고치기 전 | 704,251B | 704,918B | — |
| 2a. 알림 줄·문구·설정 글자를 진입에(ProgressBar 포함) | 706,382B | 707,101B | +2,183B → 구간 규칙 적용 |
| 2b. 출처별 줄을 `read-settings`로 옮긴 뒤(ProgressBar) | 704,732B | 705,417B | +499B |
| 2c. 줄을 GaugeCell로(편차 3) | 704,671B | 705,335B | +417B |
| 3. 다 넣은 뒤(특이점 배지 포함) | 704,676B | 705,342B | **+424B** (목표 +800B 안) |

### 지연 청크

| 청크 | 전 Node 26 / 22 | 후 Node 26 / 22 | 한도 |
|---|---|---|---|
| read-settings | — | 1,761 / 1,780 | 4,096 |
| anomalies | 3,274 / 3,292 | 3,430 / 3,453 | 16,384 |

- 2b의 `read-settings` 경로는 4,899B(ProgressBar)라 한도를 넘어 2c로 갔다. 2c의 `read-settings`는 1,768B / 1,781B였다. 정적 도달은 없다("not reached statically" 검사 통과, 명세 시험 `check-bundle-read.test.ts`).

### perf (실제 시계, 예열 1회 + 5회 중앙값, 로컬 Node 26)

| 시험 | 중앙값 | 한도(로컬 / CI) |
|---|---|---|
| 캐시로 시작(10출처·20,000항목 세계) → 첫 스냅샷(cached) | 41ms | 2초 / 4초 |
| 64 MiB 캐시 parse + 검사 | 179ms | 1초 / 2초 |
| 64 MiB 캐시 stringify | 126ms | 1초 / 2초 |

- 캐시 상한은 **64 MiB 그대로**다(32 MiB로 낮출 일이 없었다).

### 경로 커버리지 (단위 한정 실행)

- `npx vitest run --coverage tests/u31-read-robustness`: `snapshot/freshness.ts` 100%, `record-reader/progress.ts` 100%, `record-reader/audit-chunks.ts` 100%, `reread/cache-codec.ts` 99.13%, `error-fields.ts` 100%(줄). 단위 한정 실행이라 전체 80% 임계값은 실패로 나온다(시험 실패 아님, 단위 안내대로).
- 공유 경로: `npx vitest run --coverage tests/u32-anomalies`에서 `u11-briefing/anomalies/detect.ts` 100%, `record-reader/deferred-backlog.ts` 100%. 소유 목록은 바꾸지 않았다.

## 4. 기존 시험의 기대값 (단언 수 전 → 후)

| 파일 | 전 | 후 | 바꾼 것과 이유 |
|---|---|---|---|
| `tests/u2-ingestion/server/reread.test.ts` | 36 | 36 | "모두 실패, 같은 모드" 단언 하나: snapshotId가 같다 → 같은 데이터(dataMode·intents·failedSources)다. BR311.7로 같은 표에서 다시 만들어 id가 새로 생긴다 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 17 | 17 | 가짜 manifest에 `read-settings` 청크와 동적 입구를 더함(CHART_CHUNKS에 하나가 늘어서) |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 84 | 84 | PATH_TARGETS 개수 57 → 62 |
| `tests/u32-anomalies/server/lint-boundaries.test.ts` | 14 | 14 | 경계 메시지 47 → 50 |

- 계획 표의 나머지 파일(`cursor`·`audit`·`routes`·`perf`, u1 `limit`·`snapshot`·`main`, u15 `snapshot`·`plugins`, u30 `stable`, u13 `snapshot-retry`, u32 `deferred-backlog-read`, u1 `app-shell` web, u2 `settings` web, u2 `startup`)은 기대값을 바꿀 필요가 없었다(모두 그대로 녹색, 단언 수 그대로: 17·27·32·21·11·18·19·30·79·24·14·17·24·17·13).
- 소유 단위 u32의 새 분기는 새 파일 `tests/u32-anomalies/server/detect-stale.test.ts`(5개)로 더했다(u32 단언은 늘기만 함).

## 5. 시험

- 새 단위·통합 시험: 150개(`tests/u31-read-robustness` server 23파일 129개, web 4파일 14개, perf 1파일 2개, u32 `detect-stale.test.ts` 5개). 전체 439파일 2,681개(전 410파일 2,531개).
- 새 e2e: `tests/e2e/u31-read-robustness/read-robustness.spec.ts` 6개(라이트·다크 × 읽는 중 알림·실패 줄·설정 큰 파일과 두 단추, axe 0건, 키보드 Enter·Space, `watchProblems` 0건, Chromium channel).
- 전체 `npm run verify`: exit 0. 린트(경계 메시지 50)·형식·타입·샘플 감사 검사 통과, 단위·통합 2,681개 통과(줄 커버리지 97.16%, 전 97.17%), e2e 193개 통과(전 187), check:bundle 통과. 그 뒤 `npx -y node@22 scripts/check-bundle.mjs`도 통과.

## 6. CI 시간 어림과 위험

- 기준: U46 푸시(실행 43595385753, Node 22) Vitest Duration 749.9초, e2e 187개 12.7분.
- 이 단위의 증가 어림: 새 시험 파일 30개(server 24·web 4·perf 1·u32 1)는 대부분 가짜 손잡이·메모리 글자라 로컬 server 프로젝트에서 합쳐 몇 초다. 가장 무거운 것은 perf 파일(로컬 3.3초, 64 MiB 글자를 메모리에 두 번 만듦), `size-caps`(64·140 MiB 가짜 파일을 1 MiB씩 읽음, 로컬 약 1초), `meta-all-routes`(실제 서버 하나), `boundaries`(ESLint API). CI 2배로 쳐도 Vitest Duration 증가는 약 +20~30초로 어림한다. e2e는 6개(로컬 12.6초)로 CI 약 +20~25초다. 합쳐 1분 안(NFR9.312)으로 본다. 푸시 뒤 실측을 deferred-backlog CI 시간 행에 더한다.
- **1 MiB 하위 읽기의 느린 저장소 위험**: 진척은 1 MiB 읽기 하나가 끝날 때마다이므로, 저장소가 1 MiB를 10초 안에 못 읽으면(약 100 KB/s 미만) 진척 시계가 정지로 판정해 그 출처가 timeout으로 끝난다. 마지막 정상 데이터와 그때까지의 커서는 남고, 다음 읽기가 이어 읽는다.
- 진입 여유: Node 22 기준 4,268B(709,610 − 705,342).

## 7. 검토 Minor 반영

코드 검토(advisory, READY)의 Minor 다섯 가지를 고쳤다. 캐시 범위(편차 4)는 요청자가 정할 일이라 바꾸지 않았다. 기존 시험의 기대값과 단언 수는 그대로이고, 새 단언만 더했다.

| # | 바꾼 것 | 파일 | 새 시험 |
|---|---|---|---|
| 1 | `POST /read-cache/clear`가 샘플 모드(`dataMode !== 'real'`)면 409 `CONFLICT`를 돌려준다. large-files와 같은 규칙이고, 관리자를 부르지 않으므로 `read-cache/` 폴더가 생기지 않는다 | `src/server/u2-ingestion/routes.ts` | `routes.test.ts` "sample mode clear -> 409, no read-cache folder" |
| 2 | 읽기 `loop`에 맨 바깥 catch를 넣었다. `logError`(`errorFields`, 이름·코드·종류만), `failed = true`, `lastFailureAt`. `request`에서 `this.running`에 넣는 약속에 `.catch`를 붙여 처리되지 않은 거부가 생기지 않는다 | `src/server/reread/manager.ts` | `manager-continuation.test.ts` "removePendingClones가 던짐 → 상태 failed, 처리되지 않은 거부 0, 로그에 글자·경로 없음, 다음 요청은 started" |
| 3 | `loadCache`가 출처마다 try/catch로 감싼다. lstat·readFile·unlink 오류가 난 캐시 파일 하나는 그 출처만 건너뛴다. 로그는 `read-cache-discarded` 한 줄이고 `reason`은 새 고정 이름 `unreadable`이다(`DiscardReason`에 추가). 나머지 출처는 그대로 올라온다. `sweep`·`clear`는 지우지 못한 파일 하나를 경고 한 줄(`sourceId` null, `unreadable`)과 함께 건너뛰고 나머지를 지운다 | `manager.ts`, `src/server/reread/log-events.ts`, `src/server/app-settings/read-cache.ts` | `manager-cache.test.ts` "A만 unreadable, B는 cached로 올라옴, 로그에 글자·경로 없음"; `read-cache.test.ts` "sweep·clear에서 못 지우는 파일만 건너뜀" |
| 4 | `clearing` 표시가 지우기 전체(세대 올림 → 이어 읽기 중단 → 쓰기 대기 → 파일 삭제 → 초기화)를 덮는다. 그동안 `request`는 읽는 중과 같은 뜻으로 답한다: 단추는 busy, 자동은 skipped, sources-change·mode-change는 queued(지우기 뒤의 읽기가 끝나면 이어서 돈다). 두 번째 지우기는 busy다. 초기화 바로 앞에서 `this.running`을 다시 보고, 읽기가 있으면 끝날 때까지 기다린다(`idle()`. 표시 때문에 새 읽기는 시작되지 않으므로 방어용이다) | `manager.ts` | `manager-continuation.test.ts` "지우는 중 busy/skipped/queued, 지우기 전에는 읽기 0, 뒤에 지우기 읽기 1 + 대기 읽기 1" |
| 5 | 첫 실제 모드 읽기에서 데이터 없이 읽는 중인 출처만 있어 범위에 출처가 없으면, 특이점 `readState`가 `unreadable`이 아니라 `partial`이다. 계약은 그대로다. 서버 내부 `Snapshot`에 선택 필드 `readingWithoutData`(데이터 없이 읽는 중인 출처 id)를 더했고, `readStateOf`에 넷째 인자 `stillReading`(기본 false)을 더했다. 실패한 출처는 진짜 답이므로 다른 출처가 읽는 중이어도 `unreadable`이다 | `src/server/snapshot/index.ts`, `src/server/u11-briefing/anomalies/scope.ts`, `src/server/u11-briefing/anomalies/service.ts` | u32 소유 폴더: `scope.test.ts`(판정표에 한 줄), `service.test.ts`(첫 읽기 스냅샷 → partial, 읽는 출처가 없으면 unreadable); u31 `snapshot-table.test.ts`(`readingWithoutData` 채우기) |

- 플러그인 폴더 출처도 데이터 없이 읽는 중이면 `readingWithoutData`에 들어간다. 출처 종류는 표에 없기 때문이다. 그래서 작업 공간 출처가 하나도 없고 플러그인 폴더만 읽는 중이면, 조직 범위가 그 읽기가 끝날 때까지 잠깐 `partial`로 보인다. 끝나면 원래 판정으로 돌아간다.
- **시험**: 새 시험 8개(u31 server 6: routes 1·manager-continuation 2·manager-cache 1·read-cache 1·snapshot-table 1, u32 server 2: scope 1·service 1). 기존 파일의 단언은 하나도 바꾸거나 빼지 않았다(u32 두 파일은 단언이 늘기만 함).
- **단위 한정 실행**: `--project server tests/u31-read-robustness tests/u32-anomalies` 37파일 234개 통과, web 4파일 14개, perf 1파일 2개, e2e 6개 통과. `--coverage tests/u31-read-robustness`: `freshness.ts` 100%, `cache-codec.ts` 99.13%, `read-cache.ts` 95.09%(줄). `--coverage tests/u32-anomalies`: `scope.ts` 100%, `detect.ts` 100%, `service.ts` 98.49%(줄). 두 실행 모두 전체 80% 임계값 실패만 나왔는데, 단위 한정 실행이라 생기는 것이다. 경로 목표 실패는 없다.
- **전체 `npm run verify`**: exit 0. 린트·형식·타입 통과, 단위·통합 **439파일 2,689개** 통과(전 2,681, 줄 커버리지 **97.17%**, 전 97.16%), e2e **193개** 통과, check:bundle 통과.
- **묶음**: 바꾼 것이 서버 코드뿐이라 그대로다. 진입 Node 26 704,676B / **Node 22 705,342B**(`npx -y node@22 scripts/check-bundle.mjs`, 한도 709,610B, 여유 4,268B). `read-settings` 1,780B(Node 22, 한도 4,096B), `anomalies` 3,453B(Node 22, 한도 16,384B).
- **작업 방식**: 파일은 모두 파일 도구로만 고쳤다. 형식 차이는 `npx prettier`(쓰지 않음)와 `diff`로 확인한 뒤 손으로 맞췄다. 시험 안에서 `rmSync`로 임시 데이터 폴더의 `read-cache/`를 지운 것은 시험 코드가 한 일이다. 커밋하지 않았다.
