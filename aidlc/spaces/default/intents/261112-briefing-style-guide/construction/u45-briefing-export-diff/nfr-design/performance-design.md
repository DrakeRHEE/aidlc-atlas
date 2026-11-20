# 성능 설계 — U45 u45-briefing-export-diff

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/{performance,scalability}-requirements.md`(NFR1.451~1.456, NFR8.451~8.454, 검토 반영판)
> - 기능 설계 `functional-design/{functional-spec,rules,entities}.md`(BR451~BR454)
> - 지금 코드(2026-11-20 조사)
>   - 서비스 `src/server/u11-briefing/briefing/service.ts`: 실제 모드의 done 응답은 모두 `decide()`(1386~1428)의 두 갈래(같은 키 `current`, `latest` 대체)에서 나온다. 둘 다 `this.reveal(entry)`(1431~1433) → `revealView(viewOf(entry), this.pseudonymsOf(packHash))`다. 샘플 모드 done(1229~1234)은 슬롯에 넣지 않으므로 직전이 없다. 항목 `Entry { keyId, scopeLang, data, bytes, createdMs }`(401~408)이고 `createdMs = Date.parse(generatedAt)`(1682)다. `pseudonymsOf`(746~750)는 읽을 때 `keepPseudonyms`로 LRU를 갱신한다
>   - 앱 셸 `src/web/app-shell/use-resource.ts`: 키 `key#dataVersion#tick`, 폴링 없음, 키가 바뀌면 새 답까지 `value: null`
>   - U44 `src/web/u11-briefing/briefing/use-briefing.ts` 157~170: generating이면 `setTimeout(POLL_MS 1,000)` 하나와 `apiGet`, 답은 `shown { path, base, value }`로 들고 base가 같을 때만 씀
>   - 보고 `src/web/u8-reports-analytics/SummaryTab.tsx`: `makeBlob`(260~270) Markdown 갈래 동기, `u8-report-area`(351), 보고 영역 제목 `Box variant="h2"`(142). `export/markdown.ts` `summaryMarkdown(t, s, options)`(30), `MarkdownOptions { selfIncluded }`(11~14)
>   - 자리 `src/web/u3-hierarchy-people/slots.tsx` `SLOT_OWNERS`·`useSlot`, `src/web/app-shell/registry.ts` `SlotProps { slotId, context: Readonly<Record<string, string>> }`(32~36)
>   - 묶음 `vite.config.ts` `isAnomaliesModule`(226~234), 그룹 목록(440~500), `scripts/check-bundle.mjs` `CHART_CHUNKS`(327~344), `checkChartChunks`(370~397)
>   - 내보내기 `export/render.ts` `PIXEL_RATIO` 2, `export/pages.ts` `MAX_CANVAS_PX` 16,000, `pageSlices`(26~48)

## PD-1. 직전 찾기와 차이 계산 (NFR1.451·1.455·1.456, BR453.1~453.3·453.6)

