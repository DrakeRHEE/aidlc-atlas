# 확장 요구 — U3 계층과 사람

> 입력: `inception/requirements-analysis/requirements.md`(NFR1 시연 규모), `performance-requirements.md`(설계 한계 규모), `construction/u3-hierarchy-people/functional-design/rules.md`(BR18.6, BR21.1, BR22.1), U2 `scalability-requirements.md`(NFR1.16~NFR1.19).

로컬 단일 사용자 앱이다. 여러 사용자·서버 여러 대는 범위 밖이다(deferred-backlog.md "사내 AWS 웹앱 전환").

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.30 | 설계 한계 규모 | 프로젝트 200, 팀 600, 인텐트 2,000, 클론 2,000, 사람 500에서 NFR1.23~NFR1.27 목표를 지킨다(시연 규모의 약 20배) | 성능 시험이 이 규모의 합성 기록을 씀 |
| NFR1.31 | 메모리 | 설계 한계 규모에서 계층·사람 색인이 더하는 메모리 50MB 이하(U2 NFR1.16의 500MB 안) | 메모리 시험(U2 `memory` 시험 프로젝트, `--expose-gc`): `global.gc()`로 강제 수집한 뒤 색인 전후 `heapUsed` 차이, 세 번 재서 최소값으로 판정 |
| NFR1.32 | 매핑표 크기 | 사람 500명·클론 연결 2,000개·봇 덮어쓰기 200개를 담아도 2MB 이하(NFR2.16 상한 안) | 시험: 그 크기의 매핑표 저장·읽기 |
| NFR1.33 | 화면 목록 | 인텐트 목록은 20개씩(U1), 사람 목록·미확인 클론 목록은 50개씩 쪽 나눔, 검색 결과는 종류별 5개 | 화면 시험 |

## Assumptions & Open Questions

None.
