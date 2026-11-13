# 관측 요구 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/functional-design/functional-spec.md`, `security-requirements.md`(NFR2.324 로그 내용), 기존 서버 로그 방식(이벤트 이름 + 수·ms, 예: `report-retry-exhausted`, `demo-featured`), 확정 팀 관행(Deployment — 운영 환경·관측 단계 없음).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.328 | 서버는 판정 한 번마다 로그 한 줄을 남긴다. 이벤트는 `anomalies-computed`이고 { intents, items, high, ms, readState }다. 이름·수·시간만 있고 기록 글자는 없다. 같은 스냅샷의 warm 요청은 남기지 않는다. | 로그 감시 시험 |
| NFR2.329 | 재시도가 다 떨어지면 `anomalies-retry-exhausted` 한 줄(시도 수)을 남긴다. 고정 시각을 대신 쓰면 `anomalies-asof-fallback` 한 줄을 남긴다. | 로그 감시 시험 |
| NFR2.330 | 화면 요청 실패는 콘솔에 정해진 이름 `u11-anomalies-failed`와 오류 이름만 남긴다(U30 useResource failureLog). | 화면 시험(콘솔 인자 두 개) |

## 메모

운영 환경이 없어 지표 수집·알림·대시보드는 없다(팀 관행 Deployment). 위 로그가 로컬 진단의 전부다.
