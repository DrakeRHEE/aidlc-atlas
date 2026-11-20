## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-20
**Iteration:** 1

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u45-briefing-export-diff/infrastructure-design/traceability.json > upstream_ids, coverage | NFR 설계와 NFR 요구사항에 있는 U45 id 가운데 NFR1.454(보고 절 자기 폴링), NFR2.452(근거 id 꼴), NFR2.456~2.459, NFR7.451(의존 0줄), NFR8.453(`briefing` 경로 16,384B와 `briefing-diff` 후속), NFR8.454(`report-export` 150KB), NFR12.451(캡처)이 빠져 있다. 내용은 cicd-pipeline.md의 묶음 (c)·(d), 새로 도는 판정, monitoring-design.md 캡처 줄에 이미 있다. 그래서 '모든 id가 덮였다'는 표가 실제보다 적게 보인다. 특히 NFR8.453은 이 단위에서 가장 여유가 작은 묶음 몫(남은 1,039B, 상단 16,395B)이라 추적에서 빠지면 안 된다. | 빠진 id 열한 개를 upstream_ids와 coverage에 더하고 target을 해당 절(묶음 (c), (d), 새로 도는 판정, monitoring-design.md 캡처)로 적는다. NFR1.338은 지금처럼 N/A로 둔다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u45-briefing-export-diff/infrastructure-design/infrastructure-specification.md > 3절 '보고 영역을 보는 기존 명세', cicd-pipeline.md > 2절 e2e 행 | 보고 화면을 여는 기존 명세는 U8·U41만이 아니다. U13 `charts.spec.ts`, U21 `spread-polish.spec.ts`, U25 `report-chips.spec.ts`, U38 `shared-components.spec.ts`(`/reports`에서 axe와 h1 개수), U46 `empty-states.spec.ts`(빈 기간 `/reports`)도 같은 화면을 읽는다. 뒤의 둘(U38, U46)은 U45보다 뒤에 돌거나 같은 첫 서버를 쓴다. 빈 기간 보고에서 절이 보이는지, 절 제목의 수준이 axe heading-order를 깨지 않는지가 문서에 없다. 전체 e2e를 돌리므로 잡히기는 하지만, 그래서 '기존 U8·U41이 그대로 녹색'이라는 확인 범위가 실제보다 좁다. | 기존 명세 목록에 U13·U21·U25·U38·U46을 더하고, 빈 기간 보고에서 절이 그려지는지 여부와 제목 수준(h2 이하, h1 개수 1 유지)을 한 줄로 적는다. 기준선 단계에서 이 명세들의 상태도 함께 재게 한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u45-briefing-export-diff/infrastructure-design/infrastructure-specification.md > 3절 '차이 카드와 최악 크기는 page.route로 만든다' | 첫 서버(샘플 모드)에서는 조직 GET이 브리핑 없는 상태를 돌려준다(U44 e2e 확인). 그래서 `page.route`는 `route.fetch()`로 받은 답에 `diff`만 얹을 수 없고, 근거 사실·문장·판정을 갖춘 done 답 전체를 시험이 지어내야 한다. 그 답의 출처(고정 지어낸 값을 시험 파일에 둘지, 둘째 서버의 실제 done 답을 가져와 바꿀지)와 계약 형태 검증 방법이 없다. 모양이 계약과 어긋나면 카드·절 시험이 서버가 못 내는 답 위에서 통과한다. 차이 카드 장면의 axe 두 테마도 NFR3.451 대상에 적혀 있지 않다(보고 절만 적힘). | 지어낸 답을 만드는 헬퍼 하나와 그 출처를 적고, 그 답을 C50 계약 타입으로 선언해 어긋나면 타입 검사에서 실패하게 한다. 차이 카드(펼침 열림)의 axe 두 테마를 e2e 장면에 더한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u45-briefing-export-diff/infrastructure-design/cicd-pipeline.md > 1절 3단계 '다시 재기' | 판정선 대조는 Node 22·24 숫자로 해야 하는데(team.md), 이 컴퓨터에는 Node 26만 있고(`node -v` v26.13.0, Homebrew `node@26`) 버전 관리자가 없다. 방법이 적혀 있지 않아 단계를 그대로 따를 수 없다. 앞선 U44 문서도 같은 문장이라 고쳐진 적이 없다. | Node 22·24를 얻는 방법(예: `npx -p node@22 node scripts/check-bundle.mjs`)을 한 줄로 적거나, 얻을 수 없으면 'Node 26 숫자 + 약 600B'로 판단하고 CI 확인으로 넘긴다고 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u45-briefing-export-diff/infrastructure-design/infrastructure-specification.md > 3절 '둘째 서버(흉내)' | 둘째 서버 순서는 `enableFakeBriefing` → 조직 POST인데, POST 본문은 `packHash`가 필요하다(routes.ts C52 본문 검사). 이를 얻으려면 먼저 조직 GET이 필요하다. U44는 미리보기 창과 [보내기]로 이 일을 했다. 문서는 'POST(이미 있으면 200 done)'만 적는다. 또 U44 마지막 장면이 남긴 조직 항목이 있으면 `resetFakeBriefing` 뒤 다시 켜도 done이 읽히므로 괜찮지만, 이 명세를 단독으로 돌리면 항목이 없다. 두 길이 모두 통과하는지는 문서가 말하지 않는다. | GET으로 `packHash`를 읽어 POST하고 202면 done까지 기다리는 헬퍼 순서를 적고, 항목이 있든 없든 같은 단언이 통과함을 한 줄로 밝힌다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `.github/workflows/ci.yml` 읽기 | verify·e2e 작업 Node 22·24, `npm audit` 별도 | 문서의 '작업 다섯' 설명과 맞다. CI는 바꾸지 않는다는 말도 맞다. |
| `playwright.config.ts` 읽기 | 서버 4781·4782, `workers: 1`, `fullyParallel: false` | 알파벳 순서 가정이 맞다. u44 → u45 → u46 → u5 순이고, 둘째 서버를 쓰는 앞 명세(U32·U33·U35·U36·U42·U44)는 모두 u45보다 앞이다. |
| `vitest.config.ts` 읽기 | PATH_TARGETS 항목 92개, perf 포함 10파일(U9 `trace-scale` 포함), server include에 U44까지 한 줄씩 | 'PATH_TARGETS 92 → 94'와 'perf 10파일 그대로'가 맞다. 새 순수 시험을 `server/**/*.test.ts`에 두는 방식은 U42~U44 선례와 같다. 새 줄의 소유 단위가 U45 하나라 U45 단독 실행 95% 확인 절차도 맞다. |
| `scripts/check-bundle.mjs` 읽기 | `ENTRY_GZIP_LIMIT` 709,610B, `CHART_CHUNKS` 항목은 `{name, limit}`뿐이고 `forbid` 필드는 없음, vite의 `isAnomaliesModule` 있음 | 판정선 705,473B(704,973 + 500)는 한도 안이다. `forbid`와 `briefing-report` 줄은 새로 더하는 것이라 U43 `check-bundle-u43.test.ts` 방식의 시험이 실제로 필요하다(문서에 이미 있음). |
| `service.ts` `decide()` 읽기 | 같은 키가 있으면 done이고 `regenerateAllowed`는 allDropped일 때만 | 같은 데모 데이터로는 묶음 해시가 같아 새 항목이 생기지 않으므로, 실제 재생성으로 차이를 만들 수 없다는 문서 설명이 맞다. 차이 카드를 `page.route`로 만드는 선택은 옳다(R-03은 그 답의 출처 문제). |
| `tests/e2e/helpers/briefing.ts`, `u44 org-briefing.spec.ts` 읽기 | U44는 첫 서버를 읽기만 하고, 둘째 서버는 각 장면 앞뒤로 `resetFakeBriefing`, 마지막 장면이 조직 done 한 건을 남김 | U45가 첫 서버를 읽기만 한다는 가정과 둘째 서버 상태가 뒤 명세에 닿지 않는다는 설명이 맞다. 조직 done이 이미 있을 수 있다는 문서 설명도 맞다(R-05는 순서 설명 부족). |
| `u8 reports.spec.ts`, `u41 reports-cost.spec.ts` 읽기 | U8은 Markdown을 `toContain`으로만 확인, U41은 `u8-report-area .atlas-metric` 다섯 개가 24px | 문서의 두 설명이 맞다. 보고 절에 `atlas-metric` 클래스를 쓰지 않는다는 결정은 필요하다. 다만 같은 화면을 읽는 다른 명세는 목록에 없다(R-02). |
| `eslint.config.js` 읽기 | 경계 메시지 56개, `u11ScreenBoundary`가 U3 `slots.tsx`만 예외, U8 웹 블록의 금지 목록에 `slots.tsx` 없음 | '메시지 56 그대로'와 'U8 → U3 slots 가져오기는 금지 목록 밖'이 맞다. |
| traceability.json 대조 | NFR 설계·요구사항의 U45 id 29개 중 열 하나가 빠짐 | R-01. |

### Summary

인프라 명세와 CI 파이프라인은 실제 설정(서버 두 개, 단일 작업자, PATH_TARGETS 92 → 94, perf 10파일, 진입 한도 709,610B와 판정선 705,473B)과 맞고, 같은 데모 데이터로는 차이를 만들 수 없다는 근거(`decide()`)도 맞아서 `page.route` 방식은 실행 가능하다. 새로 드러난 것은 Major 1(추적표 id 열한 개 누락)과 Minor 4(기존 e2e 범위, 지어낸 답의 출처, Node 22·24 얻는 법, 둘째 서버 POST 순서)이며, Major가 2개 이하라 READY다.