| 항목 | 정함 |
|---|---|
| 자리 | `decide()`의 done 두 갈래. 보이는 항목(`current` 또는 `latest`)이 정해진 뒤 같은 동기 구간에서 `diffFor(slot, shown, place)`를 부른다. 결과가 있으면 `briefing: { ...this.reveal(shown.data), diff }`다 |
| 동기 | `decide()`와 `diffFor()` 사이에 await가 없다. 직전 항목과 그 가명표는 이 구간에서 한 번씩만 읽는다(NFR6.452). Node 한 스레드라 다른 요청의 `pruneMemory`가 끼어들 수 없다 |
| 던지지 않음 | 서비스의 `diffFor()`는 직전 찾기, 직전 되돌리기(`revealView`), `briefingDiff`를 한 `try`로 감싼다. 어디서 던지든(망가진 직전의 `items` 등) diff 없음이고 로그도 남기지 않는다. done 응답은 그대로 200이다(검토 R-05, RD-3) |
| 입력 형 | `diff.ts`가 `DiffEntry { keyId, scopeLang, createdMs, packHash, allDropped }`를 정의한다. 서비스는 슬롯의 `Entry`마다 `packHash = data.key.packHash`, `allDropped = data.briefing.allDropped`로 채워 넘긴다(생성기로 하나씩, 배열 복사 없음). 그래서 순수 파일이 서비스 형을 가져오지 않는다. 고른 `keyId`로 서비스가 `slot.entries.get()`을 다시 해 직전 항목을 얻는다(검토 R-05) |
| 직전 찾기 | 새 순수 파일 `briefing/diff.ts`의 `pickPrevious(entries, shown)`다. 슬롯 `entries.values()`를 한 번 돈다(많아야 200개). 거르는 조건은 `scopeLang`이 같음, `keyId`가 다름, (createdMs, keyId)가 보이는 항목보다 앞섬, `allDropped` 아님, `packHash`가 다름이다. 남은 것 가운데 (createdMs, keyId)가 가장 큰 하나를 고른다. 정렬하지 않고 최댓값만 들고 간다. 색인은 만들지 않는다 |
| 되돌리기 | 보이는 항목은 지금처럼 `this.reveal()`(LRU 갱신)이다. 직전 항목은 `revealView(viewOf(prev.data), this.peekPseudonyms(prev.packHash))`다. `peekPseudonyms`는 `Map.get`만 하고 LRU를 건드리지 않는다(SD-4) |
| 차이 | `briefingDiff(currentItems, previousItems, scopeLabel)`(순수). 안건마다 ItemKey 모음을 만든다. 근거의 (source, NFKC·앞뒤 공백 정리한 label)이고, 범위 합계 근거(label이 `scopeLabel`이거나 `scopeLabel + ':'`로 시작)와 '사람 N'이 남은 label은 뺀다. 같음은 모음이 겹치거나, 둘 다 빈 모음이면서 정리한 글자가 같은 것이다. 지금 5 × 직전 5 = 25쌍, 쌍마다 근거 6 × 6 = 36번 비교, 합 900번이 위다 |
| 결과 | `{ previousGeneratedAt, newItems, goneItems, pseudonymsKept? }`. `pseudonymsKept`는 직전 가명표가 없고 사라진 안건 글자나 근거 label에 '사람 N'이 남을 때만 true다(SD-3). 보이는 항목이 allDropped이면 계산하지 않는다 |
| '사람 N' 판정 | 서버 `privacy.ts`의 지금 판정 함수를 `diff.ts`가 가져온다. 새 정규식을 만들지 않는다 |

```ts
// interface level only
export function pickPrevious(entries: Iterable<DiffEntry>, shown: DiffEntry): DiffEntry | null;
export function briefingDiff(
  current: readonly BriefingSentence[], previous: readonly BriefingSentence[],
  scopeLabel: string, previousGeneratedAt: string, previousTableKept: boolean,
): BriefingDiff;
```

## PD-2. 보고 절의 조회와 폴링 (NFR1.452·1.454, BR451.2)

