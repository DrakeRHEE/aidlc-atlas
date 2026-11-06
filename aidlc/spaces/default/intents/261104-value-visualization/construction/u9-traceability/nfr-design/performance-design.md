# 성능 설계 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-requirements/{performance-requirements.md, scalability-requirements.md, observability-requirements.md}`(NFR1.31~NFR1.40, NFR10.31), `construction/u9-traceability/functional-design/rules.md`(BR90~BR93), `inception/contract-design/contract-summary.md`(C15~C18), `inception/domain-design/decisions.md`(ADR-004), 지금 코드 `src/server/record-reader/{index.ts(readSources: fsFor·limitFs·stop), limit.ts(limitFs 동시 2, 출처 단위 stop), safe-fs.ts(createSafeFs → RootedFs.openInside, openOf, ReadHandle)}`, `src/server/snapshot/index.ts`(SnapshotStore는 `get()`만, `Snapshot.workspaces[].rootPath`), `src/server/main.ts`(`manager`를 store로, `options.readOptions?.fsFor`), 첫 리뷰(`reviews/review-01.md`, NOT-READY: Major 4·Minor 3 — 모두 반영), 요청자 결정(이 단계, 메시지 9dd3c9c6): **목록 요약은 쉬는 때 미리 만든다(A)**.

## 1. 읽기 경로 (NFR1.31, NFR1.39) — 하나로 정함

```
readIntentTrace(target, { fs: RootedFs, limiter, signal }):
  entries = limiter.run(() => fs.readdir(intent/construction), signal) -> unitFolders (BR90.1)
  paths   = inception paths + unitFolders × 5 stages, kept only if the parent readdir listed the file
  for each path: readLimited(path, maxBytes)
readLimited(path, max):                       # one limiter slot for the whole sequence
  h = await fs.openInside(path)               # realpath + open, refuses outside root (unsafe-path)
  size = (await h.stat()).size
  if size > max: too-large; close; return
  buf = await h.read(0, min(size, max + 1))   # never allocate more than the file (리뷰 R-05)
  if buf.length > max: too-large
  close (finally)
```

- 파일 하나 = 제한 도구 자리 하나에서 realpath·open·stat·read·close 다섯 호출(security-design 1절과 같은 경로). readdir는 폴더마다 한 번.

## 2. 추적 전용 제한 도구 (NFR1.39, NFR6.32)

- 위치: `src/server/record-reader/trace-limit.ts`(새), `index.ts`에서 내보냄. `createTraceLimiter(max)` → `{ run<T>(job: () => Promise<T>, signal: AbortSignal): Promise<T> }`.
  - 대기열 항목마다 signal을 듣고, 기다리는 중 abort되면 대기열에서 빼고 AbortError로 끝낸다(자리를 쓰지 않음).
  - 실행 중 abort는 job이 끝나기를 기다린 뒤 finally로 자리를 돌려준다(파일 손잡이 닫힘 보장).
  - 출처 `stop()` 같은 전체 멈춤은 없다 — 인텐트 하나의 signal만 그 인텐트 일감을 끊는다.
- TraceIndex가 출처마다 하나 만든다. 동시 수 `TRACE_READS_PER_SOURCE = 4`(Node libuv 스레드 풀 기본 4가 실제 병렬 상한이라 더 크게 잡아도 빨라지지 않음). 다시 읽기의 `limitFs`(동시 2)와 따로라 한 출처에서 최대 2 + 4 = 6 작업이 동시에 스레드 풀을 나눠 쓴다 — 규모 시험은 다시 읽기가 없는 상태에서 재고, 다시 읽기와 겹친 경우는 6절 시험 하나로 시간만 기록한다.
- 파일 시스템: TraceIndex 옵션 `fsFor?: (source) => SafeFs`(main.ts가 `options.readOptions?.fsFor`를 넘김, 없으면 `nodeSafeFs`). 출처 루트는 지금 스냅샷의 `workspaces[].rootPath`(그 인텐트가 든 워크스페이스)로 `createSafeFs(rootPath, fsFor(source))` — 샘플·실제 모드가 같은 경로로 읽는다.

