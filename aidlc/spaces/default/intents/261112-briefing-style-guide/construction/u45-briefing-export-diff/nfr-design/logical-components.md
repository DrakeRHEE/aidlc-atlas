# 논리 구성 요소 — U45 u45-briefing-export-diff

> 입력: 이 단위 성능·보안·규모·신뢰성·관측 설계, 기능 설계(`functional-spec.md` 1·6·7절), 계약 C50·C59, 지금 코드 조사(2026-11-20)

## 공유 형

| LC | 파일 | 바꾸는 것 | 규칙·설계 |
|---|---|---|---|
| LC-1 | `src/shared/contracts/briefings.ts` | `BriefingDiff { previousGeneratedAt, newItems, goneItems, pseudonymsKept? }`, `BriefingView.diff?`. 필수 필드 목록 그대로 | BR453.3, BR454.2, SD-3 |
| LC-2 | `src/shared/contracts/reports.ts`(이미 있는 U8 보고 계약) | `ReportExportLine { label, text, evidenceIds }`, `ReportExportSection { title, lines, evidenceWord }`를 더한다. 형만. `index.ts`가 이미 내보내므로 내보내기 줄은 없다 | BR454.1, SD-6 |

## 서버

| LC | 파일 | 바꾸는 것 | 규칙·설계 |
|---|---|---|---|
| LC-3 | `briefing/diff.ts`(새, 순수, PATH_TARGETS, 소유 u45-briefing-export-diff) | `DiffEntry` 형, `pickPrevious`, `briefingDiff`, ItemKey 만들기(합계·'사람 N' 빼기), 글자 정리(NFKC·공백·문장부호). `privacy.ts` `hasPseudonym`과 공유 형만 가져옴 | BR453.1~453.3, PD-1 |
| LC-4 | `briefing/service.ts` | `decide()` done 두 갈래에서 `diffFor()`(한 `try`, 던지면 diff 없음), `Entry` → `DiffEntry` 생성기, `peekPseudonyms()`. 샘플 갈래 그대로(diff 없음) | BR453.4·453.6, PD-1, SD-4, RD-3 |
| LC-5 | `eslint.config.js` | `BRIEFING_PURE_FILES`에 `'diff'`. 메시지 수 56 그대로 | SD-6 |

## 웹

| LC | 파일 | 바꾸는 것 | 청크 | 규칙·설계 |
|---|---|---|---|---|
| LC-6 | `app-shell/registry.ts` | `SlotProps.onSection?`(형, `import type` reports) | 진입(0B) | ADR-U45-1 |
| LC-7 | `u3-hierarchy-people/slots.tsx` | `SLOT_OWNERS`에 `'reports.org-briefing': 'u11-briefing'` | 진입 | BR454.1 |
| LC-8 | `u8-reports-analytics/SummaryTab.tsx` | web-u3 `useSlot` 새 가져오기, 보고 영역 맨 아래 자리, `sectionRef`, `onSection`, `makeBlob`의 `briefing` 옵션 | 진입 | PD-3, SD-6 |
| LC-9 | `u8-reports-analytics/export/markdown.ts` | `MarkdownOptions.briefing?`, 절 붙이기 도우미(근거 id 거르기, 줄 24개 상한, 이스케이프) | 진입 | SD-1 |
| LC-10 | u8 문구 묶음 | '조직 브리핑을 불러오지 못했습니다' 한 쌍 | 진입 | PD-7 |
| LC-11 | `u11-briefing/boundary.tsx`, `register.ts` | `ReportOrgBriefingPlace`(LazyPlace, props `{ onSection, timeZone }`), 등록 줄 | 진입 | BR454.1, RD-2 |
| LC-12 | `u11-briefing/report/ReportBriefingSection.tsx`(새) | 절 부품, PD-2 폴링, PD-3 구조 올리기와 언마운트 null | `briefing-report` | BR451.1·451.2·451.5, RD-1 |
| LC-13 | `u11-briefing/report/report-section.ts`(새, 순수, PATH_TARGETS, 소유 u45-briefing-export-diff) | `sectionOf(state, t, timeZone, lang)` → 일곱 상태와 줄, `exportOf(section)`, 서명 | `briefing-report` | BR452.1, PD-3 |
| LC-14 | `u11-briefing/report/report-messages.ts`(새) | PD-7 문구(ko·en) | `briefing-report` | NFR4.451 |
| LC-15 | `u11-briefing/briefing/BriefingCard.tsx`, `briefing/BriefingDiffLines.tsx`(새), `briefing-messages.ts` | 안건 '새로' 배지, 차이 줄, 사라진 안건 펼침, 직전 가명 안내 | `briefing`(넘치면 펼침만 `briefing-diff`) | BR453.5, PD-6 |
| LC-16 | `vite.config.ts` | `REPORT_FOLDER`, `isBriefingReportModule`, `isAnomaliesModule`의 제외, 그룹 `briefing-report` | — | PD-6 |
| LC-17 | `scripts/check-bundle.mjs` | `BRIEFING_REPORT_CHUNK`·한도 4,096B, `CHART_CHUNKS` 줄의 `forbid`, `checkChartChunks`의 금지 청크 단언 | — | PD-6 |
| LC-18 | `vitest.config.ts` | include 두 줄(`tests/u45-briefing-export-diff/{server,web}`), PATH_TARGETS 92 → 94(`briefing/diff.ts`, `report/report-section.ts`) | — | NFR9.451 |

