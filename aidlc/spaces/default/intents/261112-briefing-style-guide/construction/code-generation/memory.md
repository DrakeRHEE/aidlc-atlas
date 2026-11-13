<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] 이름이 같은 내보내기(`useSlotLoad`·`useGovernanceLoad`·`useChartRequest`)는 한 줄 위임으로 남겼다. 그래서 부르는 쪽 7개 파일은 고치지 않았다. U4 `sharedRequest` 내보내기는 쓰는 곳이 없어 훅 안으로 옮겼다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-13T02:05:00Z — [unit u37-style-foundation] 개발 에이전트가 스스로 밝힌 편차가 넷이다.
  - **아이콘 자리.** ButtonDropdown의 `iconName`은 아이콘만 있는 변형에만 붙는다. 그래서 설정 버튼은 버튼 안에 `Icon name="settings"`를 두었다. 상단 시연 버튼도 HTML 버튼이라 `Icon`을 두었다.
  - **TraceTree 들여쓰기.** `calc(var(--atlas-space-l) * n)`으로 바꿨다. 값은 같다.
  - **계획 밖 기존 시험 10개 파일의 기대값을 고쳤다.** 단언 수는 유지했다.
  - **작업 규칙 위반 둘.** `node -e`로 편집 한 번, verify 출력을 파일로 보낸 것 한 번이다. 앞의 것은 diff로 확인했고, 뒤의 파일은 지웠다.
- 2026-11-13T02:05:00Z — [unit u37-style-foundation] 실측 임시 도구 `test-results/u37-palette/`를 Playwright가 지웠다. 기준선 e2e가 `test-results/`를 비우기 때문이다. 색 값은 시험 안에서 다시 쟀다. 이후 임시 도구는 `test-results/` 밖의 git 무시 폴더에 둔다.
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] u6 파일은 V1(1136행)과 V3(view·catalogView)를 한 번에 옮긴 뒤 시험을 돌렸다. 계획은 이 둘을 따로 적었다. 같은 파일이라 결과는 같다.
- 2026-11-13T05:30:00Z — [unit u32-anomalies] 계획 밖 편차가 다섯 생겼다(code-summary 2절). (1) 판정이 지적 처분 전부를 받는다. (2) U28 빈 상태에 12번째 자리 `anomalies.none`을 더했다. (3) 비용 특이점은 인텐트 대상이다. (4) readState는 작업공간 출처의 읽기 실패만 센다. (5) 화면 세부: 링크 대상, Cloudscape 배지 색, ariaLabel, 119자+…. 검토(READY)는 다섯 모두 승인된 요구를 바꾸지 않았다고 봤다. 검토 Minor 2(낡은 U28 시험 이름)는 판정 뒤에 고쳤다(단언 수 그대로).
- 2026-11-13T08:30:00Z — [unit u38-shared-components] 계획 밖 편차가 아홉 생겼다(code-summary 2절). 측정 2의 순서, 인텐트 상세 머리 위치, 문서 표 머리 문구, 스파크라인 `focusable`(보고 추세 줄의 axe aria-hidden-focus), 조직 탐색 트리 제목 h2, 출처 글자 괄호, `numberColumn`, u18 e2e 라벨 규칙, 진입 구간 규칙 적용이다. 검토는 READY였다. 덧붙인 기록 다섯은 code-summary 5-1절에 있다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-13T02:05:00Z — [unit u37-style-foundation] 의사결정 그래프를 지연 청크로 빼서 진입이 줄었다. Node 22 기준 708,993B → 701,788B(−7,205B)이고, 여유는 617B → 7,822B다. `decision-graph` 경로는 9,289B(한도 30,720B)다. 뒤 단위의 진입 몫이 넉넉해졌다. 내보내기 경로는 render.ts가 theme-values.ts를 가져오면서 약 1.8KB 늘었다(132.7KB/150KB).
- 2026-11-12T14:05:00Z — [unit u30-shared-helpers] 진입 묶음이 Node 22 기준 +161B(708,993B)가 되어 CI 여유가 617B만 남았다. 설계 추정 −67B는 차트 훅이 이미 진입에 있다고 잘못 보았다. 실제로 그 훅은 두 지연 청크 안에 있었다. 지금은 공용 훅이 진입에 있고, 두 청크는 각각 158B·195B 줄었다. 뒤 단위(U32 이후)는 진입에 새로 들어가는 코드를 617B 안에 맞추거나 지연 청크로 빼야 한다.
- 2026-11-13T05:30:00Z — [unit u32-anomalies] 심각도 배지는 의미 색 표에 새 의미를 더하지 않고 Cloudscape 자체 색을 썼다. 새 의미를 더하면 U28·U37 색 시험의 기대값이 바뀌기 때문이다. 진입 증가는 +243B(Node 22)로 몫 600B 안이다.
- 2026-11-13T08:30:00Z — [unit u38-shared-components] 진입이 +2,759B(Node 22)로 목표 +2,500B를 넘었다. 구간 규칙의 두 절약 수단은 쓸 것이 없었다. +3,500B 안이라 진행했고, 여유는 4,820B 남았다. 뒤 단위(U33~U36, U39~U46)의 몫이 줄었으니, 다음 화면 단위부터 진입 몫을 더 작게 잡는다.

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
- 2026-11-13T02:20:00Z — [unit u37-style-foundation] 검토(READY, Minor 6)를 이렇게 처리한다.
  - 매니페스트 누락(e2e 명세 7개)은 고쳤다(Guard Policy off).
  - **판정 함수의 빈틈**은 지금 저장소에 해당 코드가 없어 통과한다. 다음 단위가 쓸 수 있는 길이라 deferred-backlog 후보로 둔다.
    - CSS: `grid-gap`·`scroll-margin`, 이름 색·hwb·oklch, `--u<n>-*` 정의 값, `font`의 다른 var
    - 인라인: 식 값, `as CSSProperties`, 함수가 돌려주는 style, 인라인 motion
    - 거짓 양성: `url(#abcd)`
  - **verify 흔들림.** 검토자가 돌린 verify에서 U15 perf 시험(200개 플러그인 재읽기 209.8ms > 200ms)이 한 번 실패했다. 따로 돌리면 175.2ms다. 여유가 12%라 흔들린다. 체크포인트 verify가 다시 실패하면 팀 규칙대로 한도를 올리지 않고 측정을 안정시키는 별도 수정으로 다룬다.
  - **화면 변화.** TraceTree 행 세로 여백이 2 → 4px로 바뀌었다(BR372.3). 상단 막대의 설정·시연 아이콘 색·간격은 Build and Test 캡처에서 확인한다.
  - **문서 숫자.** NFR 문서의 16.623·23.012는 올림이고, 시험은 내림 값(16.622·23.011)을 쓴다.
  - **줄 높이 토큰.** 정의했지만 아직 쓰는 곳이 없다. deferred-backlog 후보다.
