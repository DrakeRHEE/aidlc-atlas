# 관측 요구 — U5 비용

> 입력: `inception/requirements-analysis/requirements.md`(NFR6), `construction/u5-cost/functional-design/rules.md`(BR36.2~BR36.5), U1~U4 `observability-requirements.md`(그대로 유효), `security-requirements.md`(NFR2.31).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.45 | 비용 묶음 만들기(W22)가 500ms를 넘으면 warn 한 줄 `cost-slow`(인텐트 수, 단계 비용 수, 깨진 비용 필드 수, 줄어든 누적값 수, 걸린 시간만). 그보다 빠르면 debug 한 줄 `cost-built`(같은 필드) | 시험: 로그 줄 형식, 이름·cloneId·금액 없음 |
| NFR6.46 | 깨진 비용 필드 수와 줄어든 누적값 수를 응답 `meta.brokenCostFields`·`meta.nonMonotonicCostStages`로 보인다. 범위: 요청한 범위 안 인텐트의 수(기간과 무관, 캐시된 묶음에서 인텐트별 수를 더함). `/cost/intents`는 요청한 키들의 수. 비용 화면은 0보다 크면 각주에 한 줄('읽지 못한 비용 기록 n건') | 통합 시험 + 화면 시험 |

## Assumptions & Open Questions

None.
