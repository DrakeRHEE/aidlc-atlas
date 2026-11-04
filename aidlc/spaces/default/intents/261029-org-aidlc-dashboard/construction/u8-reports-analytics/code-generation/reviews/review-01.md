## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u8-reports-analytics/export/escape.ts > WORD_JOINER 상수와 4단계 이스케이프, aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/functional-design/rules.md > BR63.2 | 보이지 않는 단어 결합자(U+2060) 4단계는 타당하다. 직접 돌려 보니 `www.example.com`은 `www⁠.example.com`, `https://x.y`는 `https:⁠//x.y`, `a@b.c`는 `a@⁠b.c`로 바뀌어 GFM 자동 링크를 막는다. 다만 (1) BR63.2와 NFR2.43 문서는 아직 3단계만 적혀 있어 코드와 설계가 어긋나 있고, (2) 내보낸 .md 파일 안의 조직 이름에서 `:`와 `@` 뒤에 보이지 않는 글자가 들어가 파일에서 `org:team`이나 `a@b`를 글자 검색하면 찾지 못하며, (3) escape.ts 소스 안에 U+2060이 글자 그대로 들어 있어(grep으로 1곳 확인) 코드 리뷰어 눈에 보이지 않는다. | BR63.2와 NFR2.43에 4단계와 그 부작용(검색 불가)을 적고, README 내보내기 설명에 한 줄 추가한다. 소스의 상수는 `'⁠'` 이스케이프로 바꾸고 csv.ts의 BOM도 `'﻿'`로 쓴다. | New |
| R-02 | Minor | src/server/u8-reports-analytics/calc/summary.ts:95 (`withoutTime`), rules.md > BR62.1 | BR62.1은 완료인데 끝난 단계 실행이 하나도 없으면 무조건 completedWithoutTime으로 센다고 했다. 코드는 처음 활동이 기간 끝 전이거나 감사 기록이 없는 인텐트만 센다(기간에 따라 값이 달라짐). 이 차이는 code-summary의 주요 결정에만 있고 계획과 다른 점 목록에는 없어 승인 때 놓치기 쉽다. | 계획과 다른 점 목록에 올리고 BR62.1 문구를 코드에 맞게 고치거나, 규칙 그대로 기간과 상관없이 세도록 코드를 바꾼다. 어느 쪽이든 summary.test.ts에 해당 경우 시험을 둔다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C8, C12, C13 | 코드가 계약에 더한 것(C12 `waitEntries`, `periodRunTotal`, `periodIntentTotal`, `runWaits` 입구 내보내기, C8 `ReportMeta.timeZone`·`defaultPeriod`, 400의 `details.fields`, U7 `loadReportPeriod`)이 공유 계약에 아직 없다. 모두 더하기뿐이라 깨지는 곳은 없지만, 이후 단계와 다른 단위가 읽는 계약이 실제 코드와 다르다. | 조정자가 contract-summary.md C8, C12, C13에 위 항목을 적는다(코드 쪽 변경은 필요 없음). | New |
| R-04 | Minor | tests/u8-reports-analytics/server/scale.test.ts (대역 U4와 U5), code-summary.md > 계획과 다른 점 6 | NFR1.63의 첫 요청 2초 시험은 U4 타임라인을 처음 쓸 때 만드는 대역과 합성 U5 요약을 쓴다. 그래서 실제 U4 감사 기록 해석과 U5 묶음 만들기의 첫 빌드 시간이 들어 있지 않다. 절대 시간(1초, 2초)과 2.5배 비율 단언은 부하가 큰 컴퓨터에서 흔들릴 수 있다. | Build and Test에서 실제 U4와 U5로 2,000 인텐트 규모 첫 요청 시간을 한 번 재도록 할 일로 등록한다. 비율 시험은 흔들리면 여러 번 재서 최소값을 쓰는 방식을 유지한다. | New |
| R-05 | Minor | src/web/u8-reports-analytics/export/render.ts > renderReport (coverage.exclude 대상), tests/e2e/u8-reports-analytics/reports.spec.ts | 다크 모드에서 PDF·PNG를 눌렀을 때 `applyMode(Mode.Light)`로 바꿨다가 finally에서 `Mode.Dark`로 되돌리는 경로, ExportTooTallError, 여러 쪽 PDF를 실제로 확인하는 시험이 없다(끝-끝은 기본 테마에서 `%PDF-`와 PNG 시그니처만 확인). 또 복원은 항상 Dark로 하므로 그리는 1초 안에 사람이 테마를 바꾸면 덮어쓴다(드문 경우). | 끝-끝 시험을 하나 더한다: 다크로 바꾼 뒤 PNG를 내보내고 `body.awsui-dark-mode`가 되돌아왔고 CSP 위반이 0인지 확인. 복원은 시작 때의 클래스 유무를 기억해 그대로 되돌린다. | New |
| R-06 | Minor | src/web/u8-reports-analytics/ReportsPage.tsx:162 (`const [nowMs] = useState(() => Date.now())`) | 현재 시각을 화면이 열릴 때 한 번만 읽어 프리셋(이번 주, 지난달 등)에 쓴다. 화면을 자정 넘어 열어 두면 새로 고침 전까지 프리셋이 어제 날짜로 계산된다. 서버 쪽 요청은 매번 검증되므로 오류는 아니고 날짜만 어긋난다. | 프리셋을 누를 때마다 `Date.now()`를 읽도록 바꾼다(PeriodPicker에는 값을 넘기지 말고 onChange 안에서 계산). | New |
| R-07 | Minor | scripts/check-bundle.mjs > checkReportExport, vite.config.ts > report-export 그룹 | 150KB 상한은 `report-export` 조각 하나(106.3KB)에만 걸려 있다. `includeDependenciesRecursively: false` 때문에 jsPDF의 @babel/runtime, fflate, fast-png가 `render` 조각(23.9KB)으로 갔으므로 실제 내보내기 경로는 약 130KB인데 검사는 그 합을 보지 않는다. 지금은 기준 아래지만 render 조각이 커져도 검사는 통과한다. 계획과 다른 점 3의 배치 자체는 첫 화면에 영향이 없어 받아들일 수 있다. | 검사가 `report-export`와 `render` 조각의 gzip 합도 150KB 이하인지 확인하게 하거나, 합 기준으로 상한을 문서에 명시한다. check-bundle.test.ts에 해당 경우를 더한다. | New |
| R-08 | Minor | src/server/u8-reports-analytics/index.ts > analytics() 캐시 키 (`${id}\|${kind}\|from\|to`) | 캐시 키에 `now`가 없어 병목·품질 답이 처음 계산한 시각 기준으로 스냅샷이 바뀔 때까지 남는다. 영향은 작지만(열린 대기 수는 시작 시각만 보고, 기간 없는 품질의 마지막 칸이 달 경계에서 늦게 바뀜) 달 경계를 넘겨 서버를 켜 두면 기간 없는 품질 표의 마지막 달이 늦게 나타난다. | 기간 없는 품질 답은 캐시 키에 현재 달을 포함하거나, 이 한계를 NFR 문서에 한 줄로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 조정자의 `npm run verify` | PASS(위임받은 결과, 다시 돌리지 않음): 린트, 타입, 샘플 감사 기록 검사, Vitest 797개, 줄 커버리지 95.93%와 경로 기준 다섯, Playwright 59개, check:bundle | 시험 결과와 커버리지 기준은 조정자 보고를 그대로 받는다. 이 검토에서는 돌린 적이 없다. |
| `dayStartMs` 직접 실행(node 26) | America/Havana 2026-03-08은 05:00Z(없는 자정이라 첫 유효 시각), Havana 2026-11-01은 04:00Z(첫 자정), Asia/Beirut 2026-10-25는 2026-10-24T22:00Z(자정이 두 번 있는 날의 첫 번째가 아닌 하루 시작, 앞날 23시 반복 포함), Asia/Seoul 정상, Pacific/Apia 2011-12-30은 null이며 `periodBounds`가 400 field to로 변환 | BR61.2와 NFR8.8 경계 처리가 맞다. 서버 시간대는 main.ts가 한 번 정해 U4, U5에 넘기고 U8은 `u5.ledger.timeZone`을 받는 한 출처로 연결됨(U5 index.ts:90과 대조). |
| `escapeMarkdownText` 직접 실행 | `www`, `https:`, `a@b`가 모두 링크 불가능한 글자로 바뀜. 구문 글자는 역슬래시, 줄바꿈은 공백 | 4단계는 건전하고 정상 글자도 화면에는 똑같이 보인다(파일 검색만 영향). |
| source-manifest.json 대 git 변경 파일 | 94개 모두 일치, 빠진 파일 0, 디스크에 없는 항목 0 | 산출물 목록이 실제와 같다. |
| 샘플 조각 확인 | 기존 감사 기록 파일은 git 변경 없음(`demo/**`의 변경은 demo-guide.json, people-mapping.json, intents.json 세 파일뿐, 나머지는 새 파일). 생성기의 새 선택 필드(`reviewVerdicts`, `findings`)는 `rand()` 호출 순서를 바꾸지 않음(기존 항목은 `['READY']` 한 번, `review(2)` 그대로). 값은 모두 지어낸 값 | BR68.3과 프로젝트 Forbidden 규칙에 맞다. |
| 기존 시험 15개 수정 대조 | 바뀐 줄은 개수·합계 기대값, 이름, fake-api 분기 추가, watchCsp 추출뿐이며 확인 수는 유지 | 기대값만 고친 수정이 맞다. |

### Summary

핵심 논리를 직접 확인했고 설계대로 구현되어 있다. 기간 경계(없는 자정과 두 번 있는 자정), 요약과 U4 합계의 일치, 결정으로 끝난 대기와 열린 대기와 결정 없이 끝난 대기의 분리, 승인 점만 센 품질 집계, 스냅샷 맞추기(U3은 마지막 `store.get()` 비교), 입력값을 담지 않는 400과 로그, CSV 수식 막기와 따옴표, CSP의 `img-src 'self' data:` 한 줄만 추가된 점이 모두 맞다. 선언된 편차 중 U+2060 단계, 사람 연결 변경, 기간 400을 탭 영역에 보이는 것, 라이트 모드 임시 전환은 받아들일 수 있고, 진짜 막힐 만한 결함은 없어 Critical과 Major는 0이다. 남은 것은 문서와 계약 갱신, 내보내기 경로 시험과 묶음 검사의 빈틈, 규모 시험의 대역 한계(Minor 8건)다.

READY
