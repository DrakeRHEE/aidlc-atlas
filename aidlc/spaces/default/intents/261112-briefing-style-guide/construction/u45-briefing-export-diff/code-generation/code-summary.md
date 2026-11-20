# 코드 요약 — u45-briefing-export-diff

## 1. 한 일

- **보고 절(US13.1).** 보고 화면 요약 탭의 보고 영역(`u8-report-area`) 맨 아래에 '조직 브리핑' 절을 그린다. 그래서 PDF·PNG에 그대로 찍힌다.
  - 새 자리 `reports.org-briefing`(u11이 등록)이고, 새 지연 청크 `briefing-report`에 있다.
  - 상태는 일곱이다(loading·shown·none-yet·generating·off·not-made·unavailable). 화면과 Markdown이 같은 `lines`에서 나온다.
  - 자기 조회(`useResource`)와 자기 폴링(generating일 때 1초 타이머 하나)을 한다. 다시 읽기 때는 같은 경로의 직전 값을 보여 '불러오는 중'으로 돌아가지 않는다.
  - 단추가 없고 근거 id는 글자다. 머리는 `Header variant="h2"`와 'AI 생성' `TintedBadge`다.
- **Markdown 절.** `## 조직별` 표 뒤에 '## 조직 브리핑' 절이 붙는다.
  - u11 자리는 이스케이프하지 않은 구조를 `SlotProps.onSection`으로 올린다(ADR-U45-1). `SummaryTab`은 그 값을 ref에 둔다.
  - `summaryMarkdown`이 네 칸을 모두 `escapeMarkdownText`로 이스케이프한다. 근거 id는 `^f-[1-9]\d{0,3}$`만 남기고, 줄은 24개까지다.
  - CSV는 그대로다.
- **차이(US13.2).** 서버 `decide()`의 done 두 갈래(같은 키, `latest` 대체)가 같은 동기 구간에서 `diffFor()`로 직전 항목과 안건을 비교해 `BriefingView.diff`를 싣는다.
  - 새 순수 파일 `briefing/diff.ts`: `pickPrevious`(한 번 훑기, (createdMs, keyId) 순서, allDropped·같은 packHash 건너뜀)와 `briefingDiff`(ItemKey 겹침, 범위 합계·'사람 N' 근거 빼기, 빈 모음은 정리한 글자, 두 방향, `pseudonymsKept`).
  - 직전 가명표는 `peekPseudonyms`로 LRU를 건드리지 않고 읽는다. 던지면 diff 없음이고 로그도 없다.
  - 카드는 새 안건 앞에 '새로' 배지, 안건 아래 차이 줄, '사라진 안건 m' 펼침(처음 접힘)을 보인다(`BriefingDiffLines.tsx`).

## 2. 계획과 다른 점(편차)

