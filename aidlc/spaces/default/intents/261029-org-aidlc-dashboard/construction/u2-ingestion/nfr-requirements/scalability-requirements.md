# 확장 요구 — U2 수집 완성

> 입력: `inception/requirements-analysis/requirements.md`(NFR1 시연 규모), `performance-requirements.md`, `construction/u2-ingestion/functional-design/rules.md`(BR10, BR12.3), U1 `scalability-requirements.md`(로컬 단일 사용자).

로컬 단일 사용자 앱이다. 여러 사용자·서버 여러 대는 범위 밖이다(deferred-backlog.md "사내 AWS 웹앱 전환").

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.16 | 메모리 | 감사 기록 항목 20,000개 + 커서 + 합성 Git 이력을 읽은 뒤 Node 프로세스 메모리(rss) 500MB 이하. 이 목표는 읽기가 끝난 뒤의 값이다. Git 동기화 중의 최대 메모리는 받은 바이트 상한 200MB와 기대치(NFR6.22)로 따로 다룬다 | 통합 시험: NFR1.10·NFR1.20 합성 기록을 읽은 뒤 `process.memoryUsage().rss` |
| NFR1.17 | 출처 수 | 출처 수에 상한은 없다. 20개는 경고선이다: 21번째부터 등록은 되지만 설정 화면에 "출처가 많아 다시 읽기가 느려질 수 있습니다"를 보인다(시연 규모 10개의 두 배) | 시험: 21번째 등록이 201이고 경고가 보임 |
| NFR1.18 | Git 동기화 | 동시에 최대 3개(BR12.3). 나머지는 줄 선다 | 시험: 가짜 서버 5개에서 동시 요청 수 최대 3 |
| NFR1.19 | 파일 읽기 동시성 | U1과 같이 출처당 동시 읽기 2개, 스레드 풀 16 | U1 시험 유지 |

## Assumptions & Open Questions

None.
