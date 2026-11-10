# 성능 요구 — u26-trace-before

> 입력: `construction/u26-trace-before/functional-design/{functional-spec,rules}.md`(W1·BR241), `inception/requirements-analysis/requirements.md`(NFR1), `inception/contract-design/contract-summary.md`(C46 — 네 경로), codekb `technology-stack.md`(기존 Vitest perf 체계).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR1.261 | 판정 확장은 **새 읽기를 만들지 않는다** — `codeGenReadUncertain`은 같은 스냅샷의 read issues에서 파생하고(BR241.5), 판정은 인텐트당 O(1), 파생은 그 인텐트의 read issues 수에 선형이다. 기록 출처 폴더 재읽기·스냅샷 재구축 없음 | NFR1, W1 | 코드 검토(파생 위치가 기존 계산 자리) + 단위 시험 |
| NFR1.262 | 기존 성능 한도 불변 — 추적 목록 구축·추적 상세의 기존 perf 시험이 그대로 통과한다. 이 단위는 새 perf 시험을 더하지 않는다(재조합 수준의 추가라 잴 새 경로가 없음) | NFR1, team.md(한도 완화 금지) | 기존 perf 스위트 녹색 확인(`npm run verify`) |

## Assumptions & Open Questions

- 없음.
