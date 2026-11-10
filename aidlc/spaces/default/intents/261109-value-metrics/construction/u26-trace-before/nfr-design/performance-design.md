# 성능 설계 — u26-trace-before

> 입력: `construction/u26-trace-before/nfr-requirements/{performance-requirements,scalability-requirements}.md`(NFR1.261~263), `construction/u26-trace-before/functional-design/functional-spec.md`(W1), codekb(기존 u9 캐시 구조).

## 계산 경로 (NFR1.261)

- 읽기 불확실성 파생은 **자르기 전의 전체 `records.issues`를 한 번 훑는** 순수 함수 — 인텐트당 issues 수에 선형이고, issues 수는 기존 읽기 상한이 이미 묶는다. 새 읽기·새 스냅샷 구축 없음.
- **파생 호출 자리(설계 검토 R-02로 바로잡음)**: 전체 `records.issues`가 남아 있는 **읽는 시점** — `index.ts`의 `readChain`·`readSummary`, 지금 `hasCodeGenTraceability`를 계산하는 바로 옆 — 에서 한 번씩만 호출한다. 함수 입력은 전체 `records.issues`와 `place.target.intentDirRelative`(경로가 작업 공간 기준이므로 인텐트 접두어를 벗겨 비교). 목록 구축(`buildList`)과 상세 응답(`routes.ts`)은 저장된 불리언을 `decideTraceState`에 넘기기만 한다.

## 캐시 (NFR1.263 — NFR 검토 R-03, 설계 검토 R-03 반영)

- 기존 u9 내부 캐시 구조는 판정 **입력**(hasCodeGenTraceability)을 싣고 판정은 답할 때 계산한다. 이 구조를 그대로 따라 **`codeGenReadUncertain`을 같은 값을 나르는 구조 전부에 함께 싣는다** — 캐시 적중 경로와 첫 계산 경로가 같은 값을 내도록(BR241.4). 적중 시 파생 재계산은 없다.
- **실어야 할 구조·경로(이름으로 고정 — 설계 검토 R-03)**: `IntentTraceSummary`(재사용 맵 값·`EMPTY_SUMMARY`·`summaryOf`), `CachedChain`(LRU), `ChainWithCodeGen`(진행 중 읽기 `reading` 맵의 약속 값·`chainOf`·`cached()`·`view()` 반환형). 교차 경로 둘도 포함: 상세 읽기가 재사용 맵에 요약을 써 넣는 경로(`chainOf`의 `reuse.set(summaryOf(...))`)와 목록이 LRU에 적중하는 경로(`summarize`의 `summaryOf(hit.chain, ...)`). 하나라도 빠지면 그 경로만 기본값이 되어 BR241.4가 깨진다 — 네 경로 일관성 시험에 **상세→목록 교차 경로와 LRU 적중 경로를 uncertain=true 사례로** 넣는다.

## 측정 (NFR1.262)

- 새 perf 시험 없음 — 기존 추적 perf 스위트(2,000 인텐트 fixture)가 그대로 통과하는 것으로 확인한다. 한도 값 변경 없음.

## Assumptions & Open Questions

- 없음.
