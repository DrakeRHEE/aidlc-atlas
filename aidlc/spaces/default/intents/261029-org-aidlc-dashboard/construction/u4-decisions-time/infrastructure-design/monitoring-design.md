# 모니터링 설계 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-design/observability-design.md`(timeline-slow·built, meta 수), `construction/u4-decisions-time/nfr-design/reliability-design.md`, `infrastructure-specification.md`, U3 `infrastructure-design/monitoring-design.md`.
>
> 수집기·경보 시스템·대시보드 서버는 없다. 보는 곳은 터미널 로그, 화면(인텐트 상세 피드 머리, 상단 '읽지 못한 기록'), API 응답, GitHub Actions 결과다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 이벤트 만들기 시간 | `timeline-slow`·`timeline-built` 줄의 `ms` | 500ms 넘으면 warn | 인텐트 상세 1초(NFR1.34) |
| 단계를 못 정한 기록 / 깨진 지적 처리 | `/events`의 `meta.unplacedEvents`·`brokenDispositions`, 피드 머리 | 데모·이 저장소 기록에서 0 | 기록 형식 변화 감지 |
| 읽지 못한 source-manifest | `/status`의 `unreadableLines` | 0 | 코드 변경 수 정확도 |
| 응답 시간 | 성능 시험 | NFR1.35~NFR1.40 | 화면 반응 |
| 마크다운 청크 크기 | `npm run check:bundle`(manifest의 `markdown` 청크) | gzip 150KB 이하, 진입 청크 정적 import에 없음 | NFR9.11 |
| 시간 규칙 커버리지 | Vitest 커버리지 | `src/shared/time-rules/**` 줄 95% 이상 | NFR9.10 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 느린 이벤트 만들기 | 500ms 초과 | 경고 | 터미널 warn |
| 단계를 못 정한 기록·깨진 지적 처리 | 0보다 큼 | 정보 | 피드 머리 한 줄 |
| CI 실패 | U1 그대로(커버리지 경로 기준·묶음 크기 포함) | 오류 | GitHub 알림 메일 |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| 시연 규모 인텐트 상세 표시 | 1초 이내 | 끝-끝 시험 한 번마다 |
| 시연 규모 의사결정 찾기 결과 | 1초 이내 | 끝-끝 시험 한 번마다 |

가용성 비율 목표는 두지 않는다(로컬 앱).

## Logs & Tracing

- **로그**: U1 pino 그대로. 새 줄 `timeline-built`(debug), `timeline-slow`(warn) — 수와 시간만. 요청 줄은 U3가 바꾼 경로 틀(`route`)만. 원문·이름·이메일·cloneId·경로는 남지 않는다(NFR2.27).
- **모으기·추적·대시보드**: 없음. 인텐트 상세의 피드 머리와 상단 표시줄이 이 단위의 운영 화면이다.

## Assumptions & Open Questions

None.
