# 신뢰성 설계 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-requirements/reliability-requirements.md`(NFR6.31~NFR6.35, NFR7.31, NFR7.32), `observability-requirements.md`(NFR6.37), `construction/u9-traceability/functional-design/{rules.md BR90·BR91.9·BR92.1, functional-spec.md 2절}`, 지금 코드 `src/server/record-reader/{index.ts, types.ts}`(ReadIssueReason, UNREADABLE_REASONS), `src/server/u8-reports-analytics/index.ts`(한 스냅샷 읽기 5번·409).

## 1. 파일·줄 단위로만 빠짐 (NFR6.31)

readIntentTrace는 파일마다 try/catch — 실패는 그 파일의 ReadIssue 하나로 담고 다음 파일로 간다. JSON 해석 실패 invalid-json, 항목 모양 틀림 broken-line, 판정 표 칸 수 틀림 matrix-row-shape(줄 번호). TraceIndex는 받은 것만으로 사슬을 만든다.

## 2. 인텐트 단위 격리 (NFR6.32)

- 인텐트마다 AbortController(10초) + 그 스냅샷의 signal을 `AbortSignal.any`로 합쳐 추적 제한 도구(performance-design 2절)에 넘긴다. 시간 초과면 그 인텐트의 대기 중 일감은 대기열에서 빠지고, 아직 안 읽은 파일은 unreadable-file 읽기 문제로 남기며, 읽은 것으로 사슬을 만든다 — 응답 200. 출처 전체를 멈추는 `stop()`은 쓰지 않으므로 같은 출처의 다른 인텐트는 계속 읽는다.
- 실행 중 일감은 끝난 뒤 finally로 자리를 돌려준다(손잡이 close 포함).
- 목록 요약에서 한 인텐트가 예외를 던지면 그 줄은 읽은 만큼(또는 hasTrace false·게이지 0)으로 두고 계속한다.

## 3. 스냅샷 교체와 재시도 (NFR6.33)

```
request (C15/C16/C17):
for attempt in 0..4:
  id = store.get().snapshotId
  if id != index.snapshotId: index.reset(id)        # abort old signal, drop per-snapshot caches
  try:
    result = await index.chain(id, key)  /  index.list(id)
  catch AbortError: continue                         # the snapshot changed under us — retry
  if store.get().snapshotId != id: continue          # result discarded, not cached
  return result
throw TraceRetryError -> 409, log trace-retry-exhausted (info)
```

- AbortError는 반복문 안에서 잡아 다음 시도로 간다(500이 되지 않음). 읽는 중 약속을 기다리던 다른 요청도 같은 AbortError를 받아 각자 재시도한다.
- 스냅샷이 바뀌는 것은 요청 때(`store.get()` 비교)와 1초 감시(performance-design 5절) 둘 다에서 알아챈다 — 먼저 본 쪽이 `reset(id)`(지난 signal abort, 상세 LRU·목록 요약 비움, 인텐트 요약 재사용 Map은 남김).
- 목록 요약이 스냅샷이 바뀔 때마다 끊겨도, 끝난 인텐트 요약은 재사용 Map에 signature와 함께 남아 다음 시도가 이어 쓰므로 결국 끝난다. 다섯 번 시도 안에 끝나지 못하면 409(화면 오류 + [다시 시도]).
- AbortError로 끝난 약속의 결과는 어느 캐시에도 넣지 않는다. 성공하면 먼저 캐시에 넣고 그다음 읽는 중 Map에서 지운다.

## 4. 화면 (NFR6.34, NFR6.35)

- TraceTab·TraceSummaryLine·TraceListPage는 각자 요청 상태를 가진다(실패는 그 자리 안 오류 + [다시 시도], 앱 알림 없음). 트리 줄 하나의 C16 실패는 그 줄 아래 "불러오지 못함" + [다시 시도].
- dataVersion이 바뀌면 TraceTab은 C15를 다시 부르고 `expandedPaths`를 깊이 순서로 다시 펼친다(C16 차례로). 404 난 줄과 그 아래는 접고 집합에서 뺀다.

## 5. 호환 (NFR7.31, NFR7.32)

- `ReadIssueReason`에 too-large·invalid-json·matrix-row-shape·too-many-files를 더하고 `UNREADABLE_REASONS`에도 더한다. 지난 샘플·시험 기록에서는 이 값이 나오지 않아 읽기 상태 숫자는 그대로(지난 시험이 확인).
- 샘플 세 인텐트는 trace 파일만 더하고 상태 파일·감사 기록은 그대로 — 경과·대기·결정·비용·보고 숫자 그대로. U4 산출물 목록(stageOutputs)에는 새 파일이 그 단계 산출물로 보인다. 그 수를 세는 기존 시험이 있으면 값만 고치고 이유를 남긴다.
