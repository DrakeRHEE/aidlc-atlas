# 모니터링 설계 — U7 시연

> 입력: `construction/u7-demo/nfr-design/`(performance-design.md 관측·신뢰성), `infrastructure-specification.md`, U6 `infrastructure-design/monitoring-design.md`.
>
> 수집기·경보 시스템·대시보드 서버는 없다. 보는 곳은 터미널 로그, 시연 패널 안 안내, GitHub Actions 결과다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 대표 대상 만들기 | 통합 시험(시간), `demo-featured` debug 줄(`ms`, `basis` — 로그 수준을 debug로 올렸을 때만 보임: `ATLAS_LOG_LEVEL=debug`) | 캐시 있음 100ms, 없음 1초(통합 시험), 샘플 모드 basis = config | NFR1.61, BR55 |
| 시연 설정 파일 | `demo-guide-unreadable` warn 줄 | 0 | 시연 준비 상태 |
| 장면 이동·강조 | 끝-끝 시험 시간 | 이동 1초, 강조 3초 안 | NFR1.60 |
| 샘플 감사 기록 일치 | `npm run demo:audit:check` | 차이 0 | NFR6.59 |
| 시연 규모 | AC1.4.1 서버 시험 | 조직 3·프로젝트 5·하니스 2종 | NFR6.60 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 시연 설정 읽기 실패 | demo-guide.json 깨짐 | 경고 | 터미널 warn(시연은 자동 고르기로 계속) |
| 강조 대상 없음 | 3초 안에 못 찾음 | 정보 | 패널 안 한 줄 |
| CI 실패 | U1 그대로 | 오류 | GitHub 알림 메일 |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| 시연 8장면 끝까지 재생 | 장면마다 1초 안 이동 + 강조 찾음 | 끝-끝 시험 한 번마다 |

가용성 비율 목표는 두지 않는다(로컬 앱).

## Logs & Tracing

- **로그**: U1 pino 그대로. 새 줄 `demo-featured`(debug: mode, basis, ms), `demo-guide-unreadable`(warn: 이유 코드). key·이름은 남지 않는다(NFR2.40).
- **모으기·추적·대시보드**: 없음.

## Assumptions & Open Questions

None.
