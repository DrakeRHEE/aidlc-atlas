## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-10T13:32:15Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C43 — DeltaChip·EmptyState props (U22) | 이 단위가 visual-kit `index.ts`에서 `DeltaChip`·`deltaDisplay` 값 재내보내기를 뺐다(`src/web/app-shell/visual/index.ts` 25~30행, 타입만 남음). C43은 U22 소유 공유 부품이고 소비자에 U28이 있는데, 계약 요약 C43에는 "칩은 `DeltaChip.tsx`를 직접 가져와야 지연 묶음 `delta-chip`이 유지된다"는 가져오기 경로 규칙이 없다. 코드 요약 Assumptions에만 적혀 있어, U28이 계약만 보고 칩을 쓰면 이 제약을 모른다. 재추가는 `check-bundle-chip.test.ts`(94~106행)가 막아 주지만 그 이유는 계약에서 보이지 않는다. | C43 항목에 "DeltaChip·deltaDisplay 값은 `index.ts`로 내보내지 않으며 소비 화면은 `DeltaChip.tsx`/`delta-format.ts`를 직접 가져온다(지연 묶음 `delta-chip` 유지, U25)"는 한 줄을 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u25-report-chips/nfr-design/performance-design.md > 1절 캐시 항목 설명(16행) | 설계 문서에는 `prevLastWeek`를 "시작 < 비교 시점인 실행, 발생 < 비교 시점인 이벤트"로 거른다고 적혀 있다. 코드(`value-metrics/index.ts` computeAll의 `beforeInstant(..., prevEnd)`, `prevEnd` = 현재 창 첫 주 시작)는 비교 마지막 주의 끝을 기준으로 거른다. 코드 쪽이 맞다. 같은 캐시 키 동안 비교 시점이 `now`와 함께 움직이기 때문이며, `hero-delta-route.test.ts`의 캐시 맞음 재계산 시험이 이를 확인한다. 하지만 설계 문서가 틀린 기준을 그대로 담고 있어, 다음 사람이 문서대로 "고치면" 캐시 맞음 답과 새 계산 답이 어긋나는 결함이 생긴다. | performance-design.md 1절의 거르기 기준을 "비교 마지막 주의 끝(현재 창 첫 주 시작) 이전"으로 고치고, 그렇게 하는 이유(비교 시점이 같은 키 동안 움직임)를 한 문장 덧붙인다. 지금처럼 Build and Test 요약으로 미뤄도 되지만, 설계 문서 자체도 고쳐야 한다. | New |
| R-03 | Minor | tests/u12-dashboard-hero/server/hero-scale.test.ts > 세 시간 시험(29·50·64행) | 히어로 계산이 비교 창을 한 번 더 계산하면서 기존 8주 시간 시험의 실측이 크게 늘었다. 캐시 없는 계산은 108 → 223ms(한도 500ms), 캐시 라우트는 10.1 → 35.7ms(한도 200ms)다(code-summary.md 3절). 설계는 캐시 맞음 경로에 "이번 주 입력 한 벌 정도"만 더해진다고 어림했는데(performance-design.md 21행) 실측은 약 3.5배다. 새 16주 시험은 perf 프로젝트(`fileParallelism: false`)로 갔지만 기존 `hero-scale.test.ts`는 여전히 바쁜 server 풀에서 돈다. 한도 안이고 CI는 2배이므로 지금 막을 일은 아니다. 다만 흔들림 여유가 줄었다는 사실을 요청자가 알고 승인하는 편이 좋다. | 승인 판단만 하면 된다. 이 시험이 GitHub Actions에서 흔들리면 팀 규칙대로 한도를 그대로 두고 측정을 안정시킨다. 예를 들어 이 시험을 perf 프로젝트로 옮긴다. 이 처리 방침을 Build and Test 요약에 적어 둔다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine sensor-traceability --stage code-generation --output-path .../u25-report-chips/code-generation/traceability.json` | PASS: `{"pass":true,"gaps":[],"orphans":[],...,"findings_count":0}` | 추적표 빈칸·고아·잘못된 대상이 없다. |
| `npx vitest run --project server tests/u25-report-chips` | PASS: 8파일 56 통과 | 코드 요약 4절 기록(8파일 56)과 같다. |
| `npx vitest run --project web tests/u25-report-chips` | PASS: 3파일 16 통과 | 코드 요약 4절 기록(3파일 16)과 같다. |
| `npm run lint` | PASS: eslint 통과, "All matched files use Prettier code style!" | ESLint 시계 금지 목록에 새 순수 파일 2개가 더해진 상태에서도 통과했다. |
| `npm run typecheck` | PASS: 세 tsconfig 모두 오류 없음 | `index.ts` 재내보내기를 뺀 뒤에도 그 경로로 칩 값을 가져오는 곳이 남아 있지 않다(grep으로 `TrendLine.tsx`·`HeroDeltaChip.tsx`만 `DeltaChip.tsx`를 직접 가져오는 것도 확인). |
| `source-manifest.json`과 `git status` 대조 | 일치 | 바뀌거나 새로 생긴 소스·시험 파일이 모두 매니페스트에 있다. |

`npm run verify`와 e2e는 지시에 따라 다시 돌리지 않았다. 아래 내용은 코드 요약 기록(verify 종료 코드 0, 단위·통합 2,153 통과, e2e 156 통과, 진입 묶음 708,281B로 몫 708,650B 안)에 근거한다.

**확인한 내용(지적 없음)**: 서버의 비교 창 계산(`comparisonInstant`의 서머타임 틈·중복 처리와 현재 창 시작 − 1ms 경계, 두 번째 `cost.weekly()`를 스냅샷 일치 검사에 넣은 것, 캐시 키 불변)은 BR231.1·231.6과 맞다. 비율은 pp·비용은 상대 %이고, 현재 값이 null이면 delta를 생략한다(BR231.2·231.3). 계약 선택 필드 3개는 필수 목록을 바꾸지 않았고, `value-metrics.ts → value-insights.ts`는 `import type`만 써서 순환이 없다. 보고 결정표(`periodDeltaToDelta`)의 판정 순서는 BR233.2와 같다(isNew → 같음 → change). 히어로 칩은 `lazy`+`Suspense`+카드별 오류 경계로 칩만 떨어지게 했고, `valueAside`는 값이 있을 때만 넘긴다. CSS 줄 높이 36px는 숫자의 고정 줄 높이(visual-kit.css 235행)와 같아서 글꼴이 28→24→20으로 줄어도 값 줄 높이가 늘지 않는다. 새 색 참조가 없다는 점은 `static-check.test.ts`가 지킨다. 기존 시험 기대값을 옮긴 내역(5절)은 단언 수 전후와 이유가 모두 적혀 있다.

### Summary

서버 비교 창 계산, 계약 확장, 지연 칩 분리, 보고 결정표는 설계·계약과 맞고, 검증 도구 다섯 개가 모두 통과했다. 남은 것은 Minor 세 건이다. 계약 C43에 칩 가져오기 경로 규칙이 빠져 있고, performance-design.md의 거르기 기준 문장이 실제 코드와 다르며, 기존 히어로 시간 시험의 여유가 줄었다. 모두 승인을 막을 사유는 아니다.

**Verdict:** READY
