## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/nfr-design/reliability-design.md > NFR6.63 `attempt()` | 설계는 U4 `view()`, U5 `summary()`, U6 `view()`, U3 조직 목록의 결과마다 "snapshotId"를 처음 값과 비교한다고 적었지만, 지금 코드에서 U3 `DirectoryQuery.listProjects()`(ProjectListing 배열)와 `listIntents()`는 snapshotId를 돌려주지 않는다(snapshotId는 `peopleView()`에만 있다). U4는 `IndexSlot.snapshotId`, U5는 `SummaryAnswer.view.snapshot.snapshotId`(`costSummary()`는 snapshot을 버림), U6는 `view().snapshot` 또는 `judgement.snapshotId`로 서로 꺼내는 곳이 다르다. 또 `index.ts`가 `SnapshotStore`를 받는다는 말이 logical-components.md 어디에도 없다. 그대로면 구현자가 U3 쪽 비교를 추측해야 하고, 조직 맵이 다른 스냅샷으로 만들어져도 막지 못한다. | `attempt()`를 단계별로 적는다. (1) 시작 때 `store.get().snapshotId` 읽기, (2) U4·U5·U6·U3를 기다리기, (3) U4는 `slot.snapshotId`, U5는 `answer.view.snapshot.snapshotId`, U6는 `view.snapshot.snapshotId`로 비교하고 U3 `listProjects()`는 await 뒤 `store.get().snapshotId`가 처음 값과 같은지로 비교(U5 `view()`와 같은 방식), (4) 이 비교 뒤 await 없음. U8 입구가 `SnapshotStore`를 받는 것을 logical-components.md의 입구 줄에 적고, `costSummary()`가 아니라 `summary()`를 쓴다고 못 박는다. 가능하면 U5 `view.intents`나 U6 `view.projects`에서 조직 맵을 만들어 U3 호출을 줄이는 대안도 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/nfr-design/performance-design.md > NFR1.67 묶음 (check-bundle ② 항목) | 보고 화면 조각을 manifest 키 `src/web/u8-reports-analytics/ReportsPage.tsx`로 찾는다고 했지만, `vite.config.ts`의 root가 `src/web`이라 manifest 키는 root 기준이다(지금 manifest에서 `u4-decisions-time/markdown/SafeMarkdown.tsx` 꼴로 확인). 또 U4~U7 화면은 register.ts에서 정적으로 가져오므로(`lazy`는 `SafeMarkdown`뿐) ReportsPage는 index 조각에 들어가 자기 manifest 항목이 없다. 설계대로면 항목을 못 찾아 검사가 늘 실패하거나, 못 찾은 것을 건너뛰면 검사가 비게 된다. 또 표지 글자의 예("jsPDF 생성자 이름")는 압축 때 이름이 바뀌어 사라질 수 있고 html-to-image 쪽 표지 글자는 정해져 있지 않다. | 출발점을 지금 검사처럼 `isEntry` 항목들과, `render.ts`를 부르는 `dynamicImports` 대상(`u8-reports-analytics/export/render.ts`, root 기준 키)으로 바꾸고, ReportsPage 키 가정을 지운다. 표지 글자는 압축에 살아남는 문자열 리터럴(예: 각 라이브러리의 오류 메시지·이름 문자열)을 실제 빌드에서 확인해 두 라이브러리마다 하나씩 적고, 그 글자가 `report-export` 조각에는 있고 index 조각에는 없다는 양성·음성 시험을 함께 둔다. 정적 import 때 `report-export` 조각이 index에서 닿는다는 음성 시험은 그대로 유지한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/nfr-design/reliability-design.md > NFR8.8 `dayStartMs` / `src/server/main.ts` | (a) `main.ts`는 지금 U4·U5에 timeZone을 넘기지 않고(둘 다 `Intl` 기본값), `createU4`가 `createU5`보다 먼저 불려 "U5 `CostLedger.timeZone`을 U4·U8에 넘김"을 그대로 하려면 순서를 바꿔야 한다. (b) 알고리즘은 없는 자정(Sao_Paulo 2018-11-04 → 03:00Z, Beirut 2026-03-29 → 22:00Z 전날)과 두 번 자정(Havana 2026-11-01 → 04:00Z)을 "가장 이른 정시/15분 후보"로 맞게 구하는 것을 확인했다. 다만 후보 간격 판정("분 단위 오프셋 시간대")이 불분명하고(항상 15분으로 쓰면 되지만 적지 않음), 그날이 아예 없는 시간대(예: Pacific/Apia 2011-12-30)에서 후보가 없을 때 동작이 없다. 또 두 번 자정 날 반복되는 23시대가 다음 날 칸에 들어간다는 점을 적지 않았다. | `main.ts`에서 timeZone을 한 번 정해(`options.timeZone ?? Intl 기본값`) U4·U5·U8에 같이 넘긴다고 쓴다. 후보 간격은 항상 15분이라고 적고, 후보가 없으면 400(field from 또는 to)으로 처리하거나 다음 날 첫 순간을 쓴다고 정한다. 반복되는 시간대가 다음 날로 들어간다는 것을 BR61.2 해석으로 한 줄 적고 시험 숫자에 넣는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/nfr-design/performance-design.md > NFR1.63 | "스냅샷마다 이미 만들어진 IndexSlot"이라 했지만 `IndexSlot.timeline()`은 인텐트마다 처음 부를 때 만들고, 조각 슬롯은 스냅샷이 바뀔 때 새로 만들어진다. 그래서 설계 한계 규모(인텐트 2,000, 점 100,000)의 첫 요청은 모든 타임라인 만들기 + U5 번들 만들기를 한 번에 낸다. U4 자신의 같은 일(`/decisions/totals` 없음)이 1초 목표라 U8 1초(U5 포함)가 맞는다는 근거가 없다. 인텐트 키 목록을 꺼내는 길도 적혀 있지 않다(`IndexSlot.intents`는 private; 공개된 것은 `intentsOf(slot.snapshot)`이며 `Timeline` 타입은 U4 index.ts에서 내보내지 않아 ESLint "입구 파일만"과 부딪친다). | 요약 시험 기준을 "캐시 없음(첫 요청)"과 "있음"으로 나눠 적고, 첫 요청 예산이 U4 `full()`/타임라인 만들기 + U5 번들과 어떻게 맞는지 숫자로 한 줄 적는다(맞지 않으면 NFR1.63 첫 요청 목표를 조정). 키 목록은 `intentsOf(slot.snapshot)`을 쓰고 `Timeline` 타입은 `ReturnType<IndexSlot['timeline']>`로 얻는다고 적거나 U4 index.ts에서 타입을 내보낸다고 U4 변경 목록에 넣는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/nfr-design/traceability.json > upstream_ids / coverage | observability-requirements의 NFR6.69, NFR6.70, NFR6.71이 upstream_ids와 coverage에 없다(observability-design.md 본문에는 있음). 추적 검사에서 빠진 요구로 잡힌다. | 세 항목을 upstream_ids와 coverage에 observability-design.md 대상으로 더한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u8-reports-analytics/nfr-design/security-design.md > NFR2.45 CSP | (a) "U4 e2e 감시 도우미 재사용"이라 했지만 `watchCsp`는 `tests/e2e/u4-decisions-time/decisions.spec.ts` 안의 파일 내부 함수라 가져다 쓸 수 없다(공용 helper 폴더 없음). (b) "어디서도 fetch를 쓰지 않음"은 우리 코드 얘기이고 html-to-image는 자체적으로 img·배경 그림을 fetch로 읽을 수 있다(같은 출처는 `default-src 'self'`로 통과, `data:` URL은 건너뜀). 보고 영역에 외부·`data:` 이미지가 없다는 가정이 적혀 있지 않다. (c) `vite.config.ts`와 `app.ts` 주석("이미지 완화는 필요 없어 끔", `assetsInlineLimit 0`는 data: URI를 안 만들어 CSP가 열 필요 없음)이 바뀌는 것을 정정 목록에 넣지 않았다. | `watchCsp`를 `tests/e2e/helpers/csp.ts` 같은 공용 파일로 옮기고 U4 spec이 그것을 가져오게 한다고 적는다(U4 시험 변경 목록에 포함). 보고 영역은 외부 이미지 없이 CSS·SVG만 쓴다는 전제와 e2e에서 `fetch`·XHR 요청 0건 확인을 더한다. 두 주석을 "U8 내보내기만을 위한 `img-src data:` 예외"로 갱신한다고 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조: `src/server/u3-hierarchy-people/directory.ts` | 조직·프로젝트 목록 `listProjects()`는 있으나 snapshotId 없음, `peopleView()`만 snapshotId | 첫 Major의 근거 |
| 코드 대조: `src/server/u4-decisions-time/index.ts`, `u5-cost/index.ts`, `u6-governance/index.ts` | `IndexSlot.snapshotId`, `SummaryAnswer.view.snapshot`, `Judgement.snapshotId`/`GovernanceView.snapshot` 있음, U5 `timeZone` 공개 | U4·U5·U6 쪽 비교는 가능, 꺼내는 길만 적으면 됨 |
| 코드 대조: `vite.config.ts`, `dist/web/.vite/manifest.json`, `scripts/check-bundle.mjs` | `build.manifest: true` 이미 켜짐, 조각 이름은 `chunk.name`으로 이미 판정, 키는 root(`src/web`) 기준, 화면 등록은 정적 import | 둘째 Major의 근거. `manifest`와 `name` 방식은 그대로 쓸 수 있음 |
| 코드 대조: `src/server/http/app.ts` CSP | `default-src 'self'`로 `connect-src` 없음, `img-src` 없음(→ default) | `img-src 'self' data:` 한 줄 추가는 data:image/svg+xml 그리기에 충분 |
| 코드 대조: `vitest.config.ts` | thresholds 경로 방식과 프로젝트 include 방식이 설계와 같은 모양 | NFR9.15 설계는 구현 가능 |
| traceability 대조 | NFR6.69~NFR6.71이 nfr-design/traceability.json에 없음 | 위 Minor |

### Summary

CSP 한 줄, 커버리지·ESLint 설정, 시간대 경계 알고리즘(없는 자정·두 번 자정 기대 숫자 포함)은 지금 코드와 맞고 구현 가능하다. 다만 스냅샷 맞추기(U3 결과에 snapshotId가 없음)와 묶음 검사(manifest 키·표지 글자)는 설계 그대로면 구현자가 추측해야 하므로 Code Generation 전에 고치기를 권한다. Major 둘은 허용 한도(2개) 이내라 READY로 판정한다.

READY
