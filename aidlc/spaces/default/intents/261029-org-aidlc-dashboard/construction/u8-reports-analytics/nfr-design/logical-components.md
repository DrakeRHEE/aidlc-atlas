# 논리 구성 요소 — U8 보고와 분석

> 입력: `construction/u8-reports-analytics/nfr-requirements/`(전체, 특히 NFR1.67 묶음, NFR2.45 CSP, NFR9.15 커버리지, NFR11.10 경계), `construction/u8-reports-analytics/functional-design/`(BR61~BR69, W34~W36), `inception/domain-design/components.md`(ReportExporter, WebUI), `inception/contract-design/contract-summary.md`(C8·C12·C13과 U8 더함), 지금 코드(`src/server/u4-decisions-time/index.ts` `DecisionIndex.view()` → `IndexSlot.timeline(intentKey)`·`full()`, `src/server/u5-cost/index.ts` `CostLedger.summary()`·`timeZone`, `src/server/u6-governance/index.ts` `Governance.view()`, `src/server/u7-demo/featured.ts` `loadDemoGuide`, `src/server/u3-hierarchy-people/directory.ts`, `src/shared/time-rules/`, `src/server/http/app.ts` CSP, `scripts/check-bundle.mjs`, `vite.config.ts`, `scripts/make-demo-audit.mjs`).
>
> U1~U7 구성 요소는 그대로 쓰고 아래를 더한다. 다른 단위 파일 변경은 설계에서 정한 것만(더하기만): C12 `src/shared/time-rules/{segments,totals,index}.ts`(BR68.4), U4 `src/server/u4-decisions-time/index.ts`(`Timeline` 타입 내보내기 한 줄), `tests/e2e/u4-decisions-time/decisions.spec.ts`(CSP 감시를 공용 도우미로), `vite.config.ts` 주석, U7 `src/server/u7-demo/featured.ts`·`src/shared/contracts/demo.ts`(`reportPeriod`), U1 `src/server/http/app.ts` CSP 한 항목(`img-src 'self' data:`), `scripts/make-demo-audit.mjs`(맨 끝 항목 + 그 항목만 쓰는 선택 필드), `scripts/check-bundle.mjs`(검사 함수 넓힘), 설정(`vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `package.json`), `src/server/main.ts` 등록, README.

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| C12 기간 함수 | `src/shared/time-rules/{segments,totals,index}.ts` (U4 소유, 더함) | TimeRules | `runWaits` 내보냄, `waitEntries`, `periodRunTotal`, `periodIntentTotal` — 순수 함수 | 없음(계산만) |
| 기간 | `src/server/u8-reports-analytics/calc/period.ts` | ReportExporter | BR61: query 검사, 처음 기간(지난주 / 샘플 기준 기간), [startMs, endMs) 경계(없는 자정·두 번 자정), 주·달 칸 | 요청 하나(400) |
| 요약 계산 | `src/server/u8-reports-analytics/calc/summary.ts` | ReportExporter | BR62: 인텐트마다 완료·진행 판정, C12 기간 합, 사람 의사결정 수, 조직별 묶음, U5 `summary({level:'org'})` 결과 붙이기, 빈 상태 | 요청 하나 |
| 분석 계산 | `src/server/u8-reports-analytics/calc/{bottleneck,quality,org-comparison,rule-spread}.ts` | ReportExporter | BR64~BR67 | 요청 하나 |
| 입구·스냅샷 맞추기 | `src/server/u8-reports-analytics/index.ts` | ReportExporter | `createU8({ store: SnapshotStore, decisions, cost, governance, directory, demoGuide, timeZone, logger, now })`. U4 `view()`, U5 `summary()`, U6 `view()`, U3 `listProjects()`를 같은 snapshotId로 모음(최대 5번, BR68.1, reliability-design NFR6.63), 분석 결과 캐시(최근 8개, NFR1.64) | 요청 하나(409) |
| 라우트·등록 | `src/server/u8-reports-analytics/{routes,register}.ts`, `src/server/main.ts` 한 줄 | ReportExporter | `GET /reports/summary`, `GET /analytics/:kind`(넷), query 스키마, 로그 | 요청 하나 |
| 공유 계약 | `src/shared/contracts/reports.ts` + `index.ts` | — | PeriodSummary, SummaryMetrics, OrgSummaryRow, BottleneckRow, QualityBucket, OrgComparisonRow, RuleGroup, 응답 필드 순서 상수, `ANALYTICS_KINDS` | 없음 |
| 샘플 기준 기간 읽기 | `src/server/u7-demo/featured.ts` (U7 파일, 더함), `src/shared/contracts/demo.ts` | DemoGuide | U7 입구에 별도 함수 `loadReportPeriod(appRoot, logger)`를 더해 `reportPeriod`를 느슨하게 읽음(`loadDemoGuide` 반환 모양은 그대로) | 없음(깨지면 null) |
| 보고 화면 | `src/web/u8-reports-analytics/{ReportsPage,SummaryTab,BottleneckTab,QualityTab,OrgComparisonTab,RuleSpreadTab,PeriodPicker}.tsx`, `register.ts`, `messages.ts`, `api.ts` | WebUI | 라우트 `/reports`, 메뉴 '보고', 탭 다섯, 기간 고르기, 주소 query, 막대 + 표 | 화면 하나(오류 알림) |
| 내보내기 순수 함수 | `src/web/u8-reports-analytics/export/{csv,markdown,escape,filename,pages}.ts` | ReportExporter | BR63.2~BR63.5, 수식 막기, Markdown 이스케이프 | 없음(계산만) |
| 그리기 감쌈 | `src/web/u8-reports-analytics/export/render.ts` (html-to-image·jspdf를 가져오는 유일한 파일, `import()`로만 불림) | ReportExporter | 보고 영역 → PNG Blob, PNG → PDF 쪽 나눔, 내려받기 | 내보내기 한 번(실패 알림, 파일 없음) |
| 샘플 조각 | `scripts/make-demo-audit.mjs` 맨 끝 항목, `demo/workspaces/insights/aidlc/spaces/default/intents/261006-dashboard-filters/**`, `demo/workspaces/{orders,insights}/aidlc/spaces/default/memory/project.md`, `demo/demo-guide.json` `reportPeriod` | DemoDataset | BR68.3 | 저장소 검사 |
| 묶음 검사 | `scripts/check-bundle.mjs` (manifest를 받는 순수 함수 `checkChunks` + 실행 부분) | — | NFR1.67: `markdown`·`report-export` 조각 검사 | 빌드(실패) |

## 경계와 의존

```mermaid
flowchart LR
  WebReports[보고 화면] -->|HTTP C8| Routes[U8 라우트]
  WebReports -.->|"import()"| Render[export/render.ts]
  Render --> Libs[html-to-image · jsPDF]
  WebReports --> Pure[export 순수 함수]
  Routes --> Entry[U8 index]
  Entry --> Calc[calc 폴더]
  Calc --> C12[C12 time-rules]
  Entry --> U4[U4 index]
  Entry --> U5[U5 index]
  Entry --> U6[U6 index]
  Entry --> U3[U3 directory]
  Entry --> U7[U7 reportPeriod]
```

<!-- Text fallback: 보고 화면은 C8 HTTP로 U8 라우트를 부르고, 내보내기 때만 render.ts를 import()로 불러 두 라이브러리를 쓴다. CSV·Markdown은 순수 함수가 만든다. U8 입구는 U3·U4·U5·U6·U7의 입구 함수만 부르고, 계산은 calc 폴더와 C12 time-rules에서 한다. 앞 단위는 U8을 부르지 않는다. -->

- 의존 방향: 보고 화면 → ReportExporter(내보내기) 한 방향(unit-of-work R-01 두 번째 지적). 앞 단위 → U8 없음(ESLint `u8Whole`).
- 실패 영역: 서버 쪽은 요청 하나, 화면은 탭 하나·내보내기 한 번. U8 오류는 다른 화면에 퍼지지 않는다(U8 라우트만 실패).

## Assumptions & Open Questions

None.
