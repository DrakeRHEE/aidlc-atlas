## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-13
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/app-shell/visual/visual-kit.css:51 `.atlas-gauge-cell__track` + `.atlas-gauge-cell__fill` | 게이지 칸의 채움(`--atlas-g-trace-linked`, 라이트 `#67a353`)과 트랙(`--atlas-tint-neutral` `#efeff0`)의 대비를 직접 계산하면 라이트 2.63:1이다(채움 대 흰 배경은 3.03:1). 설계 문서(NFR3.382, security-design 2절 마지막 항목)는 게이지 채움의 그래픽 3:1을 "지금 값 그대로"라 적었지만, 시험(`tint-colors.test.ts`)은 판 위 글자 대비만 재고 채움 대 트랙은 재지 않는다. 글자 "n/m · p%"와 meter 값이 뜻을 함께 전하므로 접근성 위반은 아니고 axe도 잡지 않는다. | 트랙을 채움과 3:1 이상 벌어지는 색으로 바꾸거나, 채움 대 트랙 대비를 잰 값을 시험으로 굳힌다. 아니면 "글자가 뜻을 전하므로 막대는 3:1 대상이 아니다"를 설계 문서에 적는다. | New |
| R-02 | Minor | src/web/app-shell/visual/table-cells.ts:28 `cellText`, :38 `isNumberValue` | 두 함수는 `src/web`의 어디에서도 쓰지 않는다(`grep` 결과, 쓰는 곳은 시험뿐이다). 경로별 95% 기준(PATH_TARGETS 55 → 57)과 100% 커버리지는 쓰이지 않는 코드로 채워진 숫자다. | 쓰지 않는 두 함수를 지우거나, 쓸 사용처를 이 단위나 뒤 단위 계획에 적는다. 코드 요약에 "뒤 단위가 쓴다"를 한 줄 남겨도 된다. | New |
| R-03 | Minor | src/web/u4-decisions-time/IntentDetailPage.tsx:213 `detail &&`, src/web/u3-hierarchy-people/ProjectDetailPage.tsx:278 `<ProjectHead` | BR381.2는 "불러오는 중·오류에서도 h1이 하나 남는다"고 정한다. 그러나 시험 S9는 추적 목록 오류와 인텐트 목록 불러오는 중, 두 화면만 본다. 인텐트 상세·프로젝트 상세·팀 상세는 제목이 기록에서 온 이름이라 데이터가 올 때까지 h1이 없다. 이전 동작과 같아 회귀는 아니다. | 이 세 화면은 데이터 전에 h1이 없다는 예외를 설계나 코드 요약에 적는다. 또는 데이터가 오기 전에 고정 문구 h1(예: "인텐트")을 두고, S9를 이 화면들로 넓힌다. | New |
| R-04 | Minor | src/web/u8-reports-analytics/TrendLine.tsx:77 `focusable={false}` (편차 4) | 보고 추세 줄의 스파크라인은 키보드 초점을 받지 않아, 숨은 점은 키보드로 볼 수 없다. 접근 이름에 모든 주의 값이 들어 있어 정보 접근은 막히지 않는다. 편차 자체는 axe `aria-hidden-focus` 때문이라 타당하다. 다만 BR386.2는 "호버·키보드 포커스 때 점이 보인다"이고, 이 예외는 승인된 규칙에 적혀 있지 않다. | 편차 4를 BR386.2의 예외로 코드 요약에 남기고, 보고 화면 추세 줄에서는 키보드로 점 값을 볼 수 없다는 뜻을 Build and Test 캡처 검토에서 요청자에게 확인한다. | New |
| R-05 | Minor | src/web/app-shell/visual/semantic-colors.css:145 (`--atlas-tint-text-kind-A/a/RV` 등 11개 선언) 및 코드 요약 3절 진입 +2,759B | 진입 +2,759B는 구간 규칙(2,500~3,500B)의 "이유를 적고 진행" 안이고, 한도 709,610B까지 여유는 4,820B(Node 22)다. 적은 이유는 "판 66선언과 새 부품 여섯, 감싸개 28곳이 크다"는 구성 설명이다. 구간 규칙의 (1)(2) 두 절약 수단은 "없음"으로 옳게 확인했다(22개 판 변수는 모두 쓰이고 두 모드 값이 같은 선언이 없다). 그런데 종류 A·a·RV의 판 글자 변수는 그래픽 변수와 두 모드 모두 같은 hex를 한 번 더 적은 것이다. 시험이 같음을 지키므로 위험은 없지만 약 6선언만큼 진입이 더 커진다. | 코드 요약 3절에 위 6선언이 별칭으로 줄일 수 있었으나 설계(security-design 2절)가 별도 변수를 정했다는 이유를 한 줄 적는다. 뒤 단위에서 진입 여유가 모자라면 이 6선언을 먼저 별칭으로 바꾼다. | New |
| R-06 | Minor | src/web/u1-walking-skeleton/IntentList.tsx:122 `wrapLines` | BR384.6은 "소속 열은 줄바꿈을 허용하고 다른 열은 최소 폭을 둔다"이다. 코드는 표 전체에 `wrapLines`를 걸었다(Cloudscape에는 열마다 설정이 없어 불가피하다). 설계와 어긋나는 결과는 아니고, 9개 편차 목록에는 없다. | 코드 요약 편차에 "wrapLines는 표 전체 속성"이라는 한 줄을 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u38-shared-components` | PASS: 4 files, 20 tests | 코드 요약의 server 20개와 같다 |
| `npx vitest run --project web tests/u38-shared-components` | PASS: 9 files, 48 tests | 코드 요약의 web 48개와 같다 |
| `npm run lint` (eslint + prettier) | PASS | 경계 규칙과 형식 모두 통과 |
| `npm run typecheck` | PASS | 서버·웹·루트 tsconfig 모두 통과 |
| 판 hex 직접 계산(`round(bg + 0.14 × (g − bg))`, 22 × 2) | 44개 모두 `semantic-colors.css`와 `theme-values.ts`의 `TINT_HEX`와 같다 | S4 주장 확인 |
| 판 위 글자 대비 직접 계산(실제 변수 선택 규칙 기준) | 최저 라이트 4.821(나쁨 계열), 다크 5.047(좋음 계열). 모두 4.5 이상이고 내림한 굳힌 최솟값(4.82, 5.04 등)과 일치. R·D 채움은 11.009 / 11.027 / 14.95 / 14.968 | 굳힌 값은 내림이고, 올림한 값은 없다 |
| `scripts/check-bundle.mjs` (Node 26 빌드 산출물) | 진입 704,136B(한도 709,610B), 금지 문자열 2개 0건, 지연 청크 모두 한도 안 | 코드 요약 3절 표와 일치. Node 22 숫자(704,790B)는 이 환경에서 다시 재지 않았다 |
| `theme-values` 가져오는 곳 검사 | 지연 청크 `export/render.ts` 하나뿐(`colors.ts`·`index.ts`·`style-rules.ts`는 주석 언급) | 진입은 가져오지 않는다 |
| 바뀐 시험 23파일의 `expect(` 수, 전 → 후 | 줄어든 파일 없음. u18 metric-card 40 → 54, u22 delta-format 54 → 77, 나머지 같음 | 코드 요약 4절 표와 일치. 표본 diff(trace-list, not-yet-surfaces, report-cards, e2e 5개)에서 기대값만 바뀜 |
| `traceability.json`·`source-manifest.json` 경로 | 31개 경로 모두 존재 | |
| `npm run verify`, e2e | 실행하지 않음(지시) | 코드 요약의 verify·e2e 통과(2,493개, 181개) 주장은 이 검토에서 다시 확인하지 않았다 |

### Summary

색(판·판 글자 hex, TINT_TEXT_OWN, 내림한 최솟값), 배지 무게, 델타 칩 표기와 크게 규칙, 히어로 틀과 스파크라인 두 겹, 15개 화면의 페이지 머리, 표 규칙, 토글, 기존 시험의 단언 수 유지를 코드로 직접 대조했고 승인된 설계와 어긋나는 곳은 없었다. 진입 증가 +2,759B는 구간 안이고 진행 이유도 받아들일 만하다. 남은 것은 게이지 막대 대비, 쓰지 않는 도우미 두 개, 상세 화면 h1, 편차 기록 보완 같은 Minor뿐이라 READY다.