## 3. 사슬 만들기 (NFR1.37)

- 파일들을 한 번 훑어 색인 `byStage[stage][unit][id] → coverage 줄[]`, `acIds`, `matrixByTarget`을 만들고 고리마다 찾는다(coverage 줄 수에 비례).
- 게이지·끊김 수는 만들면서 함께 센다.
- 목표: 큰 인텐트(coverage 1,900줄) 50ms, 상한 200ms(NFR1.37). 작은 인텐트(200줄) 약 0.3ms.

## 4. 캐시와 읽는 중 약속 (NFR1.35, NFR1.40)

| 캐시 | 키 | 담는 것 | 버림 |
|---|---|---|---|
| 상세 사슬 LRU | intentKey(+ snapshotId 확인) | TraceChain | 20개 또는 coverage 줄 합 50,000 넘으면 오래 안 쓴 것부터. 스냅샷이 바뀌면 다음 요청 때 비움 |
| 인텐트 요약 재사용 | intentKey | `{ signature, summary }` — signature = 읽은 trace 파일들의 (상대 경로, 크기, mtimeMs) 목록 + stageChecklist 글자의 해시 | 스냅샷이 바뀌어도 남김. 그 인텐트가 새 스냅샷에 없으면 버림 |
| 목록 요약 | snapshotId | 인텐트 순서대로 요약 배열 | 스냅샷이 바뀌면 |
| 읽는 중 | (snapshotId, intentKey), (snapshotId, 'list') | 진행 중 약속 | 끝나면 — **먼저 캐시에 넣고 그다음 이 Map에서 지운다**(같은 틱, 그 사이 요청은 캐시를 봄) |

- 목록 요약 만들기는 사슬을 만들어 요약만 남기고 **상세 LRU에 넣지 않는다**(상세 캐시가 밀려나지 않음, 리뷰 R-04). 상세 LRU에 이미 있는 사슬은 요약에 쓴다.
- 인텐트 요약 재사용: 목록을 만들 때 인텐트마다 readdir·stat로 signature만 먼저 구해 같으면 지난 요약을 쓴다(읽기·해석·계산 생략). 기록이 자주 바뀌어도 바뀐 인텐트만 다시 하므로 목록 작업이 끝난다.

## 5. 목록 요약: 쉬는 때 미리 만들기 (요청자 결정 A, ADR-004 보충) (NFR1.33, NFR1.34)

- **스냅샷 바뀜 알아채기**: SnapshotStore에는 구독이 없으므로(get()만) TraceIndex가 `setInterval(1초, unref)`로 `store.get().snapshotId`를 본다(새 API 없음, 지난 U8처럼 요청마다 비교도 한다). 앱 종료 때 `close()`로 멈춘다.
- **미리 만들기**: 새 snapshotId를 본 뒤 5초 동안 또 바뀌지 않으면 목록 요약을 만든다(앱 시작 직후의 첫 스냅샷도 시작 뒤 5초에 — 시작 3초에는 영향 없음). 만드는 중 스냅샷이 또 바뀌면 그 작업의 signal을 끊고, 끝난 인텐트 요약은 재사용 Map에 남아 다음 작업이 이어 쓴다.
- **요청이 먼저 오면**: `/trace/intents` 요청 때 목록 요약이 없으면 진행 중 약속을 기다리고, 아무것도 없으면 그 자리에서 시작해 기다린다.
- **양보**: 인텐트 하나의 사슬 계산이 끝날 때마다 `setImmediate`로 양보. 한 번에 막는 시간은 인텐트 하나 계산(상한 200ms)이다.
- **어림(차가운 첫 만들기, 파일당 다섯 호출)**: 파일 약 21,000개 × 5 = 약 105,000 호출 + readdir 약 4,000번. 호출당 약 0.03~0.08ms, 병렬 4 → 읽기 약 0.8~2.1초. 해석 약 0.3~0.6초. 계산: 작은 1,980 × 0.3ms ≈ 0.6초 + 큰 20 × 50ms ≈ 1초(상한이면 4초). 합 약 2.7~4.3초(상한 시 7초).
- **판정**: 미리 만들기 전체 로컬 5초(CI 10초) 이하, 캐시 있는(미리 만든) 요청 응답 300ms(CI 600ms) 이하. NFR1.33의 "캐시 없음 2초"는 요청자가 고른 A로 바뀐다 — 사용자의 요청은 보통 미리 만든 요약을 받고(300ms), 스냅샷이 바뀐 뒤 약 5~10초 안에 메뉴를 열면 남은 만들기 시간만 기다린다. nfr-requirements NFR1.33에 이 바뀜을 적는다.
- 같은 스냅샷에서 재사용으로 다시 만들기(바뀐 인텐트 몇 개): 1초 이하.