1. **구조 없음(null)일 때의 Markdown은 제목 한 줄이다.** 진입에 새 문구를 한 쌍만 둔다는 제약(PD-7, "절 제목이 필요하면 같은 쌍 안에서 해결")을 지키려고, null이면 `## 조직 브리핑을 불러오지 못했습니다` 한 줄만 쓴다. '## 조직 브리핑' 제목과 줄을 따로 쓰려면 진입 문구가 하나 더 든다. 문구 키는 `u8.briefing.unavailable`이다.
2. **SummaryTab은 자리를 `NumberSlot`으로 그린다.** 계획은 `createElement(slot, { …, onSection })`였다. 그런데 React 컴파일러 린트(`react-hooks/refs`, `react-hooks/static-components`)가 ref를 바꾸는 콜백을 렌더 중 함수 호출에 넘기는 것과, 훅에서 받은 부품을 JSX로 그리는 것을 막았다. 그래서 web-u3 `NumberSlot`에 선택 prop `onSection`을 더하고(있을 때만 `SlotProps.onSection`으로 넘김), `SummaryTab`은 `<NumberSlot id="reports.org-briefing" … onSection={onSection} />`로 그린다. `useSlot`은 자리가 있는지만 본다. 절 위 간격은 `Box padding={{ top: 'l' }}`(토큰)다.
3. **boundary.tsx는 LazyPlace 감싸기를 일반화했다.** 진입 바이트를 아끼려고 `BriefingPlace`의 몸통을 `LazyPart<P>`로 바꾸고, 기존 다섯 자리와 새 보고 자리가 같이 쓴다. 문구·test id·콘솔 이름은 그대로다.
4. **report-section.ts의 입력은 `{ answer, failed }`다.** 계획 서명 `sectionOf(state, t, timeZone, lang)`의 `state`를 `ReportFetch { answer: BriefingState | null; failed }`로 정했다.
5. **`briefingDiff`는 `BriefingDiff | null`을 돌려준다.** PD-1의 서명은 `BriefingDiff`였지만, 계획 Step 5 "형이 맞지 않으면 null"을 따랐다.
6. **폴링 덮개의 키는 경로(path)다.** PD-2는 `polled { base, lang }`였다. 경로에 언어가 들어 있어 경로로 비교한다(lint의 의존 목록과도 맞음).
7. **'사라진 안건'의 근거 단추 이름**을 위해 문구 `diff.gone.name`('사라진 안건' / 'Gone item')을 더했다(근거 단추 '사라진 안건 1의 근거'가 지금 안건 단추와 겹치지 않게). 가명 안내 줄은 지금 `pseudonyms-kept` 문구를 그대로 쓴다.
8. **[다시 시도] 시험은 자리 key를 바꿔 새 부품을 띄우는 것으로 했다.** LazyPlace [다시 시도]는 새 lazy 부품을 만들 뿐이라 같은 일이다. 청크 실패 그 자체는 별도 파일 `summary-markdown-failed.test.tsx`(모듈이 던지도록 mock)로 시험한다.
9. **두 탭 시험**은 GET과 POST를 `Promise.all`로 섞는 순서와, 직전 항목을 슬롯에서 지운 뒤(다른 탭의 prune 흉내) GET하는 순서로 했다. 실제 200개 prune은 만들지 않았다.
10. **e2e 장면 수**는 7개다(첫 서버 5: none-yet 1, 최악 크기 2(1440·900), 차이 카드 2(라이트·다크) / 둘째 서버 2).

## 3. 묶음 크기 (판정은 Node 22·24)

| 항목 | 전(U44 뒤) | 후 | 판정선·한도 |
|---|---|---|---|
| 진입 Node 22 | 704,973B | **705,384B** (+411B) | 판정선 705,473B(여유 89B), 도구 한도 709,610B |
| 진입 Node 24 | 704,973B | **705,384B** | 같음 |
| 진입 Node 26(참고) | 704,140B | 704,475B | +600B 어림 705,075B |
| `briefing` 경로 Node 22·24 | 15,345B | **15,751B** (+406B) | 16,384B (여유 633B) — `briefing-diff` 분리 불필요 |
| `briefing-report` 경로 Node 22·24 | — | **2,314B** (1파일, `briefing`·`anomalies` 없음) | 4,096B |
| `briefing-report` Node 26 | — | 2,292B | |
| `anomalies` 경로 | 15,345B | 15,751B | 16,384B (`briefing` 경로와 같은 파일 묶음) |
| `report-export` 경로 Node 22·24 | 133.2KB | 133.2KB | 150KB |
| 진입 금지 글자·서버 전용 글자 | 0건 | 0건 | |

- 어림(PD-6) 대비: 진입 +250~550B 어림 → 실측 +411B. `briefing-report` 약 3.3KB 어림 → 2,314B. `briefing` +650~1,050B 어림 → +406B.
- 진입 여유가 89B로 작다. 다음 단위는 Node 22·24로 다시 재야 한다.

## 4. 보고 영역 높이 (PD-4, 샘플 모드, 최악 크기 답 `page.route`)

| 폭 | 보고 영역 | 절 | 절 없는 높이 | `pageSlices(영역, 폭, 2)` |
|---|---|---|---|---|
| 1440px | 1,239px | 784px | 455px | 쪽 2, 쪽 높이 1,018px, PNG 가능 |
| 900px | 1,915px | 1,344px | 571px | 쪽 4, 쪽 높이 636px, PNG 가능 |

