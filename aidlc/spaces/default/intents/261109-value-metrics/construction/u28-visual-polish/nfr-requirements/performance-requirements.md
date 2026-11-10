# 성능 요구 — u28-visual-polish

> 입력: `construction/u28-visual-polish/functional-design/{functional-spec,rules}.md`(BR262·BR263.3), `inception/requirements-analysis/requirements.md`(NFR1·NFR6), codekb `technology-stack.md`.

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR1.281 | 기존 화면 한도 불변(대시보드 첫 표시 3초·화면 이동 1초). 새 요청 없음 — 비용 색·빈 상태는 이미 받은 응답만 쓴다. 빈 상태 지연 묶음 `empty-states`는 빈 상태가 처음 그려질 때만 적재되고, 그 전에는 지금 빈 문구가 그대로 보여 화면이 기다리지 않는다 | NFR1, BR263.3 | 기존 perf·e2e 스위트 녹색 + 화면 시험(묶음 적재 전 대체 문구) |
| NFR6.281 | 던지지 않는다: 빈 상태 묶음 적재 실패 → **빈 상태 자리마다 오류 경계**가 받아 그 자리만 지금 문구 한 줄(그 자리에 있던 행동 버튼 포함 — 인텐트 목록 [필터 지우기]는 대체 줄에서도 지금처럼 동작)로 남기고 화면의 나머지는 그대로(재시도 없음 — 다음 마운트에 다시 적재, U25 칩 선례; NFR 검토), 모르는 자리 id → 대체 문구, 에이전트 순위 9위 이후·금액 없는 줄 → 중립색, 색 목록에 없는 값 → 기존 중립 폴백 | NFR6, BR262.1·263.3, NFR 검토 | 단위 시험(경계 입력) + 묶음 실패 흉내 화면 시험(대체 줄·행동 버튼 동작·다른 요소 생존) |

## Assumptions & Open Questions

- 없음.
