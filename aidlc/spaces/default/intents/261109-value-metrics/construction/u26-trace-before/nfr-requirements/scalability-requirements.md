# 규모 요구 — u26-trace-before

> 입력: `construction/u26-trace-before/functional-design/functional-spec.md`(W1), `inception/requirements-analysis/requirements.md`(NFR1 — 시연 규모 2,000 인텐트), codekb `technology-stack.md`(기존 스냅샷·캐시 구조).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR1.263 | 시연 규모 2,000 인텐트에서 판정 확장의 추가 비용이 목록 구축 한도 안에 든다 — 인텐트당 판정 O(1) + read issues 선형 파생(issues 수는 기존 읽기 상한이 이미 묶는다). 캐시 재사용 경로는 **판정 입력 두 불리언(hasCodeGenTraceability·codeGenReadUncertain)을 캐시 구조에 함께 싣고** 판정은 답할 때 계산한다(기존 구조가 hasCodeGenTraceability를 싣는 방식 그대로 — NFR 검토 R-03). 적중 시 파생 재계산 없음 | NFR1, BR241.4 | 기존 perf 스위트(2,000 인텐트 fixture) 녹색 + 캐시 적중 경로 일관성 시험(NFR7.261) |

## Assumptions & Open Questions

- 없음.
