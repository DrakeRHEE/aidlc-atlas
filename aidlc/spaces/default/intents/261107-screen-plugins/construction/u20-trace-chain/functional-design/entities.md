# 엔터티 — U20 추적 사슬 트리

> 입력: `inception/contract-design/contract-summary.md`(C38), `inception/requirements-analysis/requirements.md`(FR7.3), `src/shared/contracts/trace.ts`(C15 `TraceView`, C17 `TraceListRow`), `src/server/u9-traceability/index.ts`(단계별 추적 파일 목록, 완료 플래그).
>
> 이 단위의 새 자료 모양은 상태 값 하나와 그 판정 입력뿐이다. 저장 엔터티는 없다(읽기 전용 파생 값).

```yaml
entities:
  - name: TraceState
    kind: enum
    owner: TraceIndex (src/server/u9-traceability)
    values:
      - traced     # every other case; chain rules unchanged
      - not-yet    # the intent is not complete AND no unit has construction/<unit>/code-generation/traceability.json (FR7.3)
      - none       # no trace file at all (the screen keeps "추적 정보 없음")
    carried_on:
      - TraceView.traceState (C15, optional field - TRACE_REQUIRED_FIELDS unchanged, NFR7)
      - TraceListRow.traceState (C17, optional field - TRACE_LIST_REQUIRED_FIELDS unchanged)
    source: C38
  - name: TraceStateInput
    kind: value-object (the pure function's input, src/server/u9-traceability/trace-state.ts)
    fields:
      - completed: boolean            # the list row's existing completed flag
      - hasTrace: boolean             # any trace file exists (today's hasTrace)
      - hasCodeGenTraceability: boolean  # PATH-based (review M1): any files[].relativePath matching construction/<unit>/code-generation/traceability.json (unit set) among the files the index actually read; computed in index.ts before the chain results drop the file list, stored on the index's own cache records (list summary, cached chain, reuse entry) so C15 and C17 agree
    rule: "evaluated in order: none when !hasTrace; else not-yet when !completed && !hasCodeGenTraceability; else traced. A code-generation file lost to the 200-file cap or a read error counts as absent (documented boundary - the chain sees the same set)"
    source: FR7.3
```

## 요약

- `TraceState`는 판정 결과 열거 값이고 응답의 선택 필드로만 나간다(기존 필드·뜻·타입 불변 — NFR7의 허용 확장).
- 판정은 순수 함수 하나다. 사슬 계산(`chain/**`)과 게이지·끊김 수 계산은 건드리지 않는다.

## Assumptions & Open Questions

- 첫 검토 M1 반영: 판정은 **경로 기준**(파일 안 `stage` 문자열이 폴더 이름을 덮어쓰는 지금 리더 동작과 무관), 값은 `index.ts`가 읽기 시점에 계산해 자기 캐시 기록(목록 요약·상세 캐시·서명 재사용 항목)에 싣는다 — `chain/**` 타입 불변, 새 파일 읽기 없음, 네 경로(목록·상세·캐시 적중·재사용 적중) 모두 같은 값.