- 2026-11-13T05:30:00Z — [unit u32-anomalies] 검토(READY, Minor 5)에서 남은 것은 다음과 같다. (1) traceability AC1.3.2는 Deferred이고 target이 문장이다. U33 FD가 실제 경로를 채운다. (3) perf 판정 비율(7.7ms/13.8ms, 한도 2.5)은 CI 배수가 없어 흔들릴 수 있다. 흔들리면 한도를 올리지 않고 측정 횟수를 늘리거나 묶어서 잰다. 첫 CI 값을 확인한다. (4) `scope.ts` `ownerOf`는 인텐트 폴더 자체를 가리키는 읽기 문제(경로 길이 5)를 스페이스 전체 partial로 본다. 보수적인 쪽이라 이후 단위에서 한 줄로 고친다. (5) `service.ts` `waitingStagesOf`는 단계 이름만 본다. 단위 실행이 여럿인 단계에서는 모두 결정 대기가 될 수 있다. 실제 기록에서 나오는지 U43(팀 상황)에서 확인한다.
- 2026-11-13T08:30:00Z — [unit u38-shared-components] Build and Test 캡처 때 요청자에게 확인한다. (1) 게이지 막대 대비 2.63:1(라이트)을 둘지. (2) 특이점·거버넌스 심각도 배지를 두 무게 밖에 둘지. (3) 보고 추세 줄 스파크라인의 키보드 점 보기를 예외로 둘지. 상세 화면 셋은 데이터 전에 h1이 없다. 이것은 이전 동작이고 BR381.2의 예외다.
