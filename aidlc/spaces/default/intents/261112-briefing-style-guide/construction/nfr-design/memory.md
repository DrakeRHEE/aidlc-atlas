<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:12:00Z — [unit u30-shared-helpers] 종류가 library라 security-design·logical-components·traceability만 만들었다. 성능(NFR1.301)·묶음(NFR8.301)·시험(NFR6.301·9.301) 설계는 logical-components 3~5절에 함께 적었다. 물을 것이 없어 질문 파일은 두지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T13:12:00Z — [unit u30-shared-helpers] 진입 묶음 영향을 직전 빌드(`6efaec8` dist)에서 흉내 내 쟀다. 쌍둥이 제거 −109B, 훅 합치기 약 +42B, 합계 약 −67B(gzip)다. 실제 코드가 아니라 ±150B 오차가 있다고 적었다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:15:00Z — [unit u30-shared-helpers] 검토(READY, Major 1·Minor 5)를 코드 계획으로 넘긴다. (R-01 Major) S10·S11은 "값을 돌려준 뒤 다시 비교·await 없음"을 입증하지 못한다. 그래서 다음 셋으로 바꾼다. 헬퍼 시그니처에 저장소·id가 없다는 것을 설계 규칙으로 둔다. V1·V2 자리(u4·u5·u6·u8·u8-value·u10)마다 "비교부터 return까지 await 없음" 구간이 그대로인지 코드 요약 표에서 확인한다. 헬퍼 때문에 마이크로태스크 hop이 늘어나는 것과 u4 `view()` 호출자에 영향이 없다는 근거를 적는다. (R-02) share 표 시험은 같은 실제 키로 다시 마운트해서 실패 항목이 지워졌는지 확인하고, 201번째 키 시험을 따로 둔다. (R-03) snapshot·app-shell 전용 ESLint 블록은 없다. S6은 세 파일과 금지 목록을 적은 정적 시험 하나로 확정한다. (R-04) `for (let attempt`는 20곳이다. `u6-governance/catalog/store.ts:208`의 id 뽑기는 대상이 아니다. FD 합계는 원래 19였다. U7 `demo-featured` 로그는 루프 안에 있으니, 헬퍼 호출 뒤로 옮기되 내용은 그대로 둔다. (R-05) 얇은 위임 바이트를 추정에 넣는다. 대응 2번은 효과가 없으므로 빼고 바로 요청자에게 묻는다. 추정 CI 여유가 약 830B라 Node 22 재측정은 필수다. (R-06) U4·U6 load는 signal을 받지 않는 채로 둔다. 그래서 중지는 없고 답 무시만 지금과 같다. 신호를 넘기도록 바꾸지 않는다고 코드 계획에 적는다.
