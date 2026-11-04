# 코드 요약 — U8 보고와 분석

> 입력: `code-generation-plan.md`(승인됨, 13단계), `unit-test-instructions.md`, `functional-design/`(entities.md, rules.md BR61~BR69, functional-spec.md W34~W36·4절 API·6절 기준·9절 가장자리 경우, functional-design-questions.md Q1~Q4 모두 A), `nfr-requirements/`(tech-stack-decisions.md 포함), `nfr-design/`(logical-components.md 변경 목록, reliability-design.md의 `attempt()`·`dayStartMs`·NFR8.8 고정 경우, performance-design.md의 묶음 검사, security-design.md), `infrastructure-design/cicd-pipeline.md`(샘플 조각 순서·사람 연결·기존 시험 목록·끝-끝), `inception/contract-design/contract-summary.md`(C8·C12의 U8 문단, C13), 이 단계에서 돌린 시험·검사 결과.

## 만든 것

| 영역 | 파일 | 내용 |
|---|---|---|
| 공유 계약 | `src/shared/contracts/{reports,index,demo}.ts` | `PeriodSummary`(`period { from, to, timeZone }`, `dataMode`, `generatedAt`, `hasActivity`, `totals`, `byOrg`, `completedWithoutTime`), `SummaryMetrics`, `OrgSummaryRow`, `BottleneckRow`(`otherClosedWaits` 포함), `QualityBucket`(`bucketStart`·`bucketEnd`, 심각도 넷), `OrgComparisonRow`, `RuleGroup`, `RuleSpaceCount`, 분석 응답 넷과 `AnalyticsData`, `ANALYTICS_KINDS`(4개), `REPORT_PRESETS`, `DefaultPeriod`, `ReportMeta`(C1 Meta + `timeZone` + 요약만 `defaultPeriod`), 필드 순서 상수 `REPORT_REQUIRED_FIELDS`, 입력 한계(`REPORT_MIN_DATE`·`REPORT_MAX_DATE`·`MAX_TIME_ZONE_LENGTH`·`TIME_ZONE_PATTERN`), 달력 순수 함수(`addDays`, `mondayOf`, `monthEndOf`, `reportPresetRange`, `dateInZone` — 서버와 화면이 같이 씀). `DemoGuideConfig`에 선택 필드 `reportPeriod` |
| C12 기간 함수 | `src/shared/time-rules/{segments,totals,index}.ts` | 입구에서 `runWaits` 내보냄, `waitEntries(run, now)` → `{ start, end, open, closedBy }[]`(runWaits와 같은 자르기·합치기, 원본 열림·closedBy 유지, 없으면 null), `periodRunTotal(run, now, startMs, endMs)`(skipped 0, 실행 구간과 합친 대기를 [startMs, endMs)로 자름), `periodIntentTotal(runs, …)`(approved + 끝나지 않은 실행). 기존 함수는 그대로이고 `mergeWaitsKeepingCloser`를 모듈 안에서 내보내기만 함(입구에는 없음) |
| 기간 | `src/server/u8-reports-analytics/calc/period.ts` | `checkPeriodQuery`(둘 다 또는 없음, 실제 날짜, 2000~2100, from ≤ to, timeZone = 서버, 기간 없는 분석에 날짜 → field from), `defaultPeriod`(샘플 모드 + 쓸 수 있는 `reportPeriod` → custom·sample, 아니면 서버 시간대 오늘의 지난주·today), `dayStartMs`(UTC 자정 ±1일, 15분 간격 후보 중 그 시간대 날짜가 같은 가장 이른 순간, 없으면 null → 400), `periodBounds`, 주·달 칸 `buckets`·`bucketIndexOf`(이진 검색)·`granularityOf`(92일 이하 주) |
| 요약·분석 계산 | `calc/{inputs,summary,bottleneck,quality,org-comparison,rule-spread}.ts` | BR62.1~BR62.6(완료·진행·completedWithoutTime, C12 기간 합, U4 `isHumanDecision`, U5 org 요약 센트 붙이기, 조직 줄 = U3 이름 순·미분류 끝·활동 없는 조직 0), BR64(waitEntries로 결정으로 끝난 대기만 평균, 열린 대기·기간 뒤에 끝난 대기 = openWaits, 결정 없이 끝남 = otherClosedWaits, GATE_REJECTED = 변경 요청, 정렬), BR65(REVIEW_COMPLETED 판정, GATE_APPROVED의 지적 처리만, 심각도 넷, 커버리지 'none'), BR66(보관 제외 인텐트 수·완료율 U5 반올림·C12 `intentTotal` 평균, U6 판정 칸 줄로 적용률·확인 불가 줄), BR67(team·project·phase의 `learnedAt` 줄, NFKC·소문자·공백·끝 마침표 정규화, 스페이스 한 번만, 정렬). 모두 시계를 읽지 않음(ESLint) |
| 입구·스냅샷 맞추기 | `src/server/u8-reports-analytics/index.ts` | `ReportsAnalytics`: 요청마다 `now` 한 번, `attempt` 반복(처음 snapshotId → U4 `view()`·U5 `summary({ level: 'org', from, to })`(요약만)·U6 `view()`(조직 비교만)·U3 `listProjects()` 기다림 → U4 `slot.snapshotId`, U5 `answer.view.snapshot.snapshotId`, U6 `view.snapshot.snapshotId`, 모든 await 뒤 `store.get().snapshotId` 비교 → 그 뒤 await 없음), 5번 넘으면 409. 분석 캐시 (snapshotId, kind, from, to) 최근 8개(Map 순서로 오래된 것부터 버림), 새 스냅샷이면 비움. 스냅샷마다 감사 기록 시각 정렬 배열 한 번 만듦. U3~U7은 구조 타입 입구(`DecisionsDoor`, `CostDoor`, `GovernanceDoor`, `DirectoryDoor`)로 받음 |
| 라우트·등록 | `routes.ts`, `register.ts`, `src/server/main.ts` | `GET /reports/summary`, `GET /analytics/:kind`(넷, 그 밖·tool-links 404), querystring 스키마 + `attachValidation`(스키마 오류도 field 이름만, 모르는 query 이름 → 400 field `query`), meta `timeZone`·`defaultPeriod`, 로그 `report-built`(debug)·`report-slow`(500ms 초과 info)·`report-invalid-input { field }`(warn)·`report-retry-exhausted { kind }`(info). `main.ts`: `options.timeZone ?? Intl 기본값`을 한 번 정해 U4·U5에 넘기고 U8에는 `u5.ledger.timeZone`, `createU6` 결과를 변수로 빼서 `governance`를 U8에 넘김, U7 `loadReportPeriod(appRoot, logger)`, U8 등록 |
| 앞 단위 더하기 | `src/server/u4-decisions-time/index.ts`, `src/server/u7-demo/{featured,index}.ts`, `src/server/http/app.ts`, `vite.config.ts` | U4 `export type { Timeline }` 한 줄. U7 `parseReportPeriod`·`loadReportPeriod`(파일을 따로 느슨하게 읽음, 없거나 깨지면 null, `reportPeriod`가 있는데 못 쓰면 warn `invalid-report-period` — `loadDemoGuide` 반환 모양 그대로). CSP `img-src 'self' data:` + 주석, `vite.config.ts` `assetsInlineLimit` 주석 |
| 보고 화면 | `src/web/u8-reports-analytics/{ReportsPage,PeriodPicker,SummaryTab,BottleneckTab,QualityTab,OrgComparisonTab,RuleSpreadTab}.tsx`, `{api,paths,format,messages,use-report-request,register}.ts`, `export-notices.tsx` | 라우트 `/reports`, 메뉴 '보고'(order 38), 탭 다섯(주소 `tab`), 기간(주소 `preset`·`from`·`to`, 기간 없으면 먼저 요약을 기간 없이 불러 `replaceState`로 주소 채움 — 뒤로 가기 고리 없음), 프리셋은 meta.timeZone의 오늘, '샘플 기준 기간' 표시, 탭마다 자기 API만(AbortController로 이전 요청 취소), 요약 머리 줄·카드 다섯·조직 표·각주·빈 상태 + 진행 줄, 병목 정렬 둘, 품질 막대(`role="img"` + 값 글자 aria-label) + 표 + '커버리지 정보 없음', 조직 비교 '—'와 이유, 규칙 확산 묶음('N개 스페이스', 펼치면 팀 화면 링크)과 스페이스별 수. 내보내기 실패 알림은 등록의 `useNotices`로 앱 틀 Flashbar에, 성공은 Cloudscape `LiveRegion` |
| 내보내기 | `src/web/u8-reports-analytics/export/{escape,csv,markdown,filename,pages,download,render}.ts` | Markdown 이스케이프(아래 계획과 다른 점 1), CSV(수식 막기 → RFC 4180 따옴표, BOM·CRLF, `row_type` 열, en 'Total'·'Unassigned'), Markdown 본문(머리 줄·숫자·조직 표, 샘플·이 저장소 기록 안내 줄), 파일 이름, `pageSlices`(A4 가로 비율, 그림 한 장 16,000px 한계, PNG 가능 여부), 내려받기(Blob URL + `<a download>` + 1초 뒤 revoke). `render.ts`만 html-to-image·jsPDF를 가져옴: `toCanvas(skipFonts, pixelRatio 2, 흰 배경)`, PNG는 `canvas.toBlob`, PDF는 쪽마다 `toCanvas` + `addImage` + `output('blob')`, 그리는 동안만 라이트 모드(`applyMode`), `fetch` 없음. 화면은 `import()`로만 부름 |
| 샘플 조각 | `scripts/make-demo-audit.mjs`, `demo/workspaces/insights/.../261006-dashboard-filters/**`, `intents.json`, 두 스페이스 `memory/project.md`, `demo/demo-guide.json`, `demo/people-mapping.json` | `DEMO_INTENTS` 맨 끝(billing 뒤)에 `261006-dashboard-filters`(feature, 2026-10-06T01:00Z 시작, costs true, 클론 둘, 두 번째 `startOffsetHours: 420` → 마지막 기록 2026-10-23T22:07Z = 서울 10-24): requirements-analysis 리뷰 NOT-READY → READY, 승인 지적 Major 1·Minor 2, user-stories 변경 요청 1. 그 항목만 쓰는 선택 필드 `reviewVerdicts`·`findings`(없으면 기존 경로와 같은 호출 순서). 지어낸 상태 파일·`intents.json` 줄, orders/default·insights/default `project.md`(같은 학습 규칙 한 줄 — 글자는 공백·끝 마침표만 다름 — + 각자 한 줄), `reportPeriod: { from: '2026-10-01', to: '2026-10-31' }` |
| 묶음 검사 | `scripts/check-bundle.mjs`, `scripts/check-bundle.d.mts`, `vite.config.ts` | Rolldown 그룹 `report-export`(html-to-image·jspdf, `includeDependenciesRecursively: false`). `checkChunks(manifest, readFile)` 순수 함수 + 실행 부분: 기존 markdown 검사 그대로, report-export 정확히 하나·gzip 150KB 이하·라이브러리 표지 글자 있음, 출발점(`isEntry`)에서 정적으로 닿는 조각에 report-export·`render.ts`·표지 글자가 없음, `render.ts`는 출발점의 `dynamicImports`로 닿음, 선택 의존 조각 목록과 진입 묶음 gzip 출력 |
| 설정·문서 | `package.json`·`package-lock.json`, `eslint.config.js`, `vitest.config.ts`, `README.md` | 의존 `html-to-image ~1.11.13`, `jspdf ~4.2.1`. ESLint: `src/server/u8-reports-analytics/**` 블록(fs 전부·process·네트워크 import, 전역 fetch 등, 동적 load, 런타임 RegExp 금지, U3~U7은 입구만), `calc/**` 시계 금지, U1~U7 서버 블록·`src/web/**`에 `u8Whole`, 웹에 U8 서버 금지, 두 라이브러리는 모든 서버 블록과 `src/web/**`에서 금지하고 `export/render.ts`만 풂(서버 블록은 `serverPaths()` 하나로 묶음). Vitest include·경로 기준 둘(95)·`coverage.exclude` render.ts. README: 보고 화면, 내보내기 네 형식(시스템 글꼴, CSV 앞 작은따옴표 이유), 사용 라이브러리(MIT 둘), CSP 예외 한 줄, 검사 명령 설명 |
| 시험 | `tests/u8-reports-analytics/**`, `tests/e2e/u8-reports-analytics/reports.spec.ts`, `tests/e2e/helpers/csp.ts` | 아래 시험 표 |