- 둘 다 7,200px보다 훨씬 작다. PDF 5s 안, PNG 성공('tooTall' 없음)을 e2e가 확인한다.
- `pageSlices` 두 줄은 `tests/u45-briefing-export-diff/server/markdown-section.test.ts`에 둔다.

## 5. 시간 시험 (U33 perf 파일, 5회 중앙값, perf 프로젝트 10파일 그대로)

| 줄 | 중앙값 | 한도 |
|---|---|---|
| 직전 찾기 + 직전 되돌리기 + 차이(`diffFor`, 슬롯 200: 보이는 1 + allDropped 197 + 같은 packHash 다른 모델 1 + 직전 1) | 0.1ms | 20ms(CI 40ms) |
| 직전이 있는 done GET warm(2,000 인텐트 세계) | 0.9ms | 300ms(CI 600ms) |

## 6. 시험

- **U45 시험: 12파일 65개**(단독 실행 `npx vitest run --coverage tests/u45-briefing-export-diff`에서 모두 돎)
  - server 8파일 47개: contracts 3, diff 14, report-section 6, markdown-section 6, messages-u45 3, lint-u45 2, service-diff 9, check-bundle-u45 4
  - web 4파일 18개: report-place 9, summary-markdown 3, summary-markdown-failed 1, card-diff 5
- **perf**: U33 perf 파일에 한 시험(두 측정)을 더했다. 14개 → 15개.
- **e2e**: 새 명세 1파일 7개. 전체 257개 → 264개.
- **경로 커버리지(U45 단독 실행)**: `src/server/u11-briefing/briefing/diff.ts` 줄 100%(가지 97.72%), `src/web/u11-briefing/report/report-section.ts` 줄 100%. 단독 실행은 전역 80% 기준 때문에 'ERROR: global threshold'로 끝나는데, 이는 단위 한정 실행이면 늘 그렇다(경로 목표는 통과).
- **전체 `npm test`**: 599파일 3,692개 통과, 줄 97.41%(전 587파일 3,626개, 97.39%).
- 실행하지 않은 시험: 없다.

## 7. 기존 시험의 기대값 변경 (단언 수 그대로)

| 파일 | 단언 수 전→후 | 바뀐 것과 이유 |
|---|---|---|
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 17 → 17 | `CHART_CHUNKS`에 `briefing-report` 줄이 생겨 좋은 빌드 fixture에 그 청크 둘을 더하고, '(b) 도달하지 않음' 갈래의 dynamicImports 목록에도 더했다(U36·U43 선례). |
| `tests/u33-briefing-thread/server/check-bundle-briefing.test.ts` | 8 → 8 | 가짜 빌드에 `briefing-report` 청크가 없으므로, briefing 청크 자기 오류만 보는 거르개에 `briefing-report`도 뺐다(U35·U36 선례). |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 그대로 | PATH_TARGETS 수 92 → 94(시험 이름 'ninety-four'). |
| `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` | 37 → 42 | 기존 줄은 그대로 두고 U45 시험 하나(단언 5)를 더했다. |

- 계획 표의 나머지 파일(U8 export·reports·pages·i18n, U33·U34·U36·U44 시험, U39 SLOT_OWNERS 등)은 기대값을 바꾸지 않고 녹색이다. U8 `reports.test.tsx`는 시험 셸에 u11 등록이 있어 보고 영역에 자리가 하나 늘지만, 그 시험의 요청 수 단언은 `/reports/*` 경로만 세므로 그대로 통과한다.
- 경계·가져오기 시험 중 U8을 허용 목록으로 다루는 것은 없어(U32 `lint-boundaries`는 u11 바깥에서 u11 가져오기를 막는 방식) U8 → U3 `slots.tsx` 줄을 더할 곳이 없었다.

## 8. 규칙별 시험