## 6. 응답 크기와 화면 (NFR1.32, NFR1.36, NFR10.31)

- C15는 상위 줄 + 바로 아래 한 층(자식 200 넘으면 100) — 구조 제한.
- 화면 트리는 보이는 줄만 그린다. 첫째 층 펼치기는 받은 children을 그리기만.
- 화면 묶음: `register.ts`는 자리·라우트·메뉴와 `lazy(() => import(...))` 껍데기만(추적 탭·요약 줄·목록 모두 지연 묶음). 진입 증가분 목표 2KB 안팎.

## 7. 성능 시험

재는 범위: 서버 = fastify inject 호출 시작부터 응답 본문(JSON 직렬화 포함)을 받을 때까지. 끝-끝 = 페이지 안 `performance.now()`로 누른 순간부터 내용 노드가 생길 때까지(MutationObserver). `process.env.CI === 'true'`면 두 배.

| 시험 | 데이터·조건 | 판정(로컬) |
|---|---|---|
| `tests/u9-traceability/server/trace-scale.test.ts` 목록 | 생성기 `tests/u9-traceability/fixtures/trace-world.ts`가 임시 폴더에 실제 기록 형식으로 인텐트 2,000개(요구사항 문서 모양, 상태 파일 포함)를 쓴다(beforeAll 한도 180초). 진짜 `readSources`(fsFor 기본)로 스냅샷을 만들고 SnapshotStore·TraceIndex·경로를 묶는다(지난 U8 real-scale 방식). afterAll에서 임시 폴더 지움 | 미리 만들기 전체 ≤ 5,000ms(직접 호출, 시작부터 약속 끝까지), 미리 만든 뒤 `GET /trace/intents` ≤ 300ms(워밍업 1 + 5 중앙값), 인텐트 10개 파일 mtime을 바꾼 새 스냅샷의 다시 만들기 ≤ 1,000ms, 만들기 중 `GET /status` ≤ 250ms |
| 같은 파일 상세 | 요구사항 100개 인텐트 | C15 첫 요청 ≤ 500ms, C16(캐시 있음) ≤ 30ms, 큰 인텐트 사슬 만들기(읽기 뒤) ≤ 200ms, C15 응답 ≤ 1MB |
| 같은 파일 다시 읽기와 겹침 | 미리 만들기 중 `readSources` 동시 실행 | 시간만 기록(판정 없음) |
| `tests/u9-traceability/server/memory/trace-memory.test.ts` | 같은 데이터, vitest `memory` 프로젝트(forks, `--expose-gc`) | `gc()` 뒤 목록 요약 heapUsed 차이 ≤ 60MB, 만드는 중 최대 ≤ 200MB, 상세 LRU 50,000줄 상한 |
| `tests/e2e/u9-traceability/trace.spec.ts` | 샘플 모드(세 인텐트) | 추적 탭 1초, 첫째·둘째 층 펼치기 100ms, 목록 첫 표시 3초 |

- 데이터는 시험 때 만들어 파일 캐시가 데워진 상태다(요구사항의 한계 그대로).