| 항목 | 정함 |
|---|---|
| 첫 조회 | `useResource('u11-report-org:' + lang, load)`. `load`는 `useCallback(signal => apiGet<BriefingState>(path, { signal }).then(a => a.data), [path])`이고 `path = '/briefings?scope=org&lang=' + lang`이다. 언어(경로)에만 묶어, 렌더마다 abort·다시 요청이 일어나지 않게 한다(검토 R-01, U44 `use-briefing.ts` 136~139와 같음). `share`는 쓰지 않는다(자리 하나). `failureLog`도 주지 않는다(콘솔 0건, SD-5) |
| 들고 있는 값 | `polled: { base, lang, value } \| null`. 보이는 값은 다음 순서로 고른다. (1) `polled`의 `base`가 지금 `useResource` 값과 같고 `lang`이 같으면 `polled.value`. (2) 아니면 `useResource` 값. (3) 그 값이 null이고(5분 다시 읽기로 셸 `dataVersion`이 바뀌어 키가 바뀐 순간) 직전에 보인 값이 같은 언어이면 그 값(ref `lastShown { lang, value }`). (4) 그것도 없으면 loading이다. 그래서 첫 조회와 언어 전환 때만 loading이고, 다시 읽기 때는 새 답이 올 때까지 직전 값을 보인다(검토 R-02). U44 `shown` 덮개와 같은 생각에 (3)을 더한 것이다 |
| 타이머 | 보이는 상태가 generating일 때만 effect 하나가 `setTimeout(1,000)`을 건다. 때가 되면 같은 경로를 `apiGet`으로 부르고, 답을 `polled`에 넣는다. effect의 의존은 `[generating, current, path, base]`다. `current`는 보이는 답 객체 자체라, 같은 generating 답이 새 객체로 와도 effect가 다시 돌아 다음 1초를 건다(검토 R-01, U44 170행과 같음). 정리가 먼저 돌므로 타이머는 늘 많아야 하나다. 화면 시험의 '1초 간격·조회 수'가 한 번 뒤 멈춤과 폭주를 둘 다 잡는다 |
| 정리 | effect 정리에서 `clearTimeout`과 `AbortController.abort()`를 한다. 상태가 generating이 아니게 될 때, 언어가 바뀔 때, 자리가 사라질 때 모두 이 정리가 돈다. 실패한 폴링 답은 버린다(보이는 값 그대로, 다음 1초에 다시) |
| 다시 조회 안 함 | ready·done·off·failed·blocked·unavailable이면 타이머가 없다. 5분 다시 읽기로 셸 `dataVersion`이 바뀌면 `useResource`가 한 번 다시 부른다(지금 규칙) |
| 언어 전환 | 키에 언어가 있어 `useResource`가 새로 부른다. `polled`는 lang이 달라 쓰이지 않는다. 그 렌더에서 상태는 loading이다(RD-1) |

## PD-3. 구조 올리기와 Markdown 동기 경로 (NFR1.453, BR451.3·454.1)

| 항목 | 정함 |
|---|---|
| 자리 그리기 | `SummaryTab`이 web-u3 `slots.tsx`의 `useSlot('reports.org-briefing')`로 찾은 부품을(U8의 새 가져오기, SD-6) 보고 영역 맨 아래(`ReportArea` 다음, 같은 `div` 안)에 `createElement(slot, { slotId, context: { timeZone }, onSection })`로 그린다. `timeZone`은 보고 기간의 시간대다. 자리 부품이 없으면 아무것도 그리지 않는다 |
| 콜백 | `onSection`은 `useCallback`으로 만든 고정 함수이고 `sectionRef.current`만 바꾼다. 상태를 바꾸지 않으므로 보고 화면이 다시 그려지지 않는다 |
| 구조 만들기 | u11 `report/report-section.ts`(순수)의 `sectionOf(state, t, timeZone, lang)` → `ReportBriefingSection`(화면용)과 `exportOf(section)` → `ReportExportSection`(Markdown용)이다. 화면과 Markdown은 같은 `lines`에서 나온다 |
| 올리는 때 | `useLayoutEffect`가 구조의 서명(lang, timeZone, state, generatedAt, packHash, dataChanged, droppedCount)이 바뀔 때만 `onSection(exportOf(section))`을 부른다. `timeZone`이 들어 있어, 보고 화면이 서버 시간대를 다시 정해 시각 줄만 바뀌어도 한 번 올린다(검토 R-03, 화면 시험: 시간대만 바뀐 렌더 → 호출 1회). 같은 generating 답이 다시 와도 서명이 같아 부르지 않는다. layout effect라 그림이 바뀐 그 커밋 안에서 ref가 바뀌고, 그 뒤의 클릭은 늘 새 구조를 본다 |
| Markdown | `makeBlob('markdown')`이 `summaryMarkdown(t, summary, { selfIncluded, briefing })`를 부른다. `briefing`은 자리 부품이 있으면 `sectionRef.current`(구조 또는 null), 없으면 `undefined`다. 빈 기간(`!summary.hasActivity`)에는 보고 영역과 절을 그리지 않으므로 `undefined`다(변경 2026-11-20, 인프라 설계 검토 R-02). `undefined`면 지금 Markdown 그대로(U8 시험 그대로), null이면 web-u8 문구 한 줄, 구조면 '## 조직 브리핑' 절이다. 동기이고 서버를 부르지 않는다 |
| CSV | 바뀌지 않는다(BR451.4) |