| 규칙 | 시험 |
|---|---|
| BR451.1 | `web/report-place.test.tsx`, `web/summary-markdown.test.tsx`, e2e 장면 1 |
| BR451.2 | `web/report-place.test.tsx`(조회 1회·폴링), `web/summary-markdown.test.tsx`(내보내기 추가 요청 0) |
| BR451.3 | `server/markdown-section.test.ts`, e2e 장면 4 |
| BR451.4 | U8 `export.test.ts` CSV 시험 그대로 |
| BR451.5 | `server/report-section.test.ts`(기준 시각·시간대·데이터 바뀜) |
| BR452.1 | `server/report-section.test.ts`, `web/report-place.test.tsx`, `web/summary-markdown-failed.test.tsx` |
| BR453.1 | `server/diff.test.ts`(pickPrevious), `server/service-diff.test.ts` |
| BR453.2·453.3 | `server/diff.test.ts` |
| BR453.4 | `server/service-diff.test.ts`(첫 브리핑·allDropped·샘플), `web/card-diff.test.tsx`(diff 없음) |
| BR453.5 | `web/card-diff.test.tsx`, e2e 장면 3 |
| BR453.6 | `server/service-diff.test.ts`(키 목록, 직전 요약 0건) |
| BR454.1 | `server/lint-u45.test.ts`, `server/contracts.test.ts`, `web/summary-markdown.test.tsx` |
| BR454.2 | `server/contracts.test.ts`, `server/service-diff.test.ts`(캐시 파일 형식) |

## 9. 개수

- ESLint 경계 메시지 56 그대로, `BRIEFING_PURE_FILES` 16 → 17(`diff`), PATH_TARGETS 92 → 94, perf 파일 10 그대로.
- `git diff --stat package.json package-lock.json` 0줄(새 의존 없음).
- `ci.yml`·`playwright.config.ts`·README는 바꾸지 않았다.

## 10. 확인

- `npm run lint`(메시지 56), `npm run typecheck`, `npm run demo:audit:check` 통과.
- `npm run verify`는 세 번 돌렸고, 한 번에 끝까지 녹색으로 끝난 적은 없다(셋 모두 exit 1).
  - 1회째: U10 `vitest-config.test.ts`의 PATH_TARGETS 수(92) 단언에서 멈춤. 기대값을 94로 고쳤다(7절).
  - 2회째: U41 `report-numbers.test.tsx` 한 번 실패로 멈춤(아래 흔들림).
  - 3회째: lint·typecheck·감사·`npm test`(3,692개, 줄 97.41%)는 통과했다. e2e는 264개 중 U42 settings 너비 두 개가 실패했다(아래 흔들림).
  - 그 뒤 같은 트리에서 `npm run test:e2e`를 다시 돌렸더니 **264개 모두 통과**했고, `npm run check:bundle`도 통과했다(exit 0).
  - 그래서 verify의 모든 단계가 이 트리에서 한 번 이상 녹색이었다. 다만 한 번의 실행에서 모두 녹색은 아니었다.
- 흔들린 시험 기록
  - U42 settings 너비 시험(`every wrapped input is 480px` 표본 모드, `the field widths and one [저장]` 흉내 모드)이 흔들린다. 기준선 e2e(고치기 전)에서 하나가 실패했다(257개 중 256 통과). 3회째 verify에서는 둘 다 실패했고, U42 명세만 따로 두 번 돌리니 한 번은 1개 실패, 한 번은 8개 모두 통과했다. 마지막 전체 e2e는 264개 모두 통과했다. U45는 설정 화면을 바꾸지 않았고, 고치기 전에도 같은 실패가 났다. 시험은 바꾸지 않았다.
  - 둘째 verify에서 U41 `report-numbers.test.tsx` 'reads +3366% as 크게 늘어남'이 한 번 실패했다(`delta-chip-state`를 못 찾음). 따로 세 번 돌리면 모두 통과했고, 셋째 verify에서도 통과했다. 이 시험은 추세 줄 여섯이 뜬 직후 delta-chip 지연 청크가 이미 왔다고 가정한다. 보고 화면에 지연 청크(`briefing-report`)가 하나 늘어 부하가 클 때 그 경합이 드러났을 수 있다. 시험은 바꾸지 않았다. 흔들림이 이어지면 그 시험에서 칩이 뜰 때까지 기다리게(단언 수 그대로) 고치는 일을 deferred-backlog에 올릴 것을 lead에게 제안한다.

## 11. CI 어림

- verify +약 20초(server 8파일·web 4파일, perf 한 시험), e2e +약 18초(새 명세 7개, 로컬 17.5초). 기존 어림(+20초·+35초) 안이다.

## 12. 파일

