## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-12T23:30:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | tests/u30-shared-helpers/server/stable.test.ts "returns the same value object of a first-attempt answer" (S10) | 이 시험의 `store.id` 변경은 헬퍼가 볼 수 없는 지역 객체라, 헬퍼가 값을 돌려주기 전에 다시 비교하도록 바뀌어도 이 시험은 실패하지 않는다. 시험 이름이 약속하는 "헬퍼는 반환 직전에 다시 읽지 않는다"를 증명하지 못한다. 실제로 이를 막는 것은 `withStableSnapshot.length === 2`와 Proxy 시험(인자·정책 읽기 제한)이다. | 이 시험을 "값을 그대로 돌려주고 한 번만 시도한다"로 이름을 바로잡거나 `queueMicrotask` 부분을 지운다. S10의 근거는 인자 수·Proxy 시험이라고 코드 요약에 적는다. | New |
| R-02 | Minor | tests/u30-shared-helpers (19곳 이동 시험 범위), 특히 src/server/u3-hierarchy-people/cache.ts 3곳, src/server/u4-decisions-time/index.ts `view`, src/server/u9-traceability/index.ts `view`·`list`의 abort 재시도, u10 `InsightsRetryError` | 19곳 가운데 자리별 `exhausted` 오류의 모양과 u9의 "중지 오류면 `return RETRY`"를 직접 겨냥한 시험은 이동 전에도 후에도 없다(`kept changing while`, `TraceRetryError`, `InsightsRetryError`가 `tests/`에 0건). 새 헬퍼 시험은 헬퍼만 보므로 이 자리들의 보존은 `git diff -w` 읽기에만 기댄다. 이번 검토에서 diff로 19곳 모두 비교~return 구간의 글자, `continue`→`return RETRY`, 몸통 끝 `return RETRY`, `exhausted` 오류가 옛 것과 같음을 확인했다. 코드 요약도 u4의 공백(F-2)만 적었다. | 코드 요약 F-2를 u3 3곳·u4·u9 abort 재시도·u10까지 넓혀 "직접 시험 없음"으로 적고 deferred-backlog에 올린다. 단언을 더하려면 이 단위 밖에서 별도 작업으로 한다. | New |
| R-03 | Minor | src/web/app-shell/LazyPlace.tsx 불러오는 중 `<Box aria-live="polite">`; code-summary.md F-1 | F-1의 설명은 맞다. Cloudscape `Box`는 `getBaseProps`(`id`·`className`·`data-*`만 통과)를 거치고 `aria-*`는 `nativeAttributes`로만 DOM에 닿는다(node_modules/@cloudscape-design/components/internal/base-component/index.js, box/internal.js). 따라서 U13 쌍둥이에서 이어받은 `aria-live`는 처음부터 DOM에 없었고, 접근성 안내가 약속한 불러오는 중 알림이 화면 읽기 프로그램에 전달되지 않는다. 동작 보존(FR8.3)을 위해 그대로 둔 판단은 타당하다. 다만 코드 주석(LazyPlace.tsx 머리말)과 lazy-place.test.tsx 머리말이 여전히 "aria-live polite"라고 적어 읽는 사람을 오도한다. | 두 머리말 주석을 "속성은 Box가 걸러 DOM에 닿지 않는다(F-1)"로 고치고, `nativeAttributes={{ 'aria-live': 'polite' }}`로 고치는 일을 요청자 결정과 함께 deferred-backlog에 올린다. | New |
| R-04 | Minor | 진입 묶음 +161B (Node 22 기준 708,993B, 한도 709,610B, 여유 617B); code-summary.md 2.1절, nfr-design/logical-components.md 4절 | 코드 요약의 원인 설명은 타당하다. 이번 verify의 `check-bundle`이 manifest 정적 도달에 청크 모듈이 없다고 확인했고(`ok - not reached statically`), 두 청크는 각각 158B·195B(N22) 줄었다. 설계의 −67B 추정이 틀린 까닭은 차트 훅 사본 둘이 지연 청크에 있다가 진입의 `useResource` 하나로 옮겨 오는 것을 셈에 넣지 않아서다. 진입 안에서 더 줄일 확실한 곳은 보이지 않는다(`errorName`, share 표, `ApiAbortedError` 분기는 모두 동작에 필요하다). 다만 CI 여유 617B는 팀 규칙의 1,000B 기준보다 작아, 뒤 단위(U32·U33·U35·U36·U43)의 진입 몫이 사실상 그만큼뿐이다. 계획은 이 경우의 대응으로 한도를 올리지 않고 요청자에게 알리라고 했고, 코드 요약이 그렇게 적었다. | 요청자가 이 게이트에서 617B를 알고 승인하도록 한다. 다음 단위부터 진입에 코드를 더하는 단위는 CI 숫자로 사전에 몫을 정하거나 지연 청크로 뺀다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u30-shared-helpers` | 2파일 15개 통과 | 코드 요약의 15개와 일치한다. |
| `npx vitest run --project web tests/u30-shared-helpers` | 2파일 24개 통과 | 코드 요약의 24개와 일치한다. |
| `npx vitest run --coverage tests/u30-shared-helpers` | 4파일 39개 통과. 실패는 전체 줄 80% 기준뿐(5.64%). `stable.ts` 줄 100%, `use-resource.ts` 줄 100%, `LazyPlace.tsx` 줄 100%·분기 75%(31행 `'unknown'` 갈래) | 단위 한정 실행이라 전체 기준 실패는 예상된 것이다. 새 파일 셋 모두 경로 목표 95%를 넘는다. |
| `npm run verify` (Construction Verification Command) | 종료 코드 0. 단위·통합 362파일 2,242개 통과(전체 줄 96.98%), e2e 161개 통과, 묶음 검사 통과(진입 708,412B 로컬 Node 26, 한도 709,610B; 금지 문자열 0건) | 통과. 기준선 2,203 + 새 39 = 2,242로 맞아 시험이 빠지지 않았다. |
| `aidlc engine sensor-traceability --stage code-generation` | `pass: true`, gaps·orphans·invalid_targets 모두 빈 목록 | OK 대상 20개는 실제 파일이다(src·tests·vitest.config.ts). BR305.1은 뒤 단위 규칙이라 N/A로 이유가 적혀 있다. |
| 수동 검토 | 19곳 모두 `git diff -w`로 확인 | 비교~return 구간에 await가 없고 `continue`가 `return RETRY`로 바뀌었다. u3 3곳·u6 `view`는 몸통 끝 `return RETRY`가 더해졌다. `exhausted` 오류는 옛 것과 같다. 시도 안에서 던진 오류(u9 404, u4 등)는 `catch` 없이 그대로 올라간다. u9의 abort 재시도와 u7의 로그 이동(내용 동일, ms는 마이크로태스크 1~2 hop만큼 늘 수 있음)도 이전과 같다. 지운 `MAX_ATTEMPTS`의 남은 참조는 없다. |
| 단언 수 | 기준선 표 24개 파일 전/후 같음. 기대값을 바꾼 것은 `vitest-config.test.ts`의 48→51 하나뿐이다 | 단언이 줄지 않았다. `PATH_TARGETS` 3곳 추가와 짝이 맞다. |
| `useResource` 대조(functional-spec 3절) | 일치 | share는 `NEVER_ABORTED` 신호로 공유 promise를 중지하지 않고, 실패하면 Map에서 지우며, 상한 200이고, 옛 키 답은 `state.key !== fullKey`로 숨긴다. `failureLog`가 없으면 콘솔 호출 0건이고, 중지·`ApiAbortedError`는 조용하다. U4·U6의 load는 신호를 받지 않으므로 동작이 같다. |
| `LazyPlace` 대조 | 일치 | 경계 클래스·Suspense·시도마다 새 `lazy(load)`·[다시 시도]가 쌍둥이와 같다. `import()` 경로는 `LazyCostCharts.tsx`·`ReportChartsSlot.tsx`에 남아 청크 이름이 그대로다(verify의 청크 경로 목록에서 `cost-charts`·`report-charts` 확인). |

### Summary

19곳의 이동은 검토한 모든 구간에서 동작이 옛 루프와 같고, 새 헬퍼·훅·지연 자리는 기능 명세와 보안 설계에 맞으며, `npm run verify`(2,242개 단위·통합, 161개 e2e, 묶음 검사)가 통과했다. 남은 것은 Minor 넷이다. S10 시험이 실패할 수 없는 모양이라는 점, 일부 자리의 오류 모양이 이동 전후 모두 직접 시험이 없다는 점, `aria-live` 주석 정정, 그리고 진입 여유가 617B로 줄어 뒤 단위의 몫을 압박한다는 점이다. 이 가운데 요청자가 게이트에서 꼭 알아야 할 것은 마지막이다.
