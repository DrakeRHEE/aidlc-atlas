# 모니터링 설계 — U5 비용

> 입력: `construction/u5-cost/nfr-design/`(observability-design.md, reliability-design.md), `infrastructure-specification.md`, U4 `infrastructure-design/monitoring-design.md`.
>
> 수집기·경보 시스템·대시보드 서버는 없다. 보는 곳은 터미널 로그, 비용 화면 각주, API 응답, GitHub Actions 결과다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 비용 묶음 만들기 시간 | `cost-slow`·`cost-built` 줄의 `ms` | 500ms 넘으면 warn | `/cost/summary` 캐시 없음 800ms(NFR1.45) |
| 깨진 비용 필드 | `meta.brokenCostFields`, 로그 줄 | 데모·이 저장소 기록에서 0 (끝-끝 시험이 데모에서 단언, cicd-pipeline.md 4번) | 기록 형식 변화 감지 |
| 줄어든 누적값 | `meta.nonMonotonicCostStages`, 로그 줄 | 데모·이 저장소 기록에서 0 (같은 끝-끝 단언) | 원장 가정(BR36.2) 깨짐 신호 |
| 응답 시간 | 성능 시험 | `/cost/summary` 캐시 있음 200ms·없음 800ms, `/cost/intents` 100ms·800ms (NFR1.45, NFR1.46, CI 2배 여유) | 화면 반응 |
| 금액 계산 커버리지 | Vitest 커버리지 | `src/server/u5-cost/ledger/**` 줄 95% 이상 | NFR9.12 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 느린 비용 묶음 | 500ms 초과 | 경고 | 터미널 warn |
| 읽지 못한 비용 기록 | 깨진 필드 또는 줄어든 누적값 > 0 | 정보 | 비용 화면 각주 한 줄 |
| CI 실패 | U1 그대로(경로별 커버리지 기준 포함) | 오류 | GitHub 알림 메일 |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| 시연 규모 비용 화면 표시 | 1초 이내 | 끝-끝 시험 한 번마다 |
| 설계 한계 규모 `/cost/summary` 캐시 있음 | 200ms 이내 | 성능 시험 한 번마다(CI 2배 여유) |

가용성 비율 목표는 두지 않는다(로컬 앱).

## Logs & Tracing

- **로그**: U1 pino 그대로. 새 줄 `cost-built`(debug), `cost-slow`(warn) — 수와 시간만(인텐트 수, 단계 비용 수, 깨진 수, 줄어든 수, ms). 이름·cloneId·금액은 남지 않는다(NFR2.31).
- **모으기·추적·대시보드**: 없음. 비용 화면의 각주와 상단 표시줄이 이 단위의 운영 화면이다.

## Assumptions & Open Questions

None.