- 새로 만든 파일
  - `src/server/u11-briefing/briefing/diff.ts`
  - `src/web/u11-briefing/report/{ReportBriefingSection.tsx,report-section.ts,report-messages.ts}`
  - `src/web/u11-briefing/briefing/BriefingDiffLines.tsx`
  - `tests/u45-briefing-export-diff/server/{contracts,diff,report-section,markdown-section,messages-u45,lint-u45,service-diff,check-bundle-u45}.test.ts`
  - `tests/u45-briefing-export-diff/web/{report-place,summary-markdown,summary-markdown-failed,card-diff}.test.tsx`
  - `tests/e2e/u45-briefing-export-diff/{export-diff.spec.ts,answers.ts}`
- 고친 파일
  - `src/shared/contracts/{briefings.ts,reports.ts}`
  - `src/server/u11-briefing/briefing/service.ts`
  - `src/web/app-shell/registry.ts`, `src/web/u3-hierarchy-people/slots.tsx`
  - `src/web/u8-reports-analytics/{SummaryTab.tsx,export/markdown.ts,messages.ts}`
  - `src/web/u11-briefing/{boundary.tsx,register.ts}`, `src/web/u11-briefing/briefing/{BriefingCard.tsx,briefing-messages.ts}`
  - `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `scripts/check-bundle.mjs`, `scripts/check-bundle.d.mts`
  - `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`, `tests/u33-briefing-thread/server/check-bundle-briefing.test.ts`, `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`, `tests/u10-visual-kit/server/vitest-config.test.ts`
- 계약 요약 C50(`BriefingView.diff?`)·C59(자리 `reports.org-briefing`, `SlotProps.onSection`) 변경 줄은 단위 체크포인트 뒤 lead가 기록 커밋에서 단다.

## 13. 검토 반영 (advisory 코드 검토 READY, R-01)

- **R-01(폴링 한 번 실패하면 멈춤).** `ReportBriefingSection.tsx`에서 폴링 응답이 실패하면 아무 값도 바뀌지 않았다. 그래서 effect가 다시 돌지 않았고, 5분 다시 읽기 전까지 폴링이 멈췄다(PD-2 위반).
  - 고친 것: 실패 횟수 상태 `misses`를 두고 실패할 때 1을 더한다. abort된 요청은 세지 않는다. `misses`를 effect 의존에 넣어 다음 1초 타이머를 다시 건다.
  - 그대로인 것: 타이머는 늘 많아야 하나다. 상태가 바뀔 때, 언어가 바뀔 때, 사라질 때 정리한다. 콘솔에는 아무것도 쓰지 않는다.
- **새 시험** `report-place.test.tsx` 'asks again a second after a failed poll and then shows the done answer (review R-01)'
  - 흐름: generating → 첫 폴링 실패 → 1초 뒤 다시 조회 → done 답 → 절 shown.
  - 단언: 타이머 수는 [1, 1, 0]이다. 그 뒤 5초 동안 추가 요청이 없고, 콘솔 호출은 0건이다.
- **시험 수**
  - U45: 12파일 66개(web 4파일 19개, server 8파일 47개).
  - 전체 `npm test`: 3,692 → 3,693개(어림. 고친 뒤 전체 실행은 하지 않았다).
- **커버리지(U45 단독)**: `report-section.ts` 100%, `diff.ts` 100%, `ReportBriefingSection.tsx` 100%(줄).
- **묶음(Node 22, 다시 빌드)**
  - 진입 705,371B(판정선 705,473B 안, 여유 102B). 진입 코드는 바뀌지 않았고, 청크 해시 이름이 바뀌어 13B 줄었다.
  - `briefing-report` 경로 2,332B(+18B, 한도 4,096B).
  - `briefing` 경로 15,745B.
- `npm run lint`, `npm run typecheck`, `npm run build` 통과.

## 14. 지키지 못한 작업 규칙

- 첫 `npm run verify`를 돌릴 때 출력을 저장소 루트의 파일(`verify-u45.log`)로 넘겼다("명령 출력은 파일로 보내지 않는다" 위반). 읽은 뒤 그 파일을 지웠고, 그 뒤의 verify는 도구 결과로만 읽었다.
