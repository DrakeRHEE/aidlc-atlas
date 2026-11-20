<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T17:00:00Z — 질문은 두지 않았다. 남은 결정(진입 몫, 새 청크)은 NFR 요구 Q1 A·Q2 A에서 끝났고, 나머지는 지금 코드와 선례(U44 `use-briefing.ts` 폴링, U43 `glossary` 청크, U33 perf 파일)에서 바로 나온다.
- 2026-11-19T17:00:00Z — 보고 절 머리는 h2다. 보고 영역의 '기간 요약'이 `Box variant="h2"`이고 표 머리가 h3이라 같은 높이에 둔다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T17:00:00Z — 기능 설계 BR454.1은 콜백을 자리 문맥에 싣는다고 했지만, `SlotProps.context`가 글자 값만 받는 형이라 `SlotProps`의 선택 필드 `onSection`으로 바꿨다(ADR-U45-1). BR454.1에 변경 줄을 달았다.
- 2026-11-19T17:00:00Z — `BriefingDiff`에 `pseudonymsKept?`를 더했다. 카드가 '사람 N'을 스스로 판정하지 않게 하려는 것이다. entities.md에 변경 줄을 달았다.
- 2026-11-19T17:00:00Z — 자문 검토는 READY였고 Minor 9건을 모두 반영했다. `load`를 언어에만 묶고 폴링 의존에 보이는 답을 넣음, 다시 읽기 때 같은 언어의 직전 값 유지, 서명에 시간대, `reports.ts`는 이미 있는 파일, `diffFor()` 한 `try`와 `DiffEntry` 형, U8 → U3 `useSlot` 새 가져오기, NFR2.43 OK, `briefing-diff` 후속의 vite·check-bundle 할 일, 줄 상한 24와 근거 id 정규식 `^f-[1-9]\d{0,3}$`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T17:00:00Z — 보고 절 청크가 실패한 상태의 PDF·PNG에는 LazyPlace의 [다시 시도] 단추가 찍힌다. 빼려면 U8 그림 찍기에 거르개를 더해야 해서 두었다. 문구도 U44 조직 줄처럼 지금 u11 지연 문구 셋('특이점을 불러오는 중' 등)을 그대로 쓴다. 진입 몫을 아끼기 위해서다.
- 2026-11-19T17:00:00Z — 판정 넷의 글자를 `report-messages.ts`에 따로 둔다. `briefing-messages.ts`를 가져오면 `briefing` 청크가 보고 경로에 든다. 두 파일의 글자가 같음을 문구 쌍 시험이 단언한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T17:00:00Z — 코드 생성 첫 단계에서 잴 것: 진입 기준(Node 22·24), 보고 영역 높이(1440·900px), `ExpandableSection`이 진입에 있는지, U8을 다루는 가져오기 시험이 허용 목록 방식인지.
- 2026-11-19T17:00:00Z — 검토가 team.md Testing Posture의 'perf 6파일'이 옛 숫자라고 짚었다(지금 10파일). 인텐트 끝의 learnings에서 고친다.
