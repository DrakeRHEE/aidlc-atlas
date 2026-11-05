## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-requirements/tech-stack-decisions.md > 품질 기준 NFR10.1 (and Assumptions: 8/8/6/8KB 나눔) | 진입 묶음 예산이 구현 가능한 수준으로 정해져 있지 않다. (1) 실제 빌드의 진입 파일 `assets/index-B9yJJ46K.js`는 gzip 431,065바이트(약 421KB)이고, 현재 `check-bundle.mjs`는 진입 묶음을 줄로 출력만 할 뿐 한도 검사가 없다. 새 검사의 기준값(431,065 + 30KB)을 어디에 어떤 숫자로 고정하는지, 언제 다시 잡는지가 없다. (2) 측정 대상이 진입 JS 한 파일인지, 정적으로 따라 오는 `rolldown-runtime` 묶음과 `semantic-colors.css`(진입 CSS 파일)까지 합치는지 적혀 있지 않다. 이 단위가 새로 더하는 것은 CSS와 SVG 부품이라 CSS를 빼면 U10 몫이 과소 측정된다. (3) 단위별 8/8/6/8KB는 검사가 못 한다(검사는 합계 하나뿐). 확인 방법이 "코드 요약에 증가분을 적음"이라 U10 몫 8KB 초과는 어떤 시험도 잡지 못한다. (4) 나눔 합계 30KB가 U10·U11·U12·U9에서 다 쓰여 U13·U14 몫이 0이다. NFR10은 "차트 화면은 나눠 불러온다"고 했지만 지연 불러오기를 U13·U14에 요구하는 문장이 이 문서에 없다. | NFR10.1에 (a) 측정 대상(진입 JS gzip을 기준으로 할지, 진입 CSS를 합칠지)과 기준값 숫자(431,065바이트 + 30KB = 한도 값)를 적고, 그 값을 `check-bundle.mjs`의 상수 하나로 둔다고 명시한다. (b) 단위별 8KB는 강제가 아니라 안내라고 적거나, 단위 커밋마다 측정한 진입 크기를 코드 요약에 기록하는 것으로 확인 방법을 바꾼다. (c) U13·U14 몫을 정하거나 "지연 불러오기 화면이라 진입 묶음에 더하지 않는다"고 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-requirements/security-requirements.md > NFR2.1 (and tech-stack-decisions.md > 기술 선택 '색' 행) | CSS 파일 방식이 CSP를 바꾸지 않는다는 결론 자체는 맞다. 빌드된 `dist/web/index.html`은 `<link rel="stylesheet" href="/assets/index-….css">`로 같은 출처 파일을 읽고, `src/server/http/app.ts`의 CSP는 `style-src`가 없어 `default-src 'self'`로 대체되며 `assetsInlineLimit: 0`이라 data URI도 생기지 않는다. 그러나 이 CSS를 어느 모듈이 가져오는지가 어느 문서에도 없다. U10은 소비 화면이 없는 라이브러리라 VisualKit 안에서만 가져오고 아직 아무도 VisualKit을 쓰지 않으면, 부수효과만 있는 CSS는 빌드 묶음에서 빠지거나 앱 틀과 무관한 지연 묶음에 들어갈 수 있다. 그러면 BR80.5(2)의 끝-끝 확인(라이트·다크에서 `body`의 계산된 변수 값)이 U10 단계에서 값을 못 읽거나, 지연 화면에서만 색이 켜져 다른 화면과 어긋난다. 또 "CSP 위반 0건" 확인이 쓰는 기존 `watchCsp`는 위반이 없음을 볼 뿐 이 CSS가 실제로 로드됐는지는 확인하지 못한다. | NFR2.1에 `semantic-colors.css`를 가져오는 곳(예: `src/web/main.tsx`의 기존 Cloudscape 전역 스타일 import 옆)을 적어 진입 CSS에 들어가게 한다. 확인 방법에 "빌드 산출물에 `--atlas-` 변수가 든 CSS가 진입 CSS에 있고 계산된 값이 목록과 같다"를 더한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-requirements/tech-stack-decisions.md > NFR1.1 | 측정 가능성이 불완전하다. "200ms 이하 … CI 여유 2배"는 한도가 200ms인지 CI에서 400ms인지 읽는 사람마다 다르다. 입력 규모(인텐트 2,000 × 15 × 40 = 사건 120만 건)가 `humanWaitIntervals(runs, events, now)`의 입력과 같은지, 파일 읽기·파싱을 빼는지도 없다. 이 값은 Assumptions에서 U12 때 다시 확인한다고 되어 있어 U10에서는 잠정 값이다. | 로컬 목표 200ms, CI 판정 한도 400ms처럼 두 숫자를 분리해 적고, 측정 구간(순수 함수 호출만)과 입력 모양을 명시한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-requirements/traceability.json > coverage NFR1~NFR6 and tech-stack-decisions.md > NFR1.2 | 모든 NFR 줄이 `OK`로 표시되지만 일부는 이 단위에 실질적으로 해당하지 않는다. NFR1.2는 문서 스스로 "측정하지 않음, 해당 없음"이라고 한다. NFR4·NFR5·NFR2.2는 이 단위가 새로 만드는 위험이 없고 기존 규칙을 되풀이한다. NFR6.1은 상위 NFR6(깨진 `traceability.json`·표 모양 같은 파일 단위 견고성)과 뜻이 달라 이 단위용으로 새로 좁힌 것이다. 그대로 두면 게이지·추적 트리에서 NFR1·NFR6이 U10으로 충족된 것처럼 읽힌다. | NFR1.2는 `N/A`로 바꾸고 이유를 한 줄 적는다. NFR6은 "시간 함수·부품 입력 방어에 한정, 파일 견고성은 U9"라고 범위를 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-requirements/tech-stack-decisions.md > NFR9.1, NFR9.2 | 기존 `vitest.config.ts`의 `PATH_TARGETS`는 `src/shared/time-rules/**` 소유자가 문자열 `'u4-decisions-time'` 하나이고 단위 인식 정규식은 `ud-[a-z-]+`다. 문서는 BR83.3 변경(소유자 목록, `ud+`)을 전제로 하지만, 이 변경이 되기 전까지는 `tests/u10-visual-kit` 범위 실행이 `time-rules` 95%를 걸지 못한다는 순서 의존을 적지 않았다. 또한 VisualKit 폴더를 경로별 기준에서 뺀 이유는 적혀 있으나, 그 폴더가 전체 80%를 깎지 않는다는 보장 방법은 없다. | NFR9.2 확인 방법에 "`vitest.config.ts` 변경이 U10 첫 시험보다 먼저 들어간다"를 명시하고, VisualKit이 80% 전체 기준 안에서 어떻게 확인되는지(단위 범위 실행의 줄 커버리지를 코드 요약에 적기)를 덧붙인다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `dist/web/.vite/manifest.json` 읽기(진입 gzip 크기·CSS 연결) | 진입 `assets/index-B9yJJ46K.js` gzip 431,065바이트, css `assets/index-QTM5bBWI.css` | 요구사항의 "약 421KB"와 일치. 진입 CSS가 같은 출처 `/assets` 파일임을 확인(CSP 변경 불필요 결론은 맞음). 첫 번째 Major의 근거 |
| `src/server/http/app.ts` CSP 확인 | `default-src 'self'`; `style-src` 지시 없음 | 같은 출처 CSS 파일은 `default-src`로 허용된다. 인라인 `<style>` 주입만 막힌다(NFR2.1 설계와 일치) |
| `eslint.config.js` 확인(`react/no-danger`) | 354행에 `'react/no-danger': 'error'` | NFR2.3 확인 방법 존재 |
| 요구사항 NFR1~NFR11 대응(traceability.json) | 11개 모두 목표 ID 있음, 깨진 참조 없음 | 구조상 통과. 다만 실질 해당 여부는 위 Minor 참조 |
| 기능 설계와의 모순 점검(BR80.1~80.6, BR81, BR83.1~83.4, 대비 4.5/3.0) | 모순 없음 | 대비 기준·소유자 목록·axe 모든 등급이 일치 |

### Summary

보안 쪽 결론(CSS 정적 파일, CSP 무변경, 새 의존 없음)은 실제 빌드와 CSP 헤더로 확인되어 타당하다. 개발자가 막힐 곳은 NFR10.1의 측정 방법·기준값과 CSS를 가져오는 위치 두 가지이며, 둘 다 Major 두 건 이내라 READY로 두되 승인 전에 두 항목을 고쳐 두기를 권한다. 아래는 최종 판정이다.

READY
