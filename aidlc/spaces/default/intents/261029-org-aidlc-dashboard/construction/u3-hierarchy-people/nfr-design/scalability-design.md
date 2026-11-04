# 확장 설계 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-requirements/scalability-requirements.md`(NFR1.30~NFR1.33), `performance-design.md`, U2 `nfr-design/scalability-design.md`(NFR1.16, NFR1.19).

| 요구 | 설계 |
|---|---|
| NFR1.30 설계 한계 규모 | 모든 계산이 대상 수에 비례(O(n))하고 캐시가 결과를 한 벌만 든다. 성능 시험이 이 규모의 합성 스냅샷으로 돈다 |
| NFR1.31 색인 메모리 50MB | 색인은 스냅샷의 글자를 다시 만들지 않고 참조한다. 새로 만드는 것은 정규화한 검색 글자(대상당 하나)와 `Map` 몇 개뿐이다. 캐시 칸이 둘이라 이전 결과는 바로 수거된다. 확인: `tests/u3-hierarchy-people/server/memory/directory.memory.test.ts`를 `memory` 시험 프로젝트(`--expose-gc`)에 넣고(`vitest.config.ts`의 include를 넓힘, logical-components.md) `global.gc()` 뒤 세 번 재서 최소값 |
| NFR1.32 매핑표 2MB | 매핑표는 압축 없는 JSON. 사람 500·연결 2,000·봇 200이면 약 300KB로 추정되어 상한 안이다. 저장 처리기는 `bodyLimit` 2MB로 막는다 |
| NFR1.33 화면 목록 | 인텐트 20개씩(U1), 사람·미확인 클론 50개씩은 서버가 `page`로 나눠 준다(`/people?page=&unresolvedPage=`). 검색은 종류별 5개 |
| NFR1.16·NFR1.19 (U2) | U3은 파일을 읽지 않으므로 스레드 풀·rss에 더하는 것은 위 색인뿐이다 |

## Assumptions & Open Questions

None.
