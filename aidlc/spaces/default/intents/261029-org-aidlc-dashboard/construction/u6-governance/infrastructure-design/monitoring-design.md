# 모니터링 설계 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-design/`(observability-design.md, reliability-design.md), `infrastructure-specification.md`, U5 `infrastructure-design/monitoring-design.md`.
>
> 수집기·경보 시스템·대시보드 서버는 없다. 보는 곳은 터미널 로그, 플러그인 화면 머리 줄, API 응답, U2 상단 '복구한 설정' 안내, GitHub Actions 결과다.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| 적용 현황 만들기 시간 | `plugin-status-slow`·`-built` 줄의 `ms` | 500ms 넘으면 warn | `/plugin-status` 캐시 없음 1초(NFR1.52) |
| 카탈로그 쓰기 결과 | `catalog-saved` 줄의 `status` | 409·400 비율은 정보, 500은 0 | 동시 수정·검사·쓰기 실패 감지 |
| 확인 불가 칸 | `meta.unknownByReason` | 데모: '하니스 폴더 없음' 2프로젝트만 | 설정 형식 변화 감지 |
| 빠진 카탈로그 항목 | `meta.droppedEntries` | 0 | 손으로 고친 파일 감지 |
| 응답 시간 | 성능 시험 | `/plugin-status` 300ms·1초, 카탈로그 읽기 100ms·쓰기 300ms, 버전·문서 100ms·500ms (CI 2배 여유) | 화면 반응 |
| 판정 커버리지 | Vitest 커버리지 | `src/server/u6-governance/rules/**` 줄 95% 이상 | NFR9.13 |
| U6 메모리 | `governance.memory.test.ts` | 30MB 이하 | NFR1.58 |
| 카탈로그 파일 크기 | `store.test.ts`(한글 최대 500개) | 2MB 이하 | NFR1.59 |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| 느린 적용 현황 | 500ms 초과 | 경고 | 터미널 warn |
| 카탈로그 쓰기 실패 | 500 | 오류 | 터미널 error + 화면 오류 알림 |
| 카탈로그 구역 깨짐 | U2 `recovered()`에 catalog 구역 | 정보 | U2 상단 '복구한 설정' 안내 |
| 빠진 항목·확인 불가 | 0보다 큼 | 정보 | 플러그인 화면 머리 줄 |
| CI 실패 | U1 그대로(경로별 커버리지 기준 포함) | 오류 | GitHub 알림 메일 |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| 시연 규모 플러그인·사내 문서 화면 표시 | 1초 이내 | 끝-끝 시험 한 번마다 |
| 설계 한계 규모 `/plugin-status` 캐시 있음 | 300ms 이내 | 성능 시험 한 번마다(CI 2배 여유) |

가용성 비율 목표는 두지 않는다(로컬 앱).

## Logs & Tracing

- **로그**: U1 pino 그대로. 새 줄 `catalog-saved`(info), `plugin-status-built`(debug), `plugin-status-slow`(warn) — 수·시간·결과 코드만(NFR2.36). 카탈로그 내용·설정 값·사람 정보는 남지 않는다.
- **모으기·추적·대시보드**: 없음. 플러그인 화면 머리 줄이 이 단위의 운영 화면이다.

## Assumptions & Open Questions

None.
