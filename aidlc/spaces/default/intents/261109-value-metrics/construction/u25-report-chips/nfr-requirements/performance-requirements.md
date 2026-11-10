# 성능 요구 — u25-report-chips

> 입력: `construction/u25-report-chips/functional-design/{functional-spec,rules}.md`(BR231.1·231.6, BR233, BR234), `inception/requirements-analysis/requirements.md`(NFR1·NFR6), codekb `technology-stack.md`, 실측(2026-11-10 `tests/u12-dashboard-hero/server/hero-scale.test.ts` — 2,000 인텐트·4만 실행·10만 이벤트: 캐시 없음 계산 중앙값 108ms, 라우트 131.5ms, 캐시 라우트 10.1ms, 2,000 대 200 인텐트 비 10.46).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR1.251 | 히어로 응답에 비교 창 계산(BR231.1)이 더해져도 **기존 U12 한도 그대로**: 캐시 없는 계산 500ms·라우트 1초(NFR1.21), 캐시 라우트 200ms(NFR1.22), 2,000 대 200 인텐트 계산 시간 비 12배 이하(NFR1.27), GitHub Actions는 설계 문서의 2배 여유만. 기대값: 캐시 없는 계산 약 2배(약 220ms), 캐시 라우트는 비교 창의 마지막 주를 매 요청 다시 계산하므로 약간 증가. **측정 데이터(NFR 검토 R-01)**: 기존 규모 세계(`tests/u12-dashboard-hero/fixtures/hero-world.ts`)는 지금 창 8주 안에만 기록이 있어 비교 창이 비므로, **16주에 걸쳐 설계 규모 전체(2,000 인텐트·4만 실행·10만 이벤트 — NFR1의 시연 규모는 데이터 모드 전체의 크기)가 두 창에 나뉘어 들어간 세계**에서 같은 네 한도를 **따로 잰다**(NFR 설계 검토로 정정 — 처음 문장 "두 창 각각에 설계 규모"는 데이터 전체 4,000 인텐트 세계라 NFR1 밖이었다; 가장 붐비는 현재 창은 기존 8주 세계가 계속 잰다) — 기존 세 시험과 그 단언(`[40_000, 100_000]` 포함)은 그대로 두고 더하는 시험으로(단언 수 유지). 한도를 넘으면 한도를 바꾸지 않고 캐시 분할·측정 안정화(team.md)로 고치거나 요청자에게 묻는다 | NFR1, U12 NFR1.21·1.22·1.27, BR231.6, NFR 검토 R-01 | 기존 `hero-scale.test.ts` 세 시험 녹색 + 16주 세계의 새 시간 시험 네 한도 녹색 + 코드 요약에 전후 실측 |
| NFR1.252 | 대시보드의 요청 수 불변 — 히어로는 지금처럼 데이터 버전당 `/metrics/hero` 1회이고, **web-u8 히어로 부품은** C40(`/value/insights`)을 부르지 않는다(Q1 A — 대시보드의 U24 부품은 원래대로 C40을 부른다). 보고 요약 탭도 `/reports/trend` 1회 그대로 | NFR1, Q1 A, 기존 BR89.4, NFR 검토 R-04 | web-u8 HeroSlot의 jsdom 화면 시험에서 `/value/insights` 요청 0회 + 기존 히어로 요청 시험(데이터 버전당 1회) |
| NFR1.253 | 보고 추이 응답의 서버 계산은 늘지 않는다 — 좋은 방향은 상수 표 조회뿐(BR232.1) | NFR1 | 기존 `charts-scale.test.ts` 녹색 |
| NFR6.251 | 모든 입력에서 던지지 않는다: delta 없음·모양 틀림·모르는 state/unit/goodDirection·NaN·Infinity·분모 0·사람 시간 0·비용 기록 없음 → 칩 없음·중립색·상대 %·기존 문구로 떨어진다(BR231.2·231.3, BR233.2, BR234.1·234.3, BR235.4) | NFR6 | 순수 파일 단위 시험(경계 입력 전수) |

## Assumptions & Open Questions

- [assumption] 2,000 대 200 비(지금 10.46, 한도 12)는 두 창 모두 선형이라 크게 달라지지 않을 것으로 본다 — NFR 설계가 캐시 분할과 16주 세계의 모양을 정하고 코드 생성이 그 세계에서 실측한다.
