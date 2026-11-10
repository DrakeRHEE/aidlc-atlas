# 엔티티 모델 — u26-trace-before

> 입력: `inception/contract-design/contract-summary.md`(C46), 기존 코드(`src/shared/contracts/trace.ts`의 C38 TraceState, `src/server/u9-traceability/trace-state.ts`의 TraceStateInput). 이 단위는 **새 엔티티를 만들지 않는다** — 기존 판정 입력(값 객체)과 상태 열거를 확장할 뿐이다.

```yaml
entities:
  - name: TraceStateInput
    kind: value-object
    status: extended
    description: >
      trace-state 판정의 입력. 기존 세 값은 네 경로(C15 요약·캐시 재사용·추적 상세·/trace
      목록)에서 이미 계산되고, 이 단위가 읽기 불확실성 필드 하나를 더한다(검토 R-01 —
      읽기 상한·실패로 빠진 코드 생성 파일이 완료 인텐트를 "도입 전"으로 오분류하지 않게).
    attributes:
      - name: completed
        type: boolean
        required: true
        description: 스냅샷 기준 인텐트 완료 여부 (기존 toStatusGroup 판정 그대로)
      - name: hasTrace
        type: boolean
        required: true
        description: 추적 파일 또는 매트릭스 행이 하나라도 있음 (기존 summarizeChain의 hasTrace)
      - name: hasCodeGenTraceability
        type: boolean
        required: true
        description: >
          읽힌 files[].relativePath 중 isCodeGenTraceabilityPath를 통과하는 파일이 있음.
          "추적 기록"(R-11 정의, BR241.1)의 유무가 이 값이다. 읽기 실패·200파일 상한으로
          못 읽은 파일은 없음으로 본다 (기존 경계 그대로, NFR1.205).
      - name: codeGenReadUncertain
        type: boolean
        required: true
        description: >
          신설 (검토 R-01) — 코드 생성 추적 파일이 읽기 문제로 빠졌을 수 있음. 같은 읽기
          결과의 read issues에서 계산한다. true 조건은 BR241.5가 정의한다. 기존 세 값과
          같은 스냅샷에서 계산하므로 새 읽기는 없다.
    constraints:
      - 네 값 모두 같은 스냅샷에서 계산한다 — 경로끼리 어긋나지 않게 (기존 NFR6.204 원칙)

  - name: TraceState
    kind: enum
    status: extended
    description: >
      C38 추적 상태. 기존 세 값에 "도입 전"을 열거 값 추가로 확장한다 (C46 — NFR7 허용 확장).
      기존 값의 의미·판정은 불변.
    attributes:
      - name: value
        type: string
        required: true
        allowed_values: [traced, not-yet, none, before-tracing]
        description: >
          before-tracing(신설) = 완료했고 기록은 있으나 코드 생성 추적 파일이 하나도 없고,
          읽기 문제로 빠졌을 가능성도 없음(BR241.2·241.5). 표시는 ko "도입 전",
          en "Before tracing" (목업 4절).

relationships:
  - from: TraceStateInput
    to: TraceState
    cardinality: 1-to-1
    direction: derives
    description: decideTraceState(입력) → 상태 — 순수 판정, 던지지 않음 (NFR6.201 원칙 유지)
```

## 요약

엔티티는 기존 2개(판정 입력 값 객체, 상태 열거)뿐이고 신설은 없다. 변경은 열거 값 `before-tracing` 추가와 판정 입력의 읽기 불확실성 필드 `codeGenReadUncertain` 추가(검토 R-01)다. 새 필드는 이미 있는 read issues에서 파생되므로 새 읽기·새 배관이 없고, C46의 "선택 필드·열거 값 추가 외 기존 계약 불변"(NFR7) 안에 든다 — TraceStateInput은 서버 내부 값 객체라 계약 파일이 아니다.

## Assumptions & Open Questions

- 없음 (questions 파일의 가정 2건이 이 단위 전체를 덮는다).
