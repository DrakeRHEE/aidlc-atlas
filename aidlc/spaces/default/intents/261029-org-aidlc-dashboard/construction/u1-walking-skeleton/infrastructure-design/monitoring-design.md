# 모니터링 설계 — U1 걷는 뼈대

> 입력: `construction/u1-walking-skeleton/nfr-design/observability-design.md`(로그 모양, 수준, 상태 확인), `construction/u1-walking-skeleton/nfr-design/reliability-design.md`, `infrastructure-specification.md`.
>
> 로컬 단일 사용자 앱이라 지표 수집기·경보 시스템·대시보드 서버는 두지 않는다. 사용자가 보는 곳은 터미널 로그, 앱 화면, `/api/v1/health`·`/api/v1/status`, GitHub Actions 결과 네 가지다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 시작 시간 (`serve` → 요청 받기) | 시작 합계 로그 줄의 `ms` | 3초 이내 (NFR1.1) | 시연 시작이 늦으면 안 됨 |
| 출처별 읽기 결과 | 출처마다의 시작 로그 줄 | 실패 0개가 정상 | 일부 실패를 숨기지 않음 (NFR6.1) |
| 읽기 문제 수 | `/api/v1/status`의 `unreadableLines`, 시작 합계 줄 | 고정 데모에서 0 | 기록 형식 변화 감지 (NFR6.2) |
| 끝-끝 시험 시간 | Playwright 결과 | 첫 화면 3초, 전환 1초 (CI는 2배 여유) | NFR1.2, NFR1.3 |
| 줄 커버리지 | Vitest 커버리지 | 80% 이상 | NFR9.1 |
| GitHub Actions 사용 시간 | GitHub 설정 > Billing | 월 2,000분의 80%(1,600분) 넘으면 줄임 | 무료 한도 (Q1 메모) |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 시작 실패 | 포트 값 오류, 포트 사용 중, 처리하지 못한 예외 | 오류 (종료 코드 1) | 터미널 안내 문장 |
| 일부 출처 실패 | `meta.partial = true` | 경고 | 화면 상단 알림 + 터미널 경고 줄 |
| 처리기 오류 | 500 `INTERNAL` | 오류 | 터미널 오류 줄(`reqId`) + 화면 오류 알림(같은 `requestId`) |
| CI 실패 | `verify` 또는 `audit` 작업 실패 | 오류 | GitHub 알림 메일(저장소 소유자) |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| 정상 출처일 때 시작 시간 | 3초 이내 | 끝-끝 시험 한 번마다 |
| `main` 푸시의 CI 통과 | 통과가 정상. 실패하면 다음 작업 전에 고침 | 푸시마다 |

로컬 앱이라 가용성 비율(%) 목표는 두지 않는다(reliability-requirements.md).

## Logs & Tracing

- **로그**: pino 로거 하나. 대화형 터미널이면 읽기 쉬운 한 줄 글, 아니면 JSON 한 줄(GitHub Actions 로그). 수준은 `ATLAS_LOG_LEVEL`. 요청 로그는 debug에서만. 비밀 값과 기록 원문은 남기지 않는다(observability-design.md).
- **모으기**: 없음. 터미널 출력이 전부다. 필요하면 사용자가 `npm start > atlas.log`로 파일에 남긴다(JSON 모양으로 자동 전환).
- **추적**: 분산 추적은 없다. 요청 상관 ID는 Fastify `reqId`이고, 로그와 오류 응답 `details.requestId`에 함께 들어간다.
- **대시보드**: 따로 없다. 앱 자신이 조직 현황 대시보드이고, 앱의 상태는 `/api/v1/status`와 상단 표시줄(마지막 읽기, 읽지 못한 기록)로 본다.

## Assumptions & Open Questions

None.
