# 모니터링 설계 — U8 보고와 분석

> 입력: `construction/u8-reports-analytics/nfr-design/`(observability-design.md, performance-design.md, reliability-design.md), `infrastructure-specification.md`, U7 `infrastructure-design/monitoring-design.md`.
>
> 수집기·경보 시스템·대시보드 서버는 없다. 보는 곳은 터미널 로그, 화면 알림, GitHub Actions 결과다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 보고·분석 계산 시간 | `report-built` debug 줄(`kind`, `ms`, `cached` — `ATLAS_LOG_LEVEL=debug`일 때), `report-slow` info 줄 | 요약 두 번째부터 1초·첫 요청 2초, 분석 캐시 있음 100ms·없음 1초(설계 한계 규모, 통합 시험) | NFR1.63, NFR1.64 |
| 내보내기 시간 | 끝-끝 시험 | PDF·PNG 5초, Markdown·CSV 300ms(CI 2배) | NFR1.66 |
| 내보내기 조각 크기 | `npm run check:bundle` 출력 | gzip 150KB 이하, 진입·보고 화면에서 정적으로 닿지 않음 | NFR1.67 |
| CSP 위반 | 끝-끝 위반 감시(`tests/e2e/helpers/csp.ts`) | 0 | NFR2.45 |
| 시간 정의 일치 | 통합 시험 | 요약 = `/decisions/totals`(끝난 인텐트) | NFR6.65 |
| 샘플 감사 기록 일치 | `npm run demo:audit:check` | 차이 0 | NFR6.68 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 느린 보고 | 계산 500ms 넘음 | 정보 | 터미널 `report-slow` |
| 잘못된 기간 입력 | 400 | 경고 | 터미널 `report-invalid-input { field }`, 화면 기간 고르기 아래 문구 |
| 스냅샷 맞추기 실패 | 5번 넘게 어긋남 | 정보 | 터미널 `report-retry-exhausted`, 화면 U1 오류 문구 + 다시 시도 |
| 내보내기 실패 | 그리기·불러오기 오류 | 오류 | 화면 오류 알림 + 브라우저 콘솔 `u8-export-failed` |
| CI 실패 | U1 그대로 | 오류 | GitHub 알림 메일 |

## SLIs / SLOs

| SLI | SLO | 측정 |
|---|---|---|
| 보고 화면 표시(요약 탭) | 시연 규모 1초 안 100%(끝-끝 시험이 매 푸시에 판정) | 끝-끝 시험 |
| 내보내기 성공 | 시연 규모 네 형식 모두 성공 100%, CSP 위반 0 | 끝-끝 시험 |
| 로그 개인정보 | 허용 키 밖 0 | 로그 키 시험 |

로컬 앱이라 가용성 SLO는 두지 않는다(U1 그대로).

## Assumptions & Open Questions

None.
