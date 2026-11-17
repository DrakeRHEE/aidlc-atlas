<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T13:20:00Z — [unit u43-space-status-glossary] 요청자 답은 Q1~Q3 모두 A다.
  - Q1: 막힘은 진행 중 인텐트에 승인 대기·단계 머묾 특이점이 medium 이상인 것이다.
  - Q2: 용어는 지표 여섯이다.
  - Q3: 모든 스페이스를 급한 순으로 보인다.
  - 카드 위치는 계약 C59(`dashboard.team-status`, 대시보드 맨 아래)가 이미 정해서 묻지 않았다. 동점 순서도 U32 `compareAnomalies`를 그대로 쓴다.
- 2026-11-17T13:20:00Z — [unit u43-space-status-glossary] 근거 줄의 termId는 캐시에 저장하지 않는다. 응답 때 `source`로 정한다. 그래서 캐시 항목 판은 그대로 2이고, 사실 묶음 판만 3으로 올린다(사실에 termId가 실려 해시가 바뀜).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T13:50:00Z — [unit u43-space-status-glossary] 자문 검토는 READY였다(Major 1·Minor 8). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (Major) 대시보드 히어로 지렛대 줄은 `aria-hidden` 말줄임 보조 줄이라 단추를 두지 않는다. 지렛대 풀이는 인텐트 상세 KPI 칸 라벨에 둔다.
  - Minor:
    - 접근 이름은 부르는 쪽의 `name`이고, 단추는 `labelId` 밖에 둔다. 불러오는 중·실패 틀에는 단추가 없다.
    - Popover는 `triggerType="custom"` + inline-icon 단추다.
    - 근거 줄 단추는 출처 이름 옆에 둔다. waitHours → human-turn은 단위가 어긋나 뺐다.
    - 카드 링크는 직접 인코딩한다.
    - `other` 인텐트 특이점은 목록과 같게 둔다.
    - 상태 수는 스냅샷 메모에 둔다.
    - 표지는 표 객체 안의 값으로 둔다.
    - 이름 비교는 코드 단위로 한다.
    - termId는 JSON 훑기 표에 더하고, 판 3의 다시 만들기 비용을 적었다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T13:20:00Z — [unit u43-space-status-glossary] 용어 여섯 가운데 trace-rate·automation-rate는 사실 묶음에 대응하는 사실이 없다. 화면에만 풀이가 붙는다. 사실 묶음의 `u9.trace.*`는 요구 추적이라 결정 추적률과 뜻이 다르다. 그래서 잇지 않았다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T13:20:00Z — [unit u43-space-status-glossary] 풀이 글자가 실제 계산과 맞는지는 Build and Test 캡처 점검 때 요청자가 본다. NFR 설계로 넘기는 것은 넷이다. 진입 몫(+400B), `glossary` 청크 한도, 응답 시간, 히어로 높이 고정 틀 확인이다.