전체 경로 목록은 `source-manifest.json`에 있다.

## 주요 결정

- **서버 시간대 출처 하나**: `main.ts`가 시작 때 한 번 정한 값을 U4·U5에 넘기고, U8은 그 결과인 `CostLedger.timeZone`을 받는다(기존과 같은 Intl 기본값이라 U4·U5 결과는 그대로).
- **U4 인텐트 목록**: performance-design.md는 `intentsOf(slot.snapshot)`이었지만, U8은 이미 BR4.6 순으로 정렬된 `snapshot.intents`(intentKey·projectKey·status)를 훑고 `slot.timeline(intentKey)`만 부른다. 같은 인텐트 집합이고 U4 함수를 더 부르지 않는다. 조직은 U3 `listProjects()`의 projectKey → orgKey(관리자 지정 반영)로 정한다.
- **처음 활동·활동 여부**: U4 타임라인의 점이 아니라 스냅샷 감사 기록 전체의 Timestamp로 판단한다(BR62.2·BR62.7 정의). 스냅샷마다 인텐트별 정렬 배열을 한 번 만들어 기간마다 이진 검색한다.
- **completedWithoutTime**: 상태가 complete인데 끝난 단계 실행이 하나도 없는 인텐트 중, 처음 활동이 기간 끝 전이거나 감사 기록이 없는 것을 센다(기간과 상관없는 인텐트까지 매번 세지 않도록 한 해석).
- **분석 요청 순서**: 규칙 확산은 U4를 기다리지 않고(U3 이름만), 조직 비교만 U6를 기다린다.
- 새 의존은 계획의 둘뿐이다. 바인딩은 그대로 `127.0.0.1`이고 비밀 값은 없다. 저장소에 들어간 샘플 값은 모두 지어낸 값이다(U1 `demo-data.test.ts`가 새 파일까지 검사해 통과).

