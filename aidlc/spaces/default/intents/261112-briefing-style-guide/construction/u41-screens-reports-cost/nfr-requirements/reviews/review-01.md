## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/performance-requirements.md > NFR8.411 (진입 어림) | 어림 항목(150+120+80+20+150-80)을 더하면 440B로, 이미 몫 +400B를 넘는다. 게다가 새 색 토큰이 어림에 없다. NFR2.414는 히트맵 단계 5개와 숫자 글자 1개, 점 글자 9개를 `semantic-colors.css`에 라이트·다크 두 모드로 정의하라고 한다. 그러면 선언이 약 30줄 늘고, 이 CSS와 런타임 쪽 `colors.ts`는 진입에 들어간다. `theme-values.ts`만 시험 전용이라 진입 밖이다(파일 머리 주석과 `checkEntryTexts`). 서로 다른 16진 값은 gzip에서 거의 줄지 않으므로 수백 B가 더 든다. 같은 인텐트의 U39는 어림 +1,400B였는데 실측이 +1,772B로 약 27% 넘었다. 따라서 중앙값이 +600B 멈춤선 근처가 되고, NFR8.412의 줄이는 사다리(문구 키 삭제, 막대 부품 공용화, 컨테이너 틀 한 부품화)는 절감 바이트가 하나도 적혀 있지 않아 이 차이를 메운다는 보장이 없다. | NFR8.411 어림 표에 토큰 CSS와 `colors.ts` 정의의 바이트를 항목으로 넣고(Node 22·24 기준), 합이 +400B 안인지 다시 쓴다. 안 되면 몫을 늘릴지(공용 여유 약 4,228B에서) 지금 요청자에게 묻는다. 사다리 각 단계에는 절감 어림 바이트를 적는다. 점 글자 아홉 변수는 값이 흰색·`#0f141a` 둘뿐이므로, 아홉 변수 대신 레인 인덱스로 둘 중 하나를 고르는 두 변수로 줄일 수 있는지도 검토한다. 이렇게 하면 BR417.1의 크기와 대비 계약이 그대로이고 진입이 줄어든다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/tech-stack-decisions.md > NFR9.412 | 새 e2e 시간 어림이 "약 45초"인데, 계산 근거(불러오기 7회 × 2초 + axe 10회 × 2.5초 + 6초)가 로컬 측정치 모양이다. 같은 문장이 "푸시 전 어림은 로컬 합에 CI/로컬 비 약 2.7을 곱한다"고 하므로 45초 × 2.7 = 약 121초가 되어, 스스로 정한 판정선(CI 두 작업 모두 1분 이하 증가)의 두 배를 넘는다. U40은 같은 방식으로 13.1초 × 2.73 = 35.8초라 선 안이었다(U40 코드 요약). 지금 문서대로면 45초가 로컬인지 CI인지 알 수 없고, 로컬이라면 명세 설계 단계에서 이미 실패하는 계획이다. e2e 작업은 CI에서 이미 19분을 넘는다(U40 실행 43814210392). | 45초가 로컬 합인지 CI 합인지 적는다. 로컬이면 곱한 값(약 121초)을 적고, 60초 안에 들도록 계획을 바꾼다. 예: 1440/900px 불러오기를 줄이고 axe 10회 중 겹치는 상태(요약 탭과 드롭다운 열림 등)를 화면 시험으로 옮긴다. 줄인 뒤의 로컬 합과 ×2.73 곱을 숫자로 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/tech-stack-decisions.md > NFR9.414 및 performance-requirements.md > 메모 | 글자 폭 e2e의 판정 기준이 측정할 수 없거나 서로 어긋난다. (1) 같은 문장이 "CI 글꼴 차이를 생각해"라면서 로컬 판정선을 CI와 같은 0.6 그대로 쓰고, 성능 문서 메모는 "여유를 두고 통과해야 한다"고 한다. 여유가 어디에도 숫자로 없다. (2) "다른 열 내용이 줄바꿈을 허용하는지 화면 시험으로도 확인"은 jsdom에서는 폭이 재어지지 않아 속성 확인에 그친다. 폭 문제를 막지 못한다. (3) 분모 "표 영역의 폭"이 무엇인지 정의가 없다(스크롤 래퍼, 컨테이너 안쪽, 표 요소). (4) 막대 열이 `width: 60%`인데 순위 표는 고정 열 2개(`stickyColumns first: 2`)와 900px 폭을 함께 지켜야 한다. 이름 열과 비용 열이 내용 최소 폭으로 40%를 넘으면, 열 폭 비율이 0.6 밑으로 떨어지거나 가로 스크롤이 생긴다. 이것이 U40 CI 실패와 같은 종류의 위험이다(로컬 macOS는 통과하고 Linux 글꼴은 실패). 지금 기준으로는 CI 실패를 푸시 뒤에야 알 수 있다. | 분모를 하나로 정의하고(예: 표를 감싼 스크롤 요소의 `clientWidth`), 경계 오차를 숫자로 적는다(예: 열 폭 비율 ≥ 0.6 - 1px/분모). 로컬에서 글꼴 차이 여유를 직접 보이게 한다. 방법은 e2e에서 이름·인텐트 칸에 가장 긴 지어낸 이름을 넣고 900px에서 재거나, Playwright로 CI 글꼴과 가까운 글꼴 폴백을 쓰는 것이다. jsdom 확인은 줄바꿈 속성(`wrapLines`, 보조 줄) 확인으로 이름을 바꿔, 폭 보장이 아님을 분명히 한다. 두 문서의 "여유를 두고"와 "그대로 쓴다"를 하나로 맞춘다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/security-requirements.md > NFR3.417 | 비중 글자 규칙이 기능 설계와 다르다. NFR3.417은 "0.1% 미만은 '<0.1%'"이고 비중 표와 순위 둘에 적용되는 것처럼 읽힌다. BR415.1은 순위 비중만 "0보다 크고 0.05% 미만이면 '<0.1%'"(`toFixed(1)` 반올림과 맞춤)다. 현재 `ShareBars`는 `toFixed(1)`만 쓰고 `<0.1%`가 없다. 그대로 두면 0.05~0.099% 구간이 순위에서는 "0.1%", NFR 문구대로면 "<0.1%"가 되어 시험 기대값이 갈린다. 또 NFR5.411("숫자의 값·뜻은 그대로")과도 부딪힌다. | 문턱을 0.05%로 BR415.1과 맞추고, 대상을 순위 표로 한정하거나, 비중 표도 바꾼다면 NFR5.411의 예외로 적는다. `ranking-share.ts` 경계 시험(0.04999·0.05·0.099)을 판정 기준에 넣는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/security-requirements.md > NFR3.411, NFR3.413 | (a) 상태 (2)는 "단계 다섯이 다 보이는 데모 기간"을 전제하지만, 그 기간에 다섯 단계가 실제로 나온다는 단언이 없다. 안 나오면 axe가 일부 색을 보지 않은 채 통과한다. (b) 각 상태가 1440px인지 900px인지 정해져 있지 않다. (c) NFR3.413은 단계 1의 배경 대비를 "3:1 이상"으로만 쓴다. 기능 설계 4.3절은 후보 값이 3.02로 여유가 작고 NFR 단계가 3.1 이상으로 고르라고 했는데, 그 값이 판정 기준에 옮겨지지 않았다. 그림 요소의 대비는 반올림 때문에 3.00 부근에서 흔들린다. | (a) e2e에 다섯 단계 칸이 모두 있다는 단언을 더한다(칸의 단계 표시 속성). (b) 상태별 폭을 적는다. (c) 판정 기준을 "단계 1 ≥ 3.1:1"로 올리고 값 목록은 코드 요약에 둔다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/security-requirements.md > NFR2.415 | 판정 기준이 "검토"뿐이라 측정되지 않는다. | 기존 정적 시험 계열에 "시험 표본이 `page.route`·demo 데이터뿐"임을 확인하는 항목을 두거나, 이 항목을 코드 요약 확인표로 옮긴다고 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/performance-requirements.md > 머리 입력 목록과 NFR8.413 | `decision-graph` 지금 크기가 9,653B로 적혀 있는데, U40 코드 요약의 최종 측정은 9,659B다. 또 `report-charts`를 "가장 빠듯하다"고 하지만 여유는 2,273B(약 21%)이고, 어림 증가 +300~500B면 충분히 흡수된다. `TableViewToggle`은 `app-shell/visual` 소속이라 진입에 이미 있어 청크가 추가 비용을 내지 않는다. 판정이 틀리지는 않지만 표현이 사실과 다르다. | 크기를 U40 최종값으로 고치고, "가장 빠듯하다"를 "여유 2,273B"로 바꾼다. 한도 초과 시 줄이는 순서(범례·포커스 줄)는 그대로 둔다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-requirements/security-requirements.md > NFR3.412 | "항목을 고른 뒤 포커스는 드롭다운 단추로 돌아온다(Cloudscape 기본)"를 근거 없이 Cloudscape의 기본 동작으로 단정한다. PDF·PNG는 비동기 지연 청크(`import('./export/render.ts')`)로 만들어지고, 그동안 단추가 비활성이 되면 포커스를 잃을 수 있다. | 동작을 한 번 확인해 근거를 적거나, e2e로 PDF 항목 선택 뒤 포커스 위치를 단언한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `traceability.json` 대조 | NFR1~NFR12가 모두 `coverage`에 있고, 가리키는 ID(NFR1.411-412, NFR2.411-415, NFR3.411-417, NFR4.411, NFR5.411, NFR6.411, NFR8.411-414, NFR9.411-414, NFR11.411, NFR12.411)가 세 문서에 모두 있다 | 참조는 끊어진 곳이 없다. NFR7·NFR10 처리도 설명과 맞는다 |
| 코드 대조(`vitest.config.ts`, `eslint.config.js`, `check-bundle.mjs`) | PATH_TARGETS 71항목, 경계 메시지 52개, `report-charts` 한도 10,905B(= 7,270 × 1.5), `cost-charts` 150KiB, `heat-model.ts`·`donut-slices.ts` 소유 U13, `workers: 1` | 문서에 쓴 숫자와 맞는다. perf 파일 수 9는 `groupOrder` 목록에서 따로 세지 않았다(미검증) |
| `npm run verify`, 번들 측정 | 실행하지 않았다. 이 단계는 설계 문서만 있고 코드가 바뀌지 않았다 | 진입 바이트와 e2e 시간은 문서 어림만으로 판단했다 |

### Summary

참조와 소유 관계(`ranking-share.ts` 신규, `heat-model.ts`·`donut-slices.ts`는 U13)와 접근성 상태 목록은 대체로 건전하다. 그러나 세 가지 측정 기준이 현재 문서만으로는 지켜지지 않는다. 진입 어림에 새 색 토큰 바이트가 빠져 이미 +440B를 넘고, e2e 시간 어림에 CI 비를 곱하면 판정선의 두 배이며, 글자 폭 판정은 분모와 여유가 정해지지 않아 U40의 CI 실패와 같은 길을 간다. 세 가지 모두 문서 수정으로 해결되므로 고친 뒤 다시 검토하면 READY에 이를 수 있다.
