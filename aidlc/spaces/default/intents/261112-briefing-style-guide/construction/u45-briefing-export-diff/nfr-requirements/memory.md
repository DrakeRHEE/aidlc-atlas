<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T16:30:00Z — 요청자 Q1 A(진입 몫 +500B, 판정선 705,473B), Q2 A(보고 절은 새 지연 청크 `briefing-report`, 4,096B). 조직 묶음에 사람 사실이 없으므로(U44 Q3 A), 실제 모드 파일에 이름이 들어가는 것은 라벨·사라진 안건 글자에 이름이 있을 때뿐이다. 따로 안내 문구는 두지 않는다. 보고 절이 내보내기 전에 화면에 그대로 보이기 때문이다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T16:30:00Z — 자문 검토가 NOT-READY였다(Major 4·Minor 5). Guard Policy off라 판정 뒤 모두 반영했고 다시 검토하지 않았다. 기능 설계 BR451.2(`useBriefing`의 1초 다시 조회)는 NFR1.454의 자기 폴링으로 바뀌어 변경 줄을 달았다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T16:30:00Z — 직전 찾기에 색인을 두지 않고 200개를 한 번 훑는다. 색인은 캐시 형식과 되돌리기를 건드리고, 최악 세계도 20ms 안으로 어림되기 때문이다. 직전 묶음의 가명표는 LRU를 갱신하지 않고 읽는다. 오래된 묶음이 LRU 400을 차지하지 않게 하려는 것이다. 대신 밀려나면 사라진 안건에 '사람 N'과 안내 줄이 남는다.
- 2026-11-19T16:30:00Z — `briefing` 경로는 어림 상단이 16,395B로 한도를 11B 넘을 수 있다. 넘으면 사라진 안건 펼침을 `briefing-diff` 청크로 뗀다. 진입은 상단 +550B로 판정선을 50B 넘을 수 있다. 넘으면 절 붙이기 도우미를 하나로 줄이고, 그래도 넘으면 묻는다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T16:30:00Z — 코드 생성 첫 단계에서 샘플 모드 `u8-report-area` 높이를 1440·900px로 잰다. 절 최악 높이와 합쳐 7,200px를 넘으면 멈추고 묻는다(안: 화면 절에서 특이점·다음 결정을 개수 한 줄로).
