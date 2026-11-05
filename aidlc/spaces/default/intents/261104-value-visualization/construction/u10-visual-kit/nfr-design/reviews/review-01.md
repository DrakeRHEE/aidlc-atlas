## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-design/security-design.md > 2. 데이터 접근 없음 (ESLint no-restricted-imports 블록) | 설계는 visual 폴더에 금지 항목(router, registry, ShellLayout, api, server, fs)만 나열한다. 실제 `eslint.config.js`는 `src/web/**` 블록(661행 부근)이 `paths`(markdown 모듈, export 라이브러리)와 `patterns`(webServerImports, timeRulesInternals, markdownFolderStatic, u5ServerInternals, u6ServerWhole, u7Whole, u8Whole, u8ServerWhole)를 한 번에 정한다. flat config에서는 뒤에 오는 블록의 `no-restricted-imports` 옵션이 앞 블록 옵션을 합치지 않고 통째로 바꾼다(`src/web/u8-reports-analytics/**` 블록이 기존 목록을 모두 다시 적은 것이 그 증거). 설계대로 "블록 하나를 더하면" visual 폴더에서 timeRulesInternals, markdown 정적 가져오기 금지, 다른 단위 전체 가져오기 금지가 조용히 풀린다. | 새 블록이 `src/web/**` 블록의 `paths`와 `patterns` 전부를 다시 담고 그 위에 router/registry/ShellLayout/api-client 금지를 더한다고 명시한다. 블록 위치(`src/web/**` 블록 뒤)와, 기존 금지가 visual 폴더에서도 유지됨을 확인하는 경계 시험 줄도 적는다. 경계 시험은 단위별 `tests/<unit>/server/lint-boundaries.test.ts`뿐이므로 새 시험 파일의 위치도 정한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-design/security-design.md > 1. 보안 머리와 정적 자원 > 금지 행 (인라인 style 속성과 CSP 설명) | 설명이 사실과 다르다. 실제 CSP(`src/server/http/app.ts`)에는 `style-src`와 `style-src-attr`가 없어 `default-src 'self'`가 적용되고, 이 경우 마크업의 `style="…"` 속성과 `setAttribute('style', …)`은 막힌다("글자 값은 막지 않는다"는 틀림). 반대로 React의 `style` prop은 CSSOM(`el.style.setProperty` 등)으로 값을 넣으므로 CSP에 막히지 않는다. 따라서 `style={{fill: 'var(--x)'}}`는 실제로 동작하고, 그 이유는 설계가 쓴 것과 다르다. 지금 문장대로면 구현자가 CSP를 근거로 잘못 판단하거나(SSR/문자열 마크업·`setAttribute`로 만든 style도 괜찮다고 오해), `style={{'--atlas-…'}}` 금지를 CSP 사유로 오인한다. 이 금지의 진짜 사유는 변수 정의를 CSS 한 곳(단일 출처)에 두려는 것뿐이다. | 설명을 고친다. (1) 마크업이나 `setAttribute`로 만든 style 속성은 CSP에 막힌다. (2) React `style` prop은 CSSOM이라 허용된다. (3) 부품은 마크업 문자열·`setAttribute`·`dangerouslySetInnerHTML`로 style을 만들지 않는다. (4) 변수 정의를 CSS 파일에만 두는 것은 단일 출처 규칙이다. 확인으로 기존 `watchCsp` 위반 0건이 이를 지킨다고 적고, 가능하면 `fill: var(--atlas-…)`를 쓰는 부품을 끝-끝에서 한 번 그리게 한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-design/traceability.json > upstream_ids, coverage | 목록이 보안 요구사항 파일의 7개 ID(NFR2.1~2.3, 4.1, 5.1, 6.1, 11.1)뿐이다. 두 번째 입력인 `tech-stack-decisions.md`의 품질 기준 NFR1.1, 3.1~3.4, 7.1, 7.2, 8.1, 8.2, 9.1~9.3, 10.1~10.3, 11.2는 빠졌다. 그런데 `logical-components.md`는 이 가운데 NFR1.1, 3.1~3.4, 7.1, 8.2, 9.1, 9.2, 10.1, 10.3, 11.1을 장치에 붙였다고 적는다. 즉 추적표가 설계 본문이 이미 다루는 요구사항을 증명하지 못하고, 어느 설계에도 장치가 없는 NFR7.2(기대값 변경 규칙은 2.5에서 일부만), NFR8.1(서머타임 시험), NFR9.3, NFR10.2, NFR11.2는 빠짐이 가려진다. 결함이다. 코드 생성 단계가 추적표를 근거로 시험을 만들 때 NFR1.1(성능)·NFR9.2(설정 순서)·NFR10.1(묶음 한도) 같은 핵심 항목이 누락될 수 있다. | `upstream_ids`를 nfr-requirements 추적표처럼 NFR1~NFR11의 부모 ID로 두거나 두 파일의 모든 세부 ID(약 24개)로 하고, 각 ID를 `security-design.md` 또는 `logical-components.md`의 해당 절에 연결한다. 장치가 없는 NFR8.1, NFR9.3, NFR10.2, NFR11.2, NFR7.2는 논리 구성 요소에 줄을 더하거나 "장치 없음, 확인 방법은 …"으로 `target`에 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-design/security-design.md > 5. 입력 방어 (모르는 시간대 이름) | 이 표는 모르는 시간대 이름에서 `Intl`의 RangeError를 그대로 던진다고 하는데, NFR6.1은 "잘못된 입력에 던지지 않는다"이다. 같은 단위 안에서 서로 어긋난다. | 시간대는 호출 서버가 보장하는 입력이라 예외라는 점을 NFR6.1의 범위 문장에 맞춰 적거나, 던지지 않는 쪽(빈 결과 또는 UTC 대체)으로 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-design/logical-components.md > 2.6 진입 묶음 한도 | 매니페스트(`dist/web/.vite/manifest.json`)로 구현 가능함을 확인했다. 진입 키는 `index.html`(`isEntry`, `imports: [_rolldown-runtime]`, `css: [assets/index-….css]`)이다. 다만 합산 규칙이 진입 자신의 `css`만 말하고, 정적으로 가져오는 묶음이 가진 `css` 배열은 말하지 않는다. 또 `check-bundle.mjs`에 이미 있는 `staticReach`와 `checkChunks`(순수 함수, 시험 대상)를 쓰는 것과 그 함수에 대한 시험 추가가 적혀 있지 않다. 한도 비교에 쓰는 gzip 수준(기존 코드는 level 9)도 기준값 측정과 같아야 한다. | 합산을 `staticReach(진입)` 전체의 `file`과 각 묶음의 `css`로 정의하고, `checkChunks` 안의 새 검사와 그 단위 시험(한도 안, 한도 초과)을 적는다. 기준값을 잰 도구가 같은 gzip 설정을 쓴다고 명시한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/nfr-design/logical-components.md > 2.5 axe 모든 등급, 1. 조각 목록(시험 설정) | (1) 지금 spec 8개의 `seriousViolations`는 위반을 모아 한 번에 보고하는 방식(`findings.push` 후 `toEqual([])`)이다. 도우미가 `expectNoAxeViolations`로 즉시 단언하면 첫 위반에서 멈춰 화면·테마별 목록이 사라진다. 확인 수는 같아도 보고 정보가 줄 수 있다. (2) 지금 필터는 serious·critical만이라 minor·moderate가 처음 드러난다. 이를 이 단위에서 고친다는 범위가 열려 있고, 라이브러리 단위에 크기 한도가 없다. (3) `vitest.config.ts`의 정규식은 `ud-`라 `u10-`을 못 잡고, `PATH_TARGETS` 소유자는 문자열 하나라서 "소유자 목록"으로 바꾸려면 타입 변경이 필요한데 그 모양이 정해져 있지 않다. | (1) 도우미가 위반 목록(`string[]`)을 돌려주거나 단언 후 `findings` 누적을 쓸 수 있게 해 기존 보고 방식을 유지한다. (2) 새로 드러나는 minor·moderate 위반이 많을 때의 처리 상한(예: 화면 구조 변경 필요 건은 목록으로만 보고)을 정한다. (3) 정규식을 `ud+-`로, 소유자를 문자열 배열로 바꾸는 구체 형태와 u4 범위 실행이 계속 95%를 거는지 확인하는 설정 시험을 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 실제 코드 대조(`src/web/main.tsx`, `src/server/http/app.ts`, `vite.config.ts`, `scripts/check-bundle.mjs`, `dist/web/.vite/manifest.json`, `eslint.config.js`, `vitest.config.ts`, `tests/e2e/`) | 대체로 구현 가능, 위 3건 Major 확인 | CSS import 위치(`global-styles` import 바로 뒤)는 맞다. `manifest: true`와 `index.html` 항목의 `css` 필드가 있어 합산 방식이 가능하다. `react/no-danger`는 이미 `error`다. e2e 8개 spec의 axe 필터는 복사본이며 모두 serious·critical만 거른다. 빠져 있던 것은 ESLint 옵션 교체 동작, CSP 설명의 정확성, 추적표 범위다. |
| 보안 설계와 요구사항 ID 교차 대조 | 보안 파일 ID 7개는 모두 해결됨, 기술 선택 파일 ID 약 17개는 추적표에 없음 | Major(추적표) 근거 |

### Summary

핵심 경계(정적 CSS를 진입 CSS에 넣는 방식, 매니페스트 기반 크기 합산, axe 공용 도우미, 설정 순서)는 실제 코드에 맞게 구현 가능하다. 그러나 ESLint 새 블록이 기존 금지 목록을 통째로 대체해 약해질 수 있고, 인라인 style과 CSP 설명이 사실과 다르며, 추적표가 기술 선택 파일의 NFR을 모두 빠뜨려 Major 3건으로 NOT-READY이다(자문 검토이며 수정 뒤 재검토는 요청자 판단).

NOT-READY
