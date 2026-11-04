# 모니터링 설계 — U2 수집 완성

> 입력: `construction/u2-ingestion/nfr-design/observability-design.md`(reread·git-sync 로그 줄, `/status`, 상단 표시줄, warn 줄), `construction/u2-ingestion/nfr-design/reliability-design.md`, `infrastructure-specification.md`, U1 `infrastructure-design/monitoring-design.md`.
>
> U1처럼 수집기·경보 시스템·대시보드 서버는 두지 않는다. 보는 곳은 터미널 로그, 화면 상단 표시줄과 설정 화면, `/api/v1/status`, GitHub Actions 결과다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 다시 읽기 시간 | `reread` 줄의 `durationMs` | 처음 10초, 바뀐 것 없음 1초, 이어 읽기 1초, HEAD 바뀐 뒤 2초 (NFR1.10~1.12, NFR1.21) | 데이터가 늦게 보이면 안 됨 |
| 커서 재사용 | `reread` 줄의 `files.reused/appended/full` | 바뀐 것 없을 때 `full = 0` | 이어 읽기가 실제로 도는지 |
| 출처별 결과 | `reread` 줄의 `sources[]`, 설정 화면 | 실패 0이 정상 | 일부 실패를 숨기지 않음 (NFR6.1) |
| Git 동기화 | `git-sync` 줄의 `result`, `bytes`, `durationMs` | 실패 0, 바이트 200MB 미만, 5분 미만 | 원격 기록 최신 여부 (NFR6.9, NFR6.22) |
| 읽지 못한 기록 | `/status`의 `unreadableLines`, 상단 표시줄 | 데모에서 0 | 형식 변화 감지 |
| 마지막 성공 시각 | `/status`의 `lastSuccessAt`, 상단 "마지막 읽기 HH:MM" | 정보용(경보 없음). 사람이 상단 시각을 보고 판단 | 자동 읽기가 멈췄는지. 따로 감시하는 타이머는 두지 않는다(기능 설계에 없는 화면 문구를 더하지 않음) |
| 출처 수 | 설정 화면 목록 | 20 이하 | NFR1.17 |
| 데이터 폴더 권한 | 시작 때 검사 | 700 | NFR3.1 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 데이터 폴더 거부 | 저장소 안·상대 경로·만들 수 없음 | 오류 (종료 코드 1) | 터미널 안내 문장 |
| 다시 읽기 실패 | 예외 또는 활성 출처 모두 실패 (BR11.3) | 오류 | 상단 "자동 읽기 실패 — 마지막 성공: HH:MM" + 터미널 |
| 출처 동기화 실패, 직전 복제본 있음 | `git-sync` 실패 + 표식 있는 복제본 | 경고 | 설정 화면 "최신이 아님(동기화 실패: <이유>)" |
| 모드 전환 실패 | `failed`이면서 `settingsDataMode ≠ meta.dataMode` | 경고 | 상단 "전환 실패" |
| 구역 파일 복구 | 깨진 파일 이름 바꿈 | 경고 | 터미널 `settings-recovered` |
| 권한 좁힘, 출처 20개 초과 | NFR6.20 | 경고 | 터미널 warn, 설정 화면 문구 |
| CI 실패 | U1 그대로 | 오류 | GitHub 알림 메일 |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| 시연 규모 처음 읽기 시간 | 10초 이내 | 통합 시험 한 번마다 |
| 바뀐 것 없는 다시 읽기 | 1초 이내 | 통합 시험 한 번마다 |
| 정상 출처일 때 시작 시간 (Git 출처 포함) | 3초 이내 | 끝-끝 시험 한 번마다 |

가용성 비율(%) 목표는 U1처럼 두지 않는다(로컬 앱).

## Logs & Tracing

- **로그**: U1 pino 그대로. 새 줄 `reread`, `git-sync`(info), `settings-recovered`, `data-dir-permissions-narrowed`, `too-many-sources`(warn). 경로·토큰·사용자 정보는 넣지 않고 호스트와 `sourceId`만 쓴다(NFR2.9).
- **모으기·추적**: U1 그대로 없음. 다시 읽기 한 번은 `reread` 줄 하나로 묶이고, 같은 읽기의 `git-sync` 줄은 `sourceId`로 이어 본다.
- **대시보드**: 따로 없음. 상단 표시줄과 설정 화면의 출처 목록(상태·마지막 읽기·실패 이유)이 이 단위의 운영 화면이다.

## Assumptions & Open Questions

None.