## 시험

| 자리 | 무엇 |
|---|---|
| `tests/u45-briefing-export-diff/server/` | `diff.test.ts`(직전 찾기 갈래, 같음 판정 표, 두 방향, 상한, '사람 N'·합계 빼기, 형 오류 → null), `service-diff.test.ts`(done 두 갈래의 diff, 샘플 없음, 키 목록, 가명표 LRU 순서, 두 탭 순서, 다시 켠 뒤), 린트 시험(`Date.now()`). 첫 두 줄 `installNoNetwork()` |
| `tests/u45-briefing-export-diff/web/` | `report-section.test.ts`(일곱 상태·줄·서명), `report-place.test.tsx`(폴링·깜빡임 없음·호출 수·언마운트·재시도·언어 전환·콘솔·저장소 0건), `markdown-section.test.ts`(이스케이프·근거 id·줄 상한·undefined/null/구조), `card-diff.test.tsx`(배지·줄 둘·펼침·안내·React 글자) |
| U33 perf 파일 | PD-5 두 줄 |
| 기존 시험 | U8 `export.test.ts`·`reports.test.tsx`(절 붙음, 단언 수 그대로), `SLOT_OWNERS` 시험, 청크 목록 시험(`isAnomaliesModule`·그룹·금지 청크), `pageSlices` 순수 시험에 PD-4 두 줄, 문구 쌍 시험(판정 글자 같음) |
| e2e | `tests/e2e/u45-briefing-export-diff/`: 샘플 모드 보고 절(none-yet), 둘째 서버에서 조직 브리핑을 만든 뒤 절·Markdown 내려받기 내용, `page.route`로 넣은 차이 답의 카드 차이 줄(변경 2026-11-20, 인프라 설계: 같은 데모 데이터로는 묶음 해시가 같아 실제 차이가 생기지 않음), `page.route`로 넣은 최악 크기 답의 PDF 5s·PNG 성공, 꺼짐 상태 PDF, axe 두 테마. `watchProblems`, 콘솔 감시 명세는 `channel: 'chromium'` |

## 실패 영역

| 영역 | 실패 | 퍼지는 범위 |
|---|---|---|
| 보고 절 청크 | 받기 실패·그리기 실패 | 그 자리만(LazyPlace). 보고 숫자·표·내보내기는 그대로(RD-2) |
| 보고 절 조회·폴링 | 네트워크·500·409 | 절의 줄 하나(unavailable 또는 직전 값). 셸 알림·콘솔 없음 |
| 차이 계산 | 직전 형 오류 | diff 없음. done 응답은 200(RD-3) |
| 카드 차이 표시 | 그리기 실패 | 카드가 든 지금 LazyPlace 하나 |
| Markdown 절 | 구조 없음·망가진 구조 | 구조 없음 줄 또는 앞 24줄, 이스케이프는 늘 지남(SD-1) |