## 계약에 더한 것 (코드 생성, 더하는 변경)

- C8: 위 공유 계약 줄의 상수·타입(`REPORT_REQUIRED_FIELDS`, `ANALYTICS_KINDS`, `PERIOD_ANALYTICS`, `REPORT_PRESETS`, 입력 한계 상수, `ReportMeta`, `AnalyticsData`, `RuleSpaceCount`, `LearnedRuleFile`(기존 `RuleFile`과 이름이 겹쳐 따로 둠)), 달력 순수 함수. meta는 C1 Meta + `timeZone`(+ 요약의 `defaultPeriod`)이다 — functional-spec 4절의 `dataVersion`은 서버 필드가 아니라 화면 앱 틀의 값이라 meta에 넣지 않았다. 400의 `details.fields`는 `[{ field, reason: 'invalid' }]`, 모르는 query 이름의 field는 `query`.
- C12: `WaitEntry` 타입, `PeriodRunTotal` 타입.
- C8(U7): U7 입구 `loadReportPeriod(appRoot, logger)` → `{ from, to } | null`, 타입 `ReportPeriodDates`.
- `StartOptions.timeZone?`(시험용 선택 필드, `main.ts`).

`contract-summary.md` C8·C12·C13에 이 내용을 적는 일은 이 단계 범위 밖이라 남겨 두었다(아래 열린 질문).