## PD-4. 보고 영역 높이 예산 (NFR1.453)

| 항목 | 정함 |
|---|---|
| 잴 것 | 코드 생성 첫 단계에서 샘플 모드 보고 화면(기본 기간)의 `u8-report-area` 높이를 Playwright로 1440px와 900px에서 한 번 잰다. 절이 붙기 전 값이고, 코드 요약에 적는다 |
| 절 최악 높이 | 문장 14개(요약 1·안건 5·특이점 5·다음 결정 3) × 200자 × 근거 6개, 머리·시각 둘·판정·버린 수 줄. 어림은 1440px 약 1,200px, 900px 약 1,900px다. 코드 생성 때 최악 크기 흉내 응답으로 잰 값을 같이 적는다 |
| 판정 | 폭마다 (지금 높이 + 절 최악 높이) ≤ 7,200 CSS px(8,000의 90%)면 진행한다. 넘으면 멈추고 묻는다(안: 화면 절에서 특이점·다음 결정을 개수 한 줄로, Markdown은 모두) |
| 순수 시험 | `pageSlices(잰 합, 1440, 2)`·`pageSlices(잰 합, 900, 2)` → `pngPossible` true, 쪽 수를 기대값으로 고정 |
| e2e | 최악 크기 조직 답(문장 14개, 200자, 근거 6개, 데모 글자)을 `page.route`로 조직 GET에 돌려준다. 보고 화면에서 PDF 5s 안, PNG 성공('tooTall' 안내 없음)을 본다. 변경(2026-11-20, 인프라 설계): 처음 설계는 흉내 서버에 시험 전용 값을 더한다고 했으나, 서버에 시험 전용 길을 새로 만들지 않으려고 브라우저 쪽 가로채기로 바꿨다(U39·U42 설정 답 가로채기 선례, infrastructure-specification.md 3절) |

## PD-5. 시간 시험 (NFR1.451, perf 프로젝트 10파일 그대로)

U33 perf 파일 `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`에 두 줄을 더한다. 지금 방식(예열 뒤 5회 중앙값, FACTOR 2)을 따른다.

| 줄 | 세계 | 한도 |
|---|---|---|
| 직전 찾기 + 차이 계산 | 실제 슬롯 항목 200개 = 보이는 항목 1 + 건너뜀 198(allDropped 197, 같은 packHash에 모델만 다른 것 1) + 직전 1(가장 오래됨). 모두 같은 범위·언어. 항목마다 안건 5, 문장마다 근거 6, 직전 묶음의 가명표 있음. 시작 색인 200파일 시험(NFR1.338)의 파일 넣기 방식으로 채운다 | `pickPrevious` + 직전 되돌리기 + `briefingDiff` ≤ 20ms(CI 40ms) |
| 직전이 있는 done GET warm | 같은 캐시를 가진 2,000 인텐트 세계(`briefingWorld()`)의 스페이스 범위 하나 | ≤ 300ms(CI 600ms) |

## PD-6. 묶음 (NFR8.451~8.454)

