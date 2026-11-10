## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-11
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/app-shell/empty-states/LazyEmptyState.tsx > lazyEmptyState (useState(null) + useEffect load()) | 이펙트로 적재하는 방식이라, 묶음이 이미 받아져 있어도 빈 상태가 마운트될 때마다 첫 그림은 대체 줄이고 이펙트가 끝난 뒤에야 EmptyStateKit으로 바뀝니다. 탭 이동·필터 변경으로 빈 상태가 다시 나타날 때마다 줄 -> 부품 교체(높이 변화 가능)가 한 번씩 보입니다. 편차 사유(렌더가 멈추면 U21 폭 판정이 두 번 도는 문제)는 타당하고 코드 요약 2절 1에도 정직하게 적혀 있으나, 이 부작용은 적혀 있지 않습니다. | 모듈 수준에 "이미 받은 부품" 캐시 변수를 두고 `useState` 초기값을 그 캐시로 시작해 두 번째 마운트부터는 동기로 부품을 그리게 하세요. 또는 현재 동작을 의도된 한계로 코드 요약에 한 줄 적어 두세요. 차단 사항은 아닙니다. | New |
| R-02 | Minor | tests/u28-visual-polish/web/lazy-empty-state.test.tsx > "tries again on the next mount after a failure" | 시험은 가짜 적재기로 "실패 뒤 다음 마운트에서 다시 시도"를 확인합니다. 실제 브라우저의 `import()`는 같은 주소의 실패를 문서 수명 동안 기억하는 구현이 있어, 실제 청크 실패 뒤 재방문 재시도가 항상 성공한다고 보장되지 않습니다(e2e는 차단된 청크가 대체 줄을 유지하는 것만 확인). 또한 언마운트 뒤 상태 갱신 없음과 StrictMode 이중 이펙트는 `active` 플래그로 처리되지만 시험이 없습니다. | 코드 요약에 "재시도 보장은 적재기 수준이며 브라우저의 실패 캐시는 보장 밖"이라고 한 줄 적고, 언마운트 직후 resolve해도 경고·오류가 없다는 단언 하나를 더하세요. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/performance-design.md > section 1 (useState(() => lazy(load)) + Suspense) | 구현은 설계의 지연 적재 방식과 다른데(이펙트 + state), 설계 문서는 그대로입니다. 코드 요약에는 편차로 기록되어 있으나 설계 문서를 읽는 사람은 Suspense 방식으로 오해할 수 있습니다. 지켜야 할 동작(적재 전·실패 시 대체 줄, 자리별 오류 경계, 재시도 버튼 없음, import() 경로 하나)은 코드와 시험에서 모두 확인했습니다. | Build and Test 또는 기록 정리 때 설계 문서 해당 절에 "코드 생성에서 이펙트 방식으로 바뀜(U21 shell-width 때문)" 주석을 더하세요. | New |
| R-04 | Minor | tests/u4-decisions-time/web/search-slots.test.tsx > "says '조건에 맞는 의사결정이 없습니다' for an empty result" | 기대값을 `u4-search-empty` 전체 글자 비교에서 `empty-state-title` 비교로 옮겼습니다. 단언 수는 1로 같고 이유도 기록됐으나, 새 한 줄 설명(`decisions.search.description`)은 이 시험에서 확인하지 않습니다(다른 시험이 문구 표를 덮음). | 같은 시험에 `empty-state-description` 단언을 하나 더해 raise 방향으로 맞추면 좋습니다(선택). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u28-visual-polish` | 6 파일 / 29 통과 | 코드 요약 값과 일치. 색 (a)~(e), 자리 표, 문구 표, 묶음 검사 모두 통과 |
| `npx vitest run --project web tests/u28-visual-polish tests/u21-polish-spread/web/shell-width.test.tsx` | 3 파일 / 14 통과 | 수정하지 않은 U21 shell-width 시험이 그대로 통과 -> 편차의 근거와 해소가 확인됨 |
| U10·U13·U14·U3·U4 단위 한정 묶음(8 파일) | 59 통과 | 기대값을 옮긴 기존 시험이 새 코드에서 통과 |
| `npm run build` (up to date) + `node scripts/check-bundle.mjs` | 진입 709,213B (전체 한도 709,610B), `empty-states` 1,936B (한도 4,096B), 진입에서 정적 도달 없음("ok - not reached statically") | 코드 요약 실측과 일치. U25가 덜 쓴 369B 사용은 코드 요약 2절 8과 traceability의 NFR10.241에 기록됨 |
| 소스 확인 | `visual/index.ts`는 `EmptyStateKit`을 타입만 재내보냄, `LazyEmptyState`는 `import type`만 사용, `EmptyStateKit` 값 참조는 `EmptyStates.tsx`뿐, `dangerouslySetInnerHTML` 없음 | 진입에서 부품·자리 표·문구 표로 가는 정적 경로 없음 |
| 매니페스트 대비 git status | 수정·신규 파일이 `source-manifest.json`과 일치. 프로젝트 안 스크래치 파일 없음(`.DS_Store`·`aidlc/.aidlc-subagent-inflight`는 이 단위 산출물이 아님) | 기록 완전 |
| Playwright e2e, `npm run verify` | 실행하지 않음(지시에 따라 verify 제외, e2e는 시간상 생략) | 개발자 보고(161 e2e 통과)는 독립 확인하지 못함. e2e 명세는 읽어 `watchProblems`, `channel: 'chromium'`, axe, 부품 출현 뒤 측정을 쓰는 것을 확인 |

### Summary

색 값(설치된 테마와 같은 8토큰, NFR3.282 순서, 세 의미 가족·모델 9색 불변), ΔE 도우미(외부 기준 표본으로 고정), 비용 쪽별 색 규칙, 열한 자리의 문구와 test id 유지, 묶음 분리(진입에서 정적 도달 없음)가 모두 설계와 맞고 단위 시험이 통과합니다. 이펙트 기반 지연 적재 편차는 근거가 확인되고 정직하게 기록되었으며 NFR6.281의 동작을 보존합니다. 남은 것은 재마운트 때 대체 줄이 잠깐 보이는 점 등 차단 사항이 아닌 Minor 4건뿐이므로 READY입니다.
