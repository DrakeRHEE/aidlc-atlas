# 성능 요구 — u27-feed-graph

> 입력: `construction/u27-feed-graph/functional-design/{functional-spec,rules}.md`(W1·W2·BR251~252), `inception/requirements-analysis/requirements.md`(NFR1), codekb `technology-stack.md`(기존 렌더 체계).

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR1.271 | 묶음 계산은 이벤트 목록 1회 훑기(선형)의 순수 함수 — 묶음 키는 **(kind, stage, unit, personKey)**(BR251.1; frontend-components의 낡은 세-키 표기가 아니라 이 규칙을 따른다 — NFR 검토 R-07). 기존 useMemo 체계 안에서 한 번 계산하고, **useMemo 의존에 필터(종류·사람·범위·단계 선택)를 넣지 않는다 — 필터를 바꿔도 묶음을 다시 계산하지 않는다**(NFR 검토 R-03). 서버 재호출 없음 | NFR1, W1·BR251.1 | 코드 검토 + 단위 시험(필터 변경 시 재계산 없음) |
| NFR1.272 | 라벨 가시성 계산은 경계 수에 선형(탐욕 1패스)이고, 줌·이동 때 기존 applyRange 재계산 경로에 올라탄다 — 새 측정 루프·실측 DOM 측정 없음(추정 박스). applyRange **안**에 넣으면 아래 시간 측정 구간에 들어간다는 점을 코드 계획이 반영한다 | NFR1, W2 | 코드 검토 + 단위 시험 |
| NFR1.273 | 기존 성능 한도 불변 — 화면 전환 1초, 피드 200행 페이지, 그리고 **`tests/u11-intent-detail/server/graph-perf.test.ts`의 applyRange 중앙값 한도(로컬 30ms·CI 60ms)를 그대로 지킨다**(NFR 검토 R-03 — 라벨 계산이 이 측정 구간에 들어가는 위치 선택과 함께). 이 단위는 새 perf 시험을 더하지 않고 기존 스위트가 그대로 통과한다 | NFR1, team.md | graph-perf 포함 기존 스위트 녹색(`npm run verify`) |
| NFR6.271 | 두 순수 계산(묶음·라벨 가시성)은 빈 목록·값 없는 키(personKey·unit null)·경계 0개에서도 던지지 않고 정의된 결과(빈 출력)로 떨어진다 | NFR6, FD W1·W2 | 단위 시험(경계 입력) |

## Assumptions & Open Questions

- 없음.