## 계획과 다른 점

1. **Markdown 이스케이프 4단계 더함**: NFR2.43의 세 단계(역슬래시, 구문 글자, 줄바꿈)만으로는 링크가 남았다. 시험이 U4와 같은 처리기(react-markdown + remark-gfm)로 그려 보니 GFM 자동 링크가 이스케이프를 푼 뒤의 글자에서 `https://…`, `www.…`, `이름@도메인`을 링크로 만들었다(역슬래시로는 막을 수 없음, 시험으로 확인). 그래서 ④ `:`·`@` 뒤와 'www'와 뒤의 마침표 사이에 보이지 않는 단어 결합자(U+2060)를 넣는다. 화면에 보이는 글자는 같고, 결과에 a·img·script 요소 0, 표 칸 수 그대로(시험). NFR2.43·BR63.2 문서의 규칙은 고치지 않았다(열린 질문).
2. **파일 더함**: `calc/inputs.ts`(계산 입력 타입·정렬·퍼센트·금액 글자), `export/download.ts`(내려받기 — Markdown·CSV도 쓰므로 render.ts 밖에 둠), `format.ts`(화면과 파일이 같이 쓰는 숫자 모양), `paths.ts`, `use-report-request.ts`(AbortController로 이전 요청 취소 — U3 `useRequest`는 취소가 없음), `export-notices.tsx`, `scripts/check-bundle.d.mts`(시험의 타입), 시험 도우미 `tests/u8-reports-analytics/web/{export-helpers,helpers}.ts`.
3. **jsPDF 필수 의존의 자리**: 그룹이 두 라이브러리만 담고 `includeDependenciesRecursively: false`라, jsPDF가 정적으로 가져오는 `@babel/runtime`·`fflate`·`fast-png`는 `report-export`가 아니라 `render` 조각(gzip 23.9KB)에 들어갔다. 둘 다 `import()`로만 닿아 첫 화면에는 없다. 내보내기 경로 전체는 gzip 약 130KB(report-export 106.3 + render 23.9).
4. **사람 연결**: cicd-pipeline.md는 "insights의 기존 지어낸 사람 둘"이었지만 insights 클론은 둘 다 한 사람(`p-3c5d8e1f6a73` park seoyeon)에 이어져 있었다. 첫 클론은 그 사람에, 둘째 클론은 기존 지어낸 사람 Kim Minji(`p-0d3a7c1e5b21`)에 이었다. 미확인 클론 수는 그대로(3)지만, U3 끝-끝 시험의 Kim Minji 매핑 연결 수가 2 → 3이 되었다(아래 목록).
5. **기존 시험 목록이 예상과 다름**: cicd-pipeline.md 9번이 예상한 U2 `reread`·`extras`, U3 화면·`cache`·`assignments`, U4 화면·서버, U5 서버 `money`, U6, U7 `scale`·화면 시험은 바뀌지 않았다(그런 단언이 없거나 새 인텐트의 영향을 받지 않음). 바뀐 것은 아래 목록 15개 파일이다. U5 샘플 합계는 $118.11 → $141.74(새 인텐트 $23.63)로 끝-끝 시험만 바뀌었다.
6. **설계 한계 규모 시험의 대역**: 4만 단계 실행·10만 점을 실제 U4 감사 기록 해석으로 만들지 않고, U4 입구 대역이 인텐트마다 처음 부를 때 타임라인을 만들어 두는 방식(IndexSlot과 같은 지연 생성)으로 쟀다. U5·U6도 대역(합성 센트 요약, 20만 칸 줄 판정 배열)이다. U4 타임라인 해석·U5 묶음 만들기의 시간은 그 단위의 시험이 이미 잰다. 그래서 "첫 요청 2초"에는 실제 U4·U5 첫 빌드 시간이 들어 있지 않다.
7. **조직 3개 확인(이 저장소 포함)**: functional-spec 6절의 "U7 임시 앱 루트로 조직 3개" 서버 시험은 계획의 시험 목록에 없어 쓰지 않았다(조직 비교는 샘플의 조직 2 + 미분류로 서버·끝-끝 시험).
8. **기간 400 표시**: 기간 고르기의 FormField 오류 칸이 아니라 탭 영역(기간 고르기 바로 아래)에 '기간 값이 올바르지 않습니다'를 보인다. 화면은 서버가 준 날짜만 보내므로 정상 흐름에서는 생기지 않는다.
9. **W34 3번(시간대가 다를 때 한 번 다시 부름)**: 사람이 프리셋을 고른 뒤 응답의 meta.timeZone이 그때 쓴 시간대와 다르면 날짜를 다시 만들어 주소를 한 번 바꾼다. 이 경로를 확인하는 화면 시험은 없다(시험 수 8 유지).
10. **라이트 모드로 그리기**: 다크 모드에서 PDF·PNG를 누르면 그리는 동안(1초 안팎)만 Cloudscape `applyMode(Light)`로 바꿨다가 되돌린다. 그동안 화면이 잠깐 밝아진다.
11. **품질 막대 글자**: 막대의 값 글자(aria-label)에 Critical을 따로 넣었다(문구 `{critical}`).
12. **메뉴 순서**: '보고' order 38(U6 '사내 문서'와 같은 값, 등록 순서로 그 뒤).
13. **작업 규칙 위반(결과 영향 없음)**: (a) U1 시험 네 파일(`demo-data`, `limit`, `org-directory`, `routes`)의 기대값을 한 번 `sed -i`로 고쳤다(지시: 파일 고치기는 파일 도구로만). 고친 내용은 아래 목록과 같고 시험으로 확인했다. (b) 빈 heredoc 명령 두 번(`cat >> totals.ts` 빈 입력 — 내용 변화 없음, `cat > /dev/null`), (c) `.scratch/md-probe.test.ts`를 빈 파일로 한 번 만들었다가 지웠고(사용자 파일은 건드리지 않음), 시험 폴더에 임시 탐색 시험 파일 하나를 만들었다 지웠다. (d) `npm run verify` 출력을 `test-results/u8-verify.log`(git 무시)로 한 번 보냈다가 지웠다. 저장소 밖에 남은 파일은 없다.
14. **`npm run verify` 한 번에 통과하지 못함**: 첫 단계 `prettier --check .`가 이 작업 전부터 있던 추적 안 된 `.scratch/u8_plan_body.md`(조정자의 임시 파일, 이 작업이 만들지 않음) 하나 때문에 실패했다. 그 파일은 고치지 않았고, 나머지 단계를 같은 순서로 따로 돌려 모두 통과했다: `eslint .`, `.scratch/`를 뺀 추적·새 파일 전부의 `prettier --check`, `typecheck`, `demo:audit:check`, `npm test`, `npm run test:e2e`, `check:bundle`(아래 시험 표).