| 항목 | 정함 |
|---|---|
| 진입 | (1) u11 `boundary.tsx` `ReportOrgBriefingPlace`(LazyPlace 감싸기, 지금 u11 문구 셋 재사용). (2) `register.ts` 줄, `SLOT_OWNERS` 줄. (3) `SummaryTab`의 `useSlot`·ref·콜백·`createElement`. (4) `summaryMarkdown`의 절 붙이기 도우미 하나(줄 하나마다 근거 id 거르기·이스케이프·이음). (5) web-u8 문구 한 쌍. `SlotProps.onSection`과 공유 형은 형뿐이라 0B다 |
| 진입 판정 | 첫 단계에서 Node 22·24로 잰 기준 + 500B. 넘으면 (a) 도우미를 하나로 합친 상태인지 확인 → (b) 멈추고 묻는다(안: 넘친 만큼 몫을 늘림, U44 선례) |
| `briefing-report` 그룹 | `vite.config.ts`에 `REPORT_FOLDER = '/src/web/u11-briefing/report/'`와 `isBriefingReportModule`을 더한다. `isAnomaliesModule`에 `!normalized.includes(REPORT_FOLDER)`를 더한다. 그룹은 `name: 'briefing-report'`, `priority: -2`, `includeDependenciesRecursively: false`다(다른 지연 청크와 같음) |
| 경로 단언 | `check-bundle.mjs`에 `BRIEFING_REPORT_CHUNK`·`BRIEFING_REPORT_LIMIT_BYTES`(4,096)를 두고 `CHART_CHUNKS` 줄에 `forbid: [BRIEFING_CHUNK, ANOMALIES_CHUNK]`를 단다. `checkChartChunks`는 `forbid`가 있는 줄마다 그 청크들의 키를 찾고, 이 청크에서 정적으로 닿는 키(진입 제외) 안에 있으면 `the briefing-report path reaches the briefing chunk` 꼴의 오류를 더한다. 오류가 있으면 지금처럼 빌드가 실패한다 |
| `briefing-report` 내용 | `report/ReportBriefingSection.tsx`(부품과 PD-2 폴링), `report/report-section.ts`(순수 매핑), `report/report-messages.ts`(문구). 가져오는 것은 앱 셸(`use-resource`, `messages`, `shell-context`, `visual` `formatDateTime`·`TintedBadge`), api `apiGet`, u11 `messages.ts`의 `bundlesOf`(진입), shared 형뿐이다. `briefing/`·`anomalies/` 폴더와 u11 최상위 부품 파일은 가져오지 않는다 |
| 어림 | 문구 약 0.9KB + 폴링·매핑 약 1.4KB + 그리기 약 1.0KB = 약 3.3KB(한도 4,096B) |
| `briefing` 경로 | 카드 차이 줄·'새로' 배지·사라진 안건 펼침(`ExpandableSection`, 진입에 있는지 첫 단계에서 확인)과 그 문구를 `briefing/`에 더한다. 상단 어림 16,395B. 넘으면 사라진 안건 펼침과 그 문구를 `briefing/diff/` 하위 폴더로 옮겨 새 그룹 `briefing-diff`(`diff`가 있을 때만 `import()`)로 뗀다. 그때 할 일(검토 R-08): (a) `isBriefingModule`(`vite.config.ts` 276~279)에 `!normalized.includes('/src/web/u11-briefing/briefing/diff/')`를 더하고 `isBriefingDiffModule`과 그룹 `briefing-diff`(priority -2)를 더한다. (b) `check-bundle.mjs`에 `BRIEFING_DIFF_CHUNK`·`BRIEFING_DIFF_LIMIT_BYTES`(4,096)와 `CHART_CHUNKS` 줄을 더한다. (c) 그 줄의 `forbid`는 `[ANOMALIES_CHUNK]`다. 이 청크는 카드 안에서만 뜨므로 `briefing` 청크는 이미 받아져 있어 금지하지 않는다 |
| `report-export` | 바뀌지 않는다 |

## PD-7. 문구 자리 (NFR4.451, NFR8.452)

| 파일 | 청크 | 문구 |
|---|---|---|
| `u11-briefing/report/report-messages.ts` | `briefing-report` | 절 제목, 'AI 생성', 기준 시각 줄, 만든 시각 줄, 데이터 바뀜 줄, 줄 이름 다섯(요약·판정·안건 n·특이점 n·다음 결정 n), 판정 넷, 요약 버림 줄, 버린 문장 줄, 근거 낱말, 상태 여섯(loading·none-yet·generating·off·not-made·unavailable) |
| `u11-briefing/briefing/briefing-messages.ts` | `briefing` | 차이 줄 둘, '새로', '사라진 안건 n', 직전 가명 안내 |
| `u8-reports-analytics` 문구 묶음 | 진입 | '조직 브리핑을 불러오지 못했습니다' 한 쌍 |

- 판정 넷은 `briefing-messages.ts`에도 있지만 그 파일을 가져오면 `briefing` 청크가 경로에 든다. 그래서 같은 글자를 `report-messages.ts`에 따로 둔다. 문구 쌍 시험이 두 파일의 판정 글자가 같음을 단언한다.
- 접두는 `u11.report.`다(레지스트리 키 충돌 검사 밖, `briefing-messages.ts`와 같은 방식).
