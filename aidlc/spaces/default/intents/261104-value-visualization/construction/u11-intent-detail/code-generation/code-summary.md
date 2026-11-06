# 코드 요약 — U11 인텐트 상세 재구성

> 입력: `code-generation-plan.md`(Step 1~20, 승인됨), `unit-test-instructions.md`, `construction/u11-intent-detail/functional-design/`·`nfr-requirements/`·`nfr-design/`·`infrastructure-design/`, `inception/contract-design/contract-summary.md`(C26·C27). 커밋은 아직 하지 않았다.

## 만든 것·바꾼 것

| 구분 | 파일 |
|---|---|
| 주소·탭 | `src/web/u4-decisions-time/detail-query.ts`(parseDetailQuery: tab·focus·stage·event, 모르는 값은 요약), `paths.ts`, `src/web/app-shell/router.ts`(replaceLocation, 같은 출처만), `DetailTabs.tsx`, `IntentDetailPage.tsx`(탭 넷, 탭별 자리), `detail-context.tsx` |
| 요약 탭 | `SummaryTab.tsx`(요약 숫자, 자리 부품), `src/web/u5-cost/IntentCostSlot.tsx`(`intent.detail.cost`), `u5-cost/register.ts`, `u5-cost/slots/CostSlots.tsx`(`useCostLoad`·`Failed` 내보내기만), `u3-hierarchy-people/slots.tsx` |
| 간트 | `timeline/gantt-rows.ts`(순수 줄 계산), `timeline/GanttTimeline.tsx`(막대·대기 빗금·페이즈 색·roving 키보드·[표로 보기]), `timeline/StageTimeline.tsx`(`embedded` 옵션) |
| 그래프 | `graph/cluster.ts`(BR86.1, 0단계 짝 D 떼기 포함), `graph/viewport.ts`(범위·확대·이동·첫 A 초점), `graph/layout.ts`(범위 입력, 단계 경계, `Mark.attached`), `DecisionGraph.tsx`, `GraphToolbar.tsx`, `GraphMinimap.tsx`, `GraphParts.tsx`(기존 부품을 옮김) |
| 피드 | `feed/DecisionFeed.tsx`(기본 "사람 결정만", 목표 행 예외), `src/shared/time-rules/{index.ts, segments.ts}`(`isHumanDecision` 내보내기) |
| 기타 화면 | `outputs/OutputPanel.tsx`, `messages.ts`(ko·en), `format.ts`(`visualLang`·`browserTimeZone`), `u4.css`, `register.ts`(`intent.detail.timeline` → GanttTimeline), `src/web/u7-demo/scenes.ts`(장면 3·4·6 주소) |
| 설정 | `vitest.config.ts`(u11 include, 경로 기준 셋 — 소유자 u11), `eslint.config.js`(U4 화면 블록) |
| 새 시험 | `tests/u11-intent-detail/`(server 10, web 7 + helpers, fixtures/big-intent.ts), `tests/u5-cost/web/intent-cost-slot.test.tsx`, `tests/e2e/u11-intent-detail/{detail-tabs, graph-zoom}.spec.ts` |

새 실행 의존 0개(`package.json` 무변경). CSP·바인딩·서버 API 무변경. 지운 파일 없음. 샘플 데이터 무변경.

## 주요 결정과 계획·설계와 다른 점

- **짝 D 떼기(BR86.1 0단계, 2026-11-06 요청자 결정 A)**: 리뷰를 거친 승인 A의 D(`<A id>:D`)는 같은 시각이라 어떤 범위에서도 A와 묶여 첫 A를 열 수 없었다. 요청자가 "규칙 보완"을 골라 rules.md BR86.1에 0단계를 더했고, D는 자기 A와 묶지 않고 같은 x에서 20px 아래(`ATTACHED_DY`)에 따로 그린다. A가 묶음에 들면 D도 그 묶음 구성원.
- 실행이 없는 단계(예정·건너뜀)는 간트에서 빼고 [표로 보기]에만 남긴다.
- 간트 안 단계 표는 `StageTimeline embedded`로 그리고 루트 testid를 `u4-timeline-table`로 해 `u4-timeline` 중복을 피했다.
- 결정 1개 이하면 확대·좌우 버튼을 끈다(`controlsOf`가 결정 수를 받음, BR86.2).
- 점 이름 순서를 BR86.5대로 `{decision}, {person}, {time}, {stage}, {elapsed}`로, 빈 그래프 문구를 BR86.6대로 바꿨다.
- 묶음 이름(ko)을 `'{count}, 점 {count}개, …'`로 — axe `label-content-name-mismatch`(보이는 숫자가 이름 안 따로 떨어진 낱말이어야 함).
- 경로 기준 셋의 소유자는 계획·logical-components대로 `[u11-intent-detail]`만(NFR9.11 문장의 [u4, u11]과 다름 — U4 범위 실행은 새 파일을 채우지 않음).
- `router.ts`의 같은 출처 검사(`isAppPath`)는 새 `replaceLocation`뿐 아니라 기존 `navigate`에도 걸린다. 앱 경로가 아닌 값(`//evil`, 다른 출처)은 이제 던지지 않고 조용히 무시한다 — 모든 기존 호출부에 해당하는 동작 변경(리뷰 R-02).
- 성능 시험의 CI 판별은 vitest·끝-끝 모두 `process.env.CI` 참/거짓으로 맞췄다(리뷰 R-03).
- `GraphParts.tsx`는 파일 크기 때문에 기존 부품을 그대로 옮긴 것(계획 목록 밖).

