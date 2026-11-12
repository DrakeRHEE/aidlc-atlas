<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] 이름이 같은 내보내기(`useSlotLoad`·`useGovernanceLoad`·`useChartRequest`)는 한 줄 위임으로 남겼다. 그래서 부르는 쪽 7개 파일은 고치지 않았다. U4 `sharedRequest` 내보내기는 쓰는 곳이 없어 훅 안으로 옮겼다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] u6 파일은 V1(1136행)과 V3(view·catalogView)를 한 번에 옮긴 뒤 시험을 돌렸다. 계획은 이 둘을 따로 적었다. 같은 파일이라 결과는 같다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] 진입 묶음이 Node 22 기준 +161B(708,993B)가 되어 CI 여유가 617B만 남았다. 설계 추정 −67B는 차트 훅이 이미 진입에 있다고 잘못 보았다. 실제로 그 훅은 두 지연 청크 안에 있었다. 지금은 공용 훅이 진입에 있고, 두 청크는 각각 158B·195B 줄었다. 뒤 단위(U32 이후)는 진입에 새로 들어가는 코드를 617B 안에 맞추거나 지연 청크로 빼야 한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] F-1: 지연 자리의 `aria-live="polite"`가 DOM에 그려지지 않는다. Cloudscape `Box`가 `data-*`·`id`·`className`만 넘기기 때문이고, U13 쌍둥이 때부터 그랬다. 고칠지(`nativeAttributes`)는 요청자가 정한다. deferred-backlog 후보다. U38(공용 부품 규격)이나 Build and Test의 접근성 확인에서 다시 볼 만하다.
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] F-2: u4 `DecisionIndex.view`의 몸통 안 경쟁을 직접 겨냥한 시험이 없다. 지금은 헬퍼 시험과 다른 단위의 경쟁 시험이 간접으로 덮는다.
- 2026-11-12T14:25:00Z — [unit u30-shared-helpers] 검토(READY, Minor 4)는 뒤로 넘긴다. 같은 내용이 deferred-backlog 후보이고, LazyPlace를 다음에 건드리는 단위(U36·U38)가 함께 고친다.
  - R-01: `stable.test.ts` S10 시험은 실패할 수 없는 모양이다. 이름을 "값을 그대로 돌려주고 한 번만 시도"로 바로잡는다. 실제 방어는 인자 수 시험과 Proxy 시험이다.
  - R-02: 다음 자리는 이동 전후 모두 직접 시험이 없다. 보존은 diff로 확인했다.
    - u3 3곳, u4, u10의 `exhausted` 오류 모양
    - u9의 "중지 오류면 RETRY"
  - R-03: `LazyPlace.tsx`·`lazy-place.test.tsx` 머리말의 "aria-live polite" 문구를 F-1에 맞게 바로잡는다.
  - R-04: 진입 여유 617B를 요청자에게 알렸다. 뒤 단위는 CI 숫자로 미리 몫을 정한다.