15. **BR62.1 completedWithoutTime 범위**: rules.md BR62.1은 "완료인데 completedAt이 하나도 없으면 completedWithoutTime"만 적었다. 코드는 그런 인텐트 중 처음 활동이 기간 끝 전이거나 감사 기록이 없는 것만 센다(기간 전체가 처음 활동보다 앞이면 세지 않음). 리뷰 뒤 조정자가 BR62.1을 이 동작에 맞추기로 했고, `summary.test.ts`에 이 동작을 고정하는 시험을 더했다(아래 리뷰 뒤 고친 것 2).

## 바꾼 기존 시험 (기대값만, 확인 수 유지)

| 파일 | 바뀐 것 |
|---|---|
| `tests/u1-walking-skeleton/server/demo-data.test.ts` | 시험 이름 '9 intents', intents.json 상태 8 → 9, 완료 3 → 4, 상태 파일 8 → 9 |
| `tests/u1-walking-skeleton/server/limit.test.ts` | insights 인텐트 2 → 3 |
| `tests/u1-walking-skeleton/server/org-directory.test.ts` | demo-data 인텐트 2 → 3, 인텐트 합 8 → 9 |
| `tests/u1-walking-skeleton/server/routes.test.ts` | `/intents` 8 → 9 |
| `tests/u1-walking-skeleton/web/app-shell.test.tsx` | 등록 단위 목록에 `u8-reports-analytics` |
| `tests/u1-walking-skeleton/web/helpers/fake-api.ts` | `/reports/summary`·`/analytics/{kind}` 분기(활동 없는 요약, 빈 분석, 더하기만) |
| `tests/u2-ingestion/server/demo-audit.test.ts` | 생성 파일 9 → 11, `DEMO_INTENTS` 8 → 9 |
| `tests/u3-hierarchy-people/server/build.test.ts` | demo-data 인텐트 2 → 3, 인텐트 8 → 9 |
| `tests/u3-hierarchy-people/server/demo-mapping.test.ts` | 감사 기록 클론 9 → 11(연결 안 된 클론 목록 그대로) |
| `tests/u3-hierarchy-people/server/routes-hierarchy.test.ts` | 대시보드 인텐트 8 → 9 |
| `tests/e2e/u1-walking-skeleton/skeleton.spec.ts` | 행 수 8 → 9(6곳)와 시험 이름, demo-data 거르기 2 → 3 |
| `tests/e2e/u2-ingestion/ingestion.spec.ts` | 행 수 8 → 9(7곳) |
| `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts` | 대시보드 인텐트 8 → 9, demo-data 인텐트 목록 2 → 3, Kim Minji 매핑 연결 2 → 3 |
| `tests/e2e/u4-decisions-time/decisions.spec.ts` | `watchCsp`를 `tests/e2e/helpers/csp.ts`에서 가져옴(함수 내용 그대로) |
| `tests/e2e/u5-cost/cost.spec.ts` | 샘플 합계 $118.11 → $141.74(상수·시험 이름·머리 주석·API `141.74`), 비용 기록 마지막 시각 주석, 2026-08-01~10-31 순위에 dashboard-filters |

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u8-reports-analytics` | 14개 파일 76개 통과 — 서버 54(time-rules 7, period 8, summary 8, analytics 8, routes 8, scale 3, privacy-log 2, csp 1, lint-boundaries 4, check-bundle 5), DOM 없는 화면 14(export 8, pages 4, i18n 2), 화면 8(reports) |
| `npx playwright test tests/e2e/u8-reports-analytics` | 8개 통과 |
| `npx vitest run tests/u8-reports-analytics --coverage` | 시험 76개 모두 통과. U8 경로 기준 둘 충족: `src/server/u8-reports-analytics/calc/**` 줄 98.52%, `src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts` 줄 100%. 전체 줄 45.86%로 전체 기준 80%에서, `src/shared/time-rules/**` 40.35%·`src/server/u5-cost/ledger/**` 80.06%·`src/server/u6-governance/rules/**` 62.91%로 그 경로 기준 95%에서만 실패 — U8 시험만 돌려 U1~U7 파일이 덜 덮인 것(unit-test-instructions.md에 예고, 실패한 시험 아님, 기준값은 바꾸지 않음) |
| `npm run verify`(위 계획과 다른 점 14대로 단계별) | 린트(ESLint 통과, Prettier는 `.scratch/` 밖 모두 통과), 타입 검사 통과, 'demo audit logs match the generator', Vitest 141개 파일 797개 통과(U1~U7 721 + U8 76), 커버리지 줄 95.93%·문장 93.61%·분기 83.63%·함수 93.25%(기준 80%; time-rules 99.42%, u5 ledger 100%, u6 rules 98.33%, U8 calc 98.52%, U8 export 넷 100% — 경로 기준 다섯 모두 충족; U8 서버 전체 99.06%, U8 화면 전체 94.17%), Playwright 59개 통과(U1~U7 51 + U8 8), `check:bundle` 통과 |

- **진입 묶음**: `dist/web/assets/index-COhkyQOx.js` 1,570,848바이트(약 1,534KB), gzip 약 421.0KB(`check:bundle` 출력). U7 끝(1,539,193바이트, gzip 423,174바이트 — gzip 수치는 측정 방식이 달라 직접 비교하지 않음)보다 원본 31,655바이트 늘었다(보고 화면 코드). 진입 묶음에는 크기 기준이 없다.
- **`report-export` 조각**: `assets/report-export-*.js` 330.7KB 원본, **gzip 106.3KB**(기준 150KB). `render` 조각 73,944바이트, gzip 약 23.9KB.
- **jsPDF 선택 의존 조각(지연, 아무도 부르지 않음, 진입에서 정적으로 닿지 않음)**: `html2canvas-*.js`(199,409바이트, gzip 약 45.8KB), canvg `index.es-*.js`(150,949바이트, gzip 약 48.1KB), dompurify `purify.es-*.js`(29,023바이트, gzip 약 11.3KB).
- **고른 표지 글자**(실제 빌드에서 report-export 조각에만 있고 진입·render 조각에 없음을 확인): jsPDF `Invalid argument passed to jsPDF`, html-to-image `data:image/svg+xml;charset=utf-8`.
- **첫 `npm run audit`**(잠금 파일 전체): 종료 0 — high 0, critical 0, moderate 15(eslint·typescript-eslint의 minimatch 계열 개발 의존, 새 의존 html-to-image·jspdf와 그 의존에는 없음).
- 샘플 기준(서버 시험, Asia/Seoul, now 2026-11-04): 처음 기간 = 샘플 기준 기간(custom·sample), 완료 1(dashboard-filters), 진행 5, 비용 '60.99', 비용 제외 3, 사람 의사결정 55, 경과 약 1,139.2시간(대기 약 417.9시간 — 진행 중 단계가 기간 끝까지 들어감), 조직 줄 demo-data(완료 1·진행 1)·demo-platform(0·3)·미분류(0·1), 조직 줄 합 = 전체(반올림 전). 2026-08-01~09-30 완료 3, 2026-01-01~01-07 활동 없음. 끝난 샘플 인텐트 넷만 둔 스냅샷에서 전체 기간 요약의 경과·대기 = U4 `/decisions/totals`. 품질(10월, 주 칸) NOT-READY 1·Major 1·Minor 2, 규칙 확산 첫 묶음 = insights/default와 orders/default '2개 스페이스'(처음 배운 날 2026-10-08).
- 끝-끝(샘플 모드, 이 컴퓨터 시간대): 메뉴 '보고' → 요약이 1초 안, 조직 줄 셋, '샘플 기준 기간'; 활동 없는 기간 → 빈 상태·내보내기 넷 비활성; CSV(BOM·열 9개·조직 줄 3·total 줄)·Markdown(같은 완료 수) 각 300ms 안; PDF(`%PDF-`)·PNG(시그니처) 각 5초 안, 그동안 CSP 위반 0·앱 밖 요청 0·오류 알림 없음; 병목 변경 요청 1 이상, 품질 합 NOT-READY ≥ 1·Major 1·Minor 2와 '커버리지 정보 없음'; 조직 비교 셋; '2개 스페이스'; `/api/v1/analytics/tool-links` 404; 라이트·다크 axe 심각·중대 0(탭 다섯).
- 쓰고 실행하지 않은 시험은 없다. GitHub Actions 실행은 CI Pipeline 단계가 워크플로 파일을 만든 뒤라 아직 없다.

## 리뷰 뒤 고친 것 (리뷰 READY, Critical·Major 0, Minor 6)

1. **보이지 않는 글자를 코드에서 보이게**: `export/escape.ts`의 단어 결합자와 `export/csv.ts`의 BOM을 글자 그대로 두지 않고 `String.fromCodePoint(0x2060)`·`String.fromCodePoint(0xfeff)`로 쓴다(요청은 역슬래시 u 이스케이프 표기였지만 이 작업 환경의 파일 도구가 그 표기를 실제 글자로 바꿔 넣어, 같은 값을 코드 포인트로 적었다). 시험 셋(`export.test.ts` 두 곳, `reports.test.tsx` 한 곳)도 글자 대신 코드 포인트·바이트로 확인한다. README 내보내기 절에 "내보낸 Markdown은 `:`·`@` 뒤와 `www`와 마침표 사이에 보이지 않는 단어 결합자를 넣어 `.md`를 글자로 찾을 때 `a@b` 같은 검색어가 맞지 않을 수 있다" 한 줄.
2. **BR62.1 동작 고정**: `summary.test.ts`에 시험 1개 — 끝난 실행이 없는 완료 인텐트는 처음 활동이 기간 안이거나 그 전이면 셈(10월·11월 기간 1), 기간 전체가 처음 활동보다 앞이면 세지 않음(9월 0), 감사 기록이 없으면 늘 셈(1). 코드는 그대로(계획과 다른 점 15).
3. **다크 모드 되돌리기**: `render.ts`가 시작 때 `awsui-dark-mode`였는지 기억하고, 그리는 동안 라이트로 바꾼 뒤 `finally`에서 기억한 상태를 그대로 되돌린다(늘 Dark로 바꾸지 않음). 끝-끝 시험 1개: 다크로 바꾸고 PNG 내보내기 → PNG 시그니처, 낭독 문구, 다크 모드 그대로, CSP 위반 0.
4. **프리셋의 오늘**: `ReportsPage`가 처음 마운트 때 읽던 `Date.now()`를 없애고, `PeriodPicker`가 프리셋을 고르는 순간(onChange 안)에 시계를 읽는다(`now?: () => number`, 기본 `Date.now`). 화면을 자정 넘어 열어 둬도 오늘이 맞다.
5. **내보내기 경로 전체 크기**: `check-bundle.mjs`가 report-export와 render 조각의 gzip 합도 150KB 이하인지 보고 두 숫자와 합을 출력한다(실제 빌드: report-export 106.3KB + render 23.3KB = 129.7KB). 시험 1개(각 조각은 기준 아래지만 합이 넘으면 실패).
6. **기간 없는 품질 캐시**: 기간 없는 `quality`의 캐시 열쇠에 서버 시간대의 오늘 날짜를 넣었다. 요청은 "이번 달"이었지만, 마지막 칸의 `bucketEnd`가 오늘이라 날짜로 잡아야 날이 바뀔 때도 맞다(달이 바뀌면 새 달 칸도 생김). 기간이 있는 품질과 다른 분석의 열쇠는 그대로. `routes.test.ts`에 시험 1개(10-31 → 11-01로 시계를 옮기면 11월 칸이 생기고, 기간 있는 요청은 날이 바뀌어도 캐시 그대로).

다시 돌린 결과:

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u8-reports-analytics` | 14개 파일 79개 통과(76 + summary 1, check-bundle 1, routes 1) |
| `npx playwright test tests/e2e/u8-reports-analytics` | 9개 통과(8 + 다크 모드 PNG 1) |
| `npm run verify` | 한 번에 끝까지 통과(`.scratch/` 정리 뒤) — 린트·Prettier, 타입 검사, 샘플 감사 기록 검사, Vitest 141개 파일 800개 통과, 커버리지 줄 95.93%·문장 93.62%·분기 83.66%·함수 93.24%(time-rules 99.42%, u5 ledger 100%, u6 rules 98.33%, U8 calc 98.52%, U8 export 넷 100%), Playwright 60개 통과, `check:bundle` 통과(markdown gzip 46.8KB, report-export 106.3KB, 내보내기 경로 129.7KB, 진입 421.0KB) |

- 위 계획과 다른 점 14(verify가 `.scratch/` 때문에 한 번에 통과하지 못함)는 이제 해당하지 않는다.
- 새 파일은 없어 `source-manifest.json`은 그대로다. `traceability.json`의 대상도 그대로이고 센서를 다시 돌려 통과했다.

## Assumptions & Open Questions

- [assumption] PDF·PNG는 시스템 글꼴로 그려져 화면과 글자 모양이 조금 다르다(NFR2.45 `skipFonts`, README에 적음). 숫자와 글은 같다.
- 열린 질문: Markdown 이스케이프에 더한 4단계(U+2060, 계획과 다른 점 1)를 NFR2.43·BR63.2 문서와 `contract-summary.md`에 반영할지 조정자가 정한다.
- 열린 질문: 위 "계약에 더한 것"(C8 상수·타입·meta 모양·`details.fields`, C12 `WaitEntry`·`PeriodRunTotal`, U7 `loadReportPeriod`)을 `inception/contract-design/contract-summary.md` C8·C12에 적는 일은 조정자 몫으로 남겼다.
- 열린 질문: 설계 한계 규모 시험이 U4·U5 실제 첫 빌드를 포함하지 않는다(계획과 다른 점 6). 실제 U4·U5로 2,000 인텐트 × 20 실행 첫 요청 2초를 잴지는 Build and Test에서 정한다.
