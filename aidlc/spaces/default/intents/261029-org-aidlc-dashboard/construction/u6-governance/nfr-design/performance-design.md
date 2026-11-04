# 성능 설계 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-requirements/`performance-requirements.md(NFR1.52~NFR1.56), scalability-requirements.md(NFR1.57~NFR1.59), `logical-components.md`, U4·U5 `performance-design.md`.

| 요구 | 설계 |
|---|---|
| NFR1.52 `/plugin-status` | 첫 요청에 전체 판정(프로젝트 × 항목 × 하니스)을 한 번 하고 결과를 상태 코드 `Uint8Array`(상태)·`Uint8Array`(이유)·작은 보조 Map(이 컴퓨터·출처마다 다름·맞은 pluginKey)으로 캐시한다. 판정은 프로젝트마다 대표 클론의 enabled/disabled/설치 목록을 정규화한 Set으로 한 번 만들고, 항목마다 ID → 이름 순으로 Set 조회(O(1)). 요청은 고른 쪽의 50행만 짧은 키 객체로 직렬화 |
| NFR1.53 카탈로그 읽기·쓰기 | 읽기는 `catalog/store.ts`의 모드별 메모리 거울(처음 한 번 `readParsedSection`으로 채우고 저장 성공 때만 바꿈, U3 `mapping-store`와 같은 방식) — 요청마다 파일을 읽지 않고, 캐시 열쇠의 updatedAt도 거울에서. 쓰기는 검사(항목 500 × 칸 상한, 겹침은 정규화 이름 Set) + `updateSection` 한 번(파일 2MB 이하) |
| NFR1.54 버전·문서 | 버전 분포·프로젝트 버전·문서 목록은 판정 캐시와 같은 열쇠로 미리 색인(스페이스 → 문서, 인텐트 UUID → intentKey Map). 인텐트 추정은 요청 때 그 워크스페이스 이력(30개 이하)을 이진 탐색 없이 한 번 훑기 |
| NFR1.55 화면 1초 | 탭마다 요청 하나. 적용 현황은 쪽 하나(50행)만 받아 그림. 열이 많으면 Cloudscape `Table`의 가로 스크롤 + 머리 고정 + 항목 이름 거르기(화면 안 거르기) |
| NFR1.56 칸이 늦게 와도 됨 | C13 칸 구성 요소가 따로 불러온다(U4 `use-load`와 같은 무시 깃발 방식, U6 안에 둠). 프로젝트 상세의 켜짐 수는 `/plugin-status?projectKey=`(한 행), 버전은 `/projects/{key}/versions`, 인텐트 상세는 `/intents/{key}/version`·`/documents?intentKey=` |

## Assumptions & Open Questions

None.
