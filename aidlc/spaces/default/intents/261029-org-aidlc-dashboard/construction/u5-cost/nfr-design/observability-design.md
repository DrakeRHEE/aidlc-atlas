# 관측 설계 — U5 비용

> 입력: `construction/u5-cost/nfr-requirements/`observability-requirements.md(NFR6.45, NFR6.46), security-requirements.md(NFR2.31), U4 `observability-design.md`.

| 요구 | 설계 |
|---|---|
| NFR6.45 로그 줄 | `index.ts`가 묶음을 만든 뒤 `performance.now()` 차이로 걸린 시간을 재고, 500ms 넘으면 `logger.warn({ event: 'cost-slow', intents, stageCosts, brokenCostFields, nonMonotonicCostStages, ms }, 'cost-slow')`, 아니면 같은 모양의 debug `cost-built`. 로거는 U1 pino(인자로 주입, 시험은 메모리 스트림) |
| NFR6.46 meta 수 | 묶음에 인텐트별 `broken`·`nonMonotonic` 수를 둔다. `/cost/summary`는 범위 안 인텐트의 수를 더해 `meta.brokenCostFields`·`meta.nonMonotonicCostStages`로, `/cost/intents`는 요청한 키들의 합. 비용 화면 각주: 둘 중 하나라도 0보다 크면 '읽지 못한 비용 기록 n건' |

수집기·경보·대시보드 서버는 없다(U1~U4와 같음). 보는 곳은 터미널 로그, 비용 화면 각주, API 응답, GitHub Actions 결과다.

## Assumptions & Open Questions

None.
