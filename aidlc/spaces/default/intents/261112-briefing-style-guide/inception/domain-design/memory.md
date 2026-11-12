<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T11:38:13Z — 스타일·견고성·헬퍼는 기존 구성 요소 변경이라 묻지 않고, 새 구성 요소의 경계 넷(폴더, 나누기, 저장, 캐시 키)만 물었다. 화면 전달(자리 등록), 가명표 위치, 용어집 위치, 헬퍼 위치는 선례가 분명해 가정으로 두고 ADR-006·007·009에 적었다.
- 2026-11-12T11:38:13Z — YAML 목록에는 기존 구성 요소 중 이번 변경을 받거나 새 구성 요소가 부르는 것만 넣고, 의존도 이번 변경과 관계있는 것만 적었다(직전 인텐트 선례). 대칭·비순환을 손으로 확인했다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T11:38:13Z — 요청서의 캐시 키(snapshotId + 해시)에서 snapshotId를 뺐다(Q4 A). 요구사항 FR3.5가 정한 대로 그 사실과 이유를 ADR-005에 적었고 FD에도 옮겨야 한다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T11:38:13Z — AnomalyApiReader를 BriefingScreens 안 파일인데도 목록에 따로 적었다. 브리핑 꺼짐에서도 쓰이는 특이점 소비 경로를 구분하려는 것이다. Units Generation이 같은 단위에 묶을 수 있다고 적었다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T11:38:13Z — 고정 샘플 브리핑 파일을 서버가 읽는 방식(fs 경계 안에서)은 FD·Units Generation이 정해야 한다. u7의 demo-guide.json 읽기 방식을 먼저 확인할 것.
