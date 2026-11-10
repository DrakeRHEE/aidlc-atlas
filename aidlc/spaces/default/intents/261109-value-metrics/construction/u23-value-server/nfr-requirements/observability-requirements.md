# 관측 요구 — u23-value-server

> 입력: `construction/u23-value-server/functional-design/{functional-spec,rules}.md`(BR217.2~217.3), `inception/requirements-analysis/requirements.md`(NFR2 로그 규칙), `inception/practices-discovery/team-practices.md`(운영 단계 없음), codekb `architecture.md`(기존 요청 로그는 라우트 틀만).

이 앱은 로컬 실행만 하고 운영 단계(배포·관측·사고 대응)를 두지 않는다(team.md Deployment) — 지표 수집기·대시보드·알림은 범위 밖이다. 관측 요구는 **기존 로그 체계 안에서의 최소 확인 가능성**이다.

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.235 | 새 두 경로의 요청 로그는 기존 방식 그대로 — 라우트 틀·상태 코드·소요 시간만 남기고 질의 값·응답 수치·사람 이름은 남기지 않는다 | NFR2, BR217.3 | 로그 문자열 시험(개인정보·원문 없음) |
| NFR2.236 | 기준선 저장 실패·검증 거절은 이유 코드로 로그에 남는다(값 자체는 남기지 않음) — 왜 거절됐는지 추적 가능 | NFR2, 기존 500 로그 규칙(이름·코드만) | 단위 시험 |
| NFR6.237 | 읽는 중 오류(409)와 404는 기존 오류 모양으로 응답되고 코드가 구분된다 — 화면이 안내를 가를 수 있다 | NFR6, 계약 C40 | 통합 시험 |
| NFR6.238 | 응답 봉투의 기존 메타(스냅샷 id·읽은 시각·부분 여부)가 그대로 실린다 — 어느 스냅샷의 숫자인지 화면·사람이 확인할 수 있다 | 기존 `{ data, meta }` 규약 | 통합 시험(필드 존재) |

## SLI·SLO

운영 환경이 없어 SLO를 두지 않는다. 성능 한도(NFR1.231~236)가 그 역할을 하며 `npm run verify`의 perf·memory 시험이 매 단위에서 확인한다.

## Assumptions & Open Questions

- 없음.
