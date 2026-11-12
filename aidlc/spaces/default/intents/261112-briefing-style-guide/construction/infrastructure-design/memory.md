<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:16:00Z — [unit u30-shared-helpers] 종류가 library라 cicd-pipeline·traceability만 만들었다. CI 설정은 바꾸지 않고 지금 파이프라인 위에서 확인 단계만 정했다. 물을 것이 없어 질문 파일은 두지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T13:16:00Z — [unit u30-shared-helpers] 로컬에 Node 22가 없어 Node 22 측정은 `npx -y node@22 scripts/check-bundle.mjs`로 한다. 프로젝트 의존과 lockfile은 그대로다. 코드 계획에 명령으로 적어 승인받는다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:18:00Z — [unit u30-shared-helpers] 검토(READY, Minor 3)를 코드 계획으로 넘긴다. (R-01) NFR2.303의 근거는 린트가 아니라 정적 시험 S6(`npm test`)이다. (R-02) 기준선은 `grep -o 'expect(' <파일> | wc -l`로 센다. 대상 시험 파일 목록은 코드 계획에 둔다. 센 표는 코드를 고치기 전에 코드 계획에 적는다. e2e 161개는 이번 기준선에서 다시 잰다. (R-03) 되돌리기는 그 단위의 `CI fixes:` 커밋도 함께 하고, 기록의 상태 표시도 고친다. "후" 측정 전에 `npm run build`를 한다. Node 22 재측정은 근삿값이고 판정은 CI 숫자다.
- 2026-11-13T00:55:00Z — [unit u37-style-foundation] 검토(READY, Minor 4)를 코드 계획으로 넘긴다.
  - (1) `decision-graph`의 vite 청크 그룹과 `CHART_CHUNKS` 등록(시작 한도 30,720B)은 "그래프 분리 측정"보다 먼저, 또는 같은 단계에서 한다. 그래야 경로 바이트와 정적 도달 검사가 그 시점에 돈다.
  - (2) 단계 표에 `demo:audit:check` 행(바뀌지 않음 확인)을 넣는다.
  - (3) 판정 기준을 숫자로 적는다.
    - 대비·ΔE 지표는 색 시험이 고정하는 숫자로 적는다.
    - 진입 알림은 "Node 22 실측 > 709,393B면 기록, > 709,610B면 멈추고 묻는다"로 적는다.
    - CI 실패는 GitHub 기본 알림에 기대고, 실제 확인은 `gh run watch`로 한다.
  - (4) 공유 자원에 다음을 더해 적는다. 진입 몫, 공용 설정 파일(`CHART_CHUNKS`·`ENTRY_FORBIDDEN_TEXTS`·`PATH_TARGETS`), `decision-graph` 한도를 조이는 단위(U40, 실측 뒤)다. "두 파일"은 `semantic-colors.css`·`theme-values.ts`라고 이름으로 적는다.
