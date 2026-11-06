## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/app-shell/visual/RelativeTime.tsx > `show()` (place는 `getBoundingClientRect()` 값을 한 번만 저장), 툴팁 `position: fixed` | 툴팁 위치를 열 때 한 번만 계산한다. 툴팁이 열린 채 페이지가 스크롤되거나 창 크기가 바뀌면 칸과 떨어져 화면에 남는다(Esc·포커스 이동·마우스 이탈 전까지). 또 `left`를 화면 너비로 제한하지 않아 오른쪽 끝 칸에서는 툴팁이 화면 밖으로 나갈 수 있다. WCAG 1.4.13의 닫기·머물기·가리키기는 지켜진다. | 스크롤·리사이즈 때 닫거나 위치를 다시 계산하고, `left`를 `window.innerWidth - 툴팁 폭`으로 제한한다. 아니면 이 한계를 code-summary에 적는다. | New |
| R-02 | Minor | src/web/app-shell/visual/visual-kit.css > `/* ... tooltip on document.body. */` 주석 | 주석이 "document.body의 툴팁"이라고 적혀 있지만 실제 구현은 칸 바로 옆에 그리는 `position: fixed`다(포털 없음). | 주석을 실제 구현에 맞게 고친다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/functional-design/rules.md > BR99.1 (expandToViewport), BR102.1 (D 개수 순서); nfr-design/performance-design.md 3절 (툴팁 포털) | 코드가 설계 세 곳과 다르다(설정 메뉴는 expandToViewport를 쓰지 않고, D 개수는 배지 뒤에 두고, 툴팁은 포털을 쓰지 않는다). 세 가지 모두 code-summary에 이유(axe `region` 위반, C25 props 불변)와 함께 적혀 있고 끝-끝이 결과를 확인하므로 받아들일 만하다. 다만 설계 문서가 그대로면 다음 단위가 옛 규칙을 근거로 삼을 수 있다. | 설계 문서에 실제 구현을 반영하는 짧은 정정 메모를 달거나, 이 세 편차가 승인 기록임을 게이트에서 남긴다. | New |
| R-04 | Minor | src/web/u1-walking-skeleton/IntentDetailHeader.tsx:15 (`../u3-hierarchy-people/ProgressCell.tsx` 가져오기) | U1이 U3를 가져오는 새 방향이다. U3는 이미 U1의 format·scope·StatusLabel을 가져오므로 단위 사이에 양방향 의존이 생긴다. 파일 수준 순환은 없다(`ProgressCell`·`list-model`·`api`는 U1을 가져오지 않음을 확인). | 지금은 받아들인다. 진행률 훅·셀을 앱 틀이나 공용 위치로 옮기는 일을 다음 정리 후보로 기록한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/code-generation/code-summary.md > "추적 목록의 시각(BR101.2)" | "계획 Step 16에 U9 파일이 없어 안 했다"고 적었지만, 실제로는 `src/web/u9-traceability/`에 시각 필드·고정 ko-KR 형식이 없다(`startedAt`·`toLocale`·`DateTimeFormat` 검색 결과 없음). 사유가 부정확하다. | 사유를 "추적 목록에 표시하는 시각이 없어 해당 없음"으로 고친다. 코드 변경은 필요 없다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/code-generation/code-summary.md > 시험 표, tests/u10-visual-kit/web/avatar-skeleton.test.tsx | 기존 시험 변경이 "값만"이라고 하지만 미확인 아바타의 기대 이니셜이 'P'에서 '?'로 바뀌었다(BR104.1에 근거). 단언 수는 같고 새 규칙에 근거한 변경이라 team.md Q5를 어기지 않는다. 다만 Skeleton 단언은 Spinner 존재에서 막대 3개로 바뀌었다. | 코드 요약에 이미 이유가 있으므로 조치 없음. 게이트에서 의도된 의미 변경으로 확인한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u14-polish-fixes tests/u10-visual-kit tests/u2-ingestion/web` (이 검토에서 직접 실행) | 37 파일, 206개 통과. 규모 측정: 첫 요청 2.4ms, key 50개 중앙값 0.3ms, 틱 다시 그리기 29.3ms | code-summary의 수치와 일치한다. 한도(200ms, 50ms, 50ms) 안이다. |
| 전체 `npm run verify`, Playwright 전체, 묶음 크기 검사 | 이 검토에서는 실행하지 않았다(code-summary 기록: verify 통과 250초, 끝-끝 92개, 묶음 +4,760B ≤ 5,000B) | 작성자 기록을 근거로 한다. 실행하지 못한 것으로 NOT-READY 사유는 아니며, 게이트에서 사람이 판단한다. |
| 기존 시험 단언 수 비교(HEAD 대비 `expect`·`toBe` 수) | 끝-끝 8개 spec과 단위 시험 대부분 동일. vitest-config 36→42는 U14 범위 시험이 더해진 만큼이다 | 단언을 줄이거나 시험을 지운 흔적 없음. |

### Summary

C29 진행률은 계약대로 구현되어 있다. SKIP·`S`·`s` 제외, `x`·`X` 완료, 완료 정의는 `toStatusGroup`, key 조각 검사(빈 조각·51개·8,000자), 모르는 쿼리 400(값을 되돌리지 않음), `no-store`, 모르는 key 제외를 확인했다. 늦은 응답 버림(`active` 플래그와 key 집합 비교), 문서 제목 소유(셸 한 곳, 경로에 묶인 대상 이름), 위 표시줄 순서(10/15/20/30), 피드 머리의 중첩 상호작용 금지, 이름만 읽히는 아바타, 깨끗한 파비콘 SVG, 새 의존·CSP 무변경, 영어 주석도 맞다. 남은 지적은 모두 Minor이고 편차 일곱 가지는 이유가 기록되어 받아들일 만하므로 READY다.