## 시험

| 명령 | 결과 |
|---|---|
| `npm run verify` | 끝까지 통과(린트·형식, 타입, 샘플 감사 기록, 시험+커버리지, 끝-끝, 묶음 검사 ok) |
| `npm test`(전체) | 174 파일, 989개 통과(U11 전 156 파일 885개), 전체 80%·경로 기준 여덟 통과 |
| `npx playwright test` | 67개 통과(U10 뒤 61개), axe 모든 등급 0건(라이트·다크) |
| `npx vitest run tests/u11-intent-detail --coverage` | 17 파일 99개 통과. 줄 커버리지 `cluster.ts` 100%, `viewport.ts` 100%, `gantt-rows.ts` 100%(참고 `layout.ts` 98.47%). 전체 80%·`time-rules/**` 95% 미달은 범위 실행이라 예상대로 |

## 성능

| 측정 | 결과 | 한도 |
|---|---|---|
| 끝-끝 [확대] 다시 그리기(2,000점, 8레인, 워밍업 1 + 5회) | 중앙값 약 8.4ms | 100ms(CI 200ms) |
| node `applyRange` 중앙값 | 0.39ms | 30ms(CI 60ms) |
| node `buildGanttRows`(500 실행) 중앙값 | 1.72ms | 20ms(CI 40ms) |

## 진입 묶음 (NFR10.3·NFR10.11)

| 항목 | 바이트(gzip) |
|---|---|
| U11 전(U10 뒤) | 680,555 |
| U11 뒤 | 692,316 |
| U11 증가분 | +11,761(약 11.5KB) — U11 안내 몫 8KB 초과 |
| `ENTRY_GZIP_LIMIT` | 709,610, 남은 여유 17,294 |

안내 몫은 강제가 아니고, 앞 단위가 덜 쓴 몫은 뒤로 넘긴다(U10 tech-stack-decisions 가정). U10+U11 = 13,426B로 두 단위 몫 합 16KB 안이다. 남은 U12 6KB·U9 8KB(합 14KB)에 여유 17,294B가 있다. 증가 원인은 새로 쓴 Cloudscape 부품(Tabs 등)으로 짐작하며 측정하지 않았다(리뷰 R-01) — U12 코드 생성 첫 단계에서 묶음 구성을 한 번 측정해 남은 여유(U12·U9 합 14KB 대비 약 3KB)를 확인한다.

## 기존 시험 기대값 변경과 이유 (team.md 규칙 — 단언 수 줄이지 않음)

| 시험 | 바뀐 것과 이유 | 단언 수 |
|---|---|---|
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 전체 실행 기준 5 → 8(U11 경로 기준 셋), u11 범위·include 확인 추가 | 11 → 16 |
| `tests/u4-decisions-time/web/layout.test.ts` POINT_GAP | 밀린 x 대신 같은 x + 점 3개 묶음(BR86.1이 밀기를 대체) | 3 → 3 |
| `tests/u4-decisions-time/web/graph.test.tsx` AC2.12.2·AC2.13.4·AC2.13.5 | 묶음 때문에 점을 따로 그려 읽음, 점 수 = 그린 점 + 묶음 안 점, 빈 문구 BR86.6 | 3·2·2 그대로 |
| `tests/u4-decisions-time/web/detail.test.tsx` | 대기 대상 `u4-tabs`, AC3.1.2 `?tab=timeline` + [표로 보기], AC3.1.3·AC2.10.x `?tab=decisions`(D는 사람 결정이 아님 → [전체 보기]) | 그대로(AC3.1.3은 탭 확인 더함) |
| `tests/u4-decisions-time/web/outputs.test.tsx` | 산출물이 탭으로 옮겨져 `?tab=outputs` | 그대로 |
| `tests/u7-demo/web/{scenes.test.ts, guide.test.tsx}` | 장면 3 주소에 `?tab=decisions&focus=first-A` | 그대로 |
| `tests/e2e/u4-decisions-time/decisions.spec.ts` | 1초 안 영역을 탭마다 확인(9 → 12), 그래프 Tab은 `focus=first-A`로 열고 →(roving)로 점 이동, 표 보기 점 수 = 그린 점 + 묶음 안 점, 피드·문서·axe 화면은 해당 탭 query | 9 → 12, 나머지 그대로 |
| `tests/e2e/u7-demo/demo.spec.ts` | 장면 3·4·6 주소에 탭 query | 그대로 |
| `tests/e2e/u6-governance/governance.spec.ts` | 문서 자리는 `?tab=outputs`, 버전 자리는 [요약] 탭에서 | 3 → 3 |

## 추적

`traceability.json`: 업스트림 56개 — OK 53, N/A 3(AC3.2.2는 U10 몫, BR29.3·BR30.3은 지난 인텐트 규칙 참조). GAP 없음. 추적 검사 통과.

## 작업 중 규칙 어긋남(결과 영향 없음)

개발 담당이 `sed -i`를 두 번(`CostSlots.tsx` export 두 곳, 새 `gantt.test.tsx` 기대값 둘) 썼고, verify 출력을 프로젝트 안 `verify.log`로 보냈다가 지웠다. 남은 파일 없음.
