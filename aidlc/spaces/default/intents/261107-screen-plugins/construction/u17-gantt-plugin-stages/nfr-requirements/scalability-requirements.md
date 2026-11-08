# 확장 요구사항 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `functional-design/`, performance-requirements(NFR1.171·NFR1.173), `inception/requirements-analysis/requirements.md`(NFR1 시연 규모).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.175 | 규모: 한 인텐트의 단계 실행 500개(지난 성능 시험 규모)와 **귀속 있는 계획된 행 200개**에서 NFR1.171 한도를 지킨다. `buildGanttRows`는 노드가 아니라 귀속 목록을 입력으로 받으므로 노드 수가 아니라 **계획된 행 수**가 그 함수의 비용이다(검토 R-3). 200은 코드의 상한이 아니라 **시연 규모 가정**이다 — 실제 상한은 노드 수가 아니라 단계 그래프 바이트(2 MiB, `MAX_STAGE_GRAPH_BYTES`)이고, 응답 쪽은 NFR1.177이 체크리스트·실행 슬러그로 한정해 묶는다(검토 R-2) | 기존 `gantt-perf.test.ts`에 계획된 행 200개를 더한 케이스(같은 한도) |
| NFR1.176 | 묶음 수는 최대 6개(다섯 + "기타")로 **입력 규모와 무관**하다 — 낯선 페이즈 값이 많아도 묶음이 늘지 않는다(Q2 A) | `buildGanttRows` 시험(낯선 페이즈 여러 값 → 묶음 6개 이하) |

## Assumptions & Open Questions

- [assumption] 노드 200개는 상한 확인용이고 시간 목표는 500 실행 기준 하나다(노드 수가 아니라 행 수가 비용을 지배한다).
