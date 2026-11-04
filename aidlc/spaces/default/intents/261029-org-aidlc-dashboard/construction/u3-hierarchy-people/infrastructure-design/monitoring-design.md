# 모니터링 설계 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-design/observability-design.md`(저장 줄, 합계 실패, 미확인 수, 400·409), `construction/u3-hierarchy-people/nfr-design/reliability-design.md`, `infrastructure-specification.md`, U2 `infrastructure-design/monitoring-design.md`.
>
> U1·U2처럼 수집기·경보 시스템·대시보드 서버는 없다. 보는 곳은 터미널 로그, 화면(대시보드·사람 화면·설정의 조직 지정), API 응답, GitHub Actions 결과다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 미분류 프로젝트 수 | `/dashboard`의 `unassignedProjectCount`, 대시보드 카드 | 시연 데모에서 정해진 값(sandbox 1개) | 조직 매핑 정확도 |
| 미확인 클론 수 / 그중 봇 | `/people`의 `meta.unresolvedClones`·`unresolvedBots`, 사람 화면 머리 | 데모에서 의도한 값(BR18.8 표) | 결정자 연결 정확도 |
| 조직 합계 검사 | `directory-invariant-failed` 줄 | 0줄 | 합계가 맞지 않으면 숫자를 믿을 수 없음 (NFR6.28) |
| 저장 횟수 | `org-assignment-saved`·`people-mapping-saved` 줄 | 정보용 | 관리자 작업 흔적(수만) |
| 응답 시간 | 성능 시험 | NFR1.23~NFR1.27(캐시 있음/없음) | 화면 반응 |
| 개인 정보 로그 | 개인 정보 시험 | 0건 | NFR2.17 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 합계 불일치 | `directory-invariant-failed` | 오류 | 터미널 error 한 줄 (화면은 그대로) |
| 구역 파일 복구 | 깨진 U3 구역 파일 이름 바꿈 | 경고 | U2 `settings-recovered` 줄 + 화면 복구 알림 |
| 데모 매핑표 깨짐 | `meta.demoMappingBroken` | 경고 | 사람 화면 알림 |
| 동시 저장 / 모드 전환 중 저장 | 409 | 정보 | 화면 문장 + [새로 고침], 로그 debug 한 줄 |
| CI 실패 | U1 그대로 | 오류 | GitHub 알림 메일 |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| 시연 규모 대시보드 표시 | 3초 이내 | 끝-끝 시험 한 번마다 |
| 설계 한계 규모 `/dashboard`·`/intents`·`/search` (캐시 있음) | 200ms 이내 | 성능 시험 한 번마다 |

가용성 비율 목표는 두지 않는다(로컬 앱).

## Logs & Tracing

- **로그**: U1 pino 그대로. 새 줄 `org-assignment-saved`, `org-assignment-removed`, `people-mapping-saved`(info, 수만), `directory-invariant-failed`(error). 공용 요청 줄·500 줄은 모든 경로에서 `route`(경로 틀)를 남긴다. 이름·이메일·cloneId·프로젝트 키는 어디에도 남지 않는다.
- **모으기·추적·대시보드**: U1·U2 그대로 없음. 앱의 대시보드와 사람 화면이 이 단위의 운영 화면이다.

## Assumptions & Open Questions

None.
