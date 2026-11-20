# 성능 요구 — U45 u45-briefing-export-diff

> 입력:
> - 이 단위 기능 설계 `functional-design/{functional-spec,rules}.md`(BR451~BR454, 검토 반영판, BR451.2는 이 NFR 검토 R-01 변경 줄 반영)
> - `inception/requirements-analysis/requirements.md`(NFR1, NFR8)
> - U8 시험: CSV·Markdown 내보내기 300ms, PDF·PNG 5s(`tests/e2e/u8-reports-analytics/reports.spec.ts` 120~165), 글자 내보내기는 서버를 다시 부르지 않음(BR63.2)
> - U8 내보내기 한계: `export/render.ts` `PIXEL_RATIO` 2, `export/pages.ts` `MAX_CANVAS_PX` 16,000. 그래서 PNG는 보고 영역이 8,000 CSS px 이하일 때만 된다(`pngPossible`). PDF는 쪽마다 영역을 그린다(쪽 높이 = min(폭 × A4 가로 비, 8,000))
> - U33 perf `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`(GET cold 1,000ms·warm 300ms, 캐시 적중 300ms, U44 조직 GET 줄 포함), perf 프로젝트 10파일
> - 브리핑 캐시: 슬롯마다 항목 많아야 200개(`BRIEFING_MAX_ITEMS`, 범위·언어와 상관없는 전체 상한), 범위·언어별 색인 없음
> - 모델 출력 상한 C56 `OUTPUT_LIMITS`: 문장 200자, 문장마다 근거 6개, 안건 3~5, 특이점 0~5, 다음 결정 0~3, 요약 1 → 문장 많아야 14개
> - U44 뒤 실측(Node 22·24): 진입 704,973B, `briefing` 경로 15,345B / 16,384B, `report-export` 경로 약 132KB / 150KB
> - 요청자 NFR Q1 A(진입 몫 +500B), Q2 A(보고 절을 새 지연 청크 `briefing-report`로)
>
> 이 단위의 NFR 번호는 모두 `.45x` 꼴(4xx 번대)이다. U8의 `NFR2.45`·`NFR2.43` 같은 두 자리 번호와 다르다.

## 1. 시간

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.451 | done 응답에 차이(diff)를 더해도 브리핑 GET·POST의 한도는 그대로다. 2,000 인텐트 규모에서 cold 1,000ms·warm 300ms, 캐시 적중 300ms다. **직전 찾기는 그 슬롯의 전체 항목(많아야 200개)을 한 번 훑으며 같은 (범위 종류, 범위 키, 언어)만 거른다.** 색인은 만들지 않는다. 200개 상한이라 한 번 훑기로 충분하고, 색인은 캐시 형식과 되돌리기(NFR6.453)를 건드리기 때문이다. 직전 찾기와 차이 계산을 합쳐 한 응답에 20ms 이하다. | **U33 perf 파일에 두 줄을 더한다(perf 프로젝트 10파일 그대로).** (a) 최악 세계: 슬롯 항목 200개, 그중 같은 범위·언어 199개가 모두 건너뜀 대상(allDropped이거나 지금과 같은 packHash)이고, 가장 오래된 마지막 하나가 직전이다. 항목마다 안건 5, 문장마다 근거 6, 가명표 있음. 이 세계에서 직전 찾기 + 차이 계산 ≤ 20ms(5회 중앙값, CI 여유 2배). (b) 같은 캐시를 가진 2,000 인텐트 세계에서 **직전이 있는** done GET warm ≤ 300ms. 서버 풀에는 시간 시험을 두지 않는다 |
| NFR1.452 | 보고 화면 첫 표시와 숫자 카드는 조직 브리핑을 기다리지 않는다. 보고 절은 자기 지연 청크(`briefing-report`)와 자기 요청으로 따로 뜬다. | 기존 U8 e2e 녹색, 보고 화면 시험(절이 불러오는 중이어도 카드·표가 보임) |
| NFR1.453 | CSV·Markdown 내보내기는 300ms 안이고, Markdown 갈래는 동기다. 내보낼 때 서버 요청은 0회다(BR63.2). **PDF·PNG는 보고 영역이 절만큼 길어져도 5s 안이고, 지금 PNG가 되는 화면은 절이 붙어도 PNG가 된다.** 높이 예산은 이렇다. (1) 코드 생성 첫 단계에서 샘플 모드 보고 화면의 지금 `u8-report-area` 높이를 1440px와 900px(e2e 최소 폭)에서 한 번 재고 코드 요약에 적는다. (2) 절의 최악 높이 어림: 문장 14개 × 200자 × 근거 6개, 머리·시각·판정·버린 수 줄 포함. 1440px에서 약 1,200px, 900px에서 약 1,900px다. (3) 예산은 `(지금 높이 + 절 최악 높이) × 2 ≤ 16,000`, 곧 합이 8,000 CSS px 이하다. 재 보니 합이 7,200px(여유 10%)를 넘으면 멈추고 묻는다. 그때 미리 정한 안은 '보고 영역 절에서는 특이점·다음 결정을 개수 한 줄로 줄이고 Markdown에는 모두 싣는다'다. 문장 수는 C56이 14개로 이미 묶으므로 따로 줄 수 상한을 두지 않는다. | (a) 순수 시험: `pageSlices`에 (재 본 높이 + 절 최악 높이)를 1440·900px 폭으로 넣으면 `pngPossible` true, 쪽 수 기록. (b) 새 e2e: 흉내 서버가 최악 크기 응답(문장 14개, 200자, 근거 6개)을 준 뒤 보고 화면에서 PDF 5s 안, PNG 성공(‘tooTall’ 안내 없음). (c) U8 e2e 그대로(300ms, 5s), U8 `reports.test.tsx` 서버 요청 수 시험 그대로 |
| NFR1.454 | **보고 절은 자기 폴링을 가진다(검토 R-01).** 앱 셸 `useResource`에는 다시 조회 기능이 없고, `reload()`는 새 답이 올 때까지 값을 null로 돌려 '불러오는 중'으로 깜빡이게 하므로 쓰지 않는다. 방식은 이렇다. (1) 첫 조회는 `useResource`(키에 화면 언어 포함)다. (2) 보이는 상태가 generating이면 타이머 하나로 1초 뒤 같은 경로를 `apiGet`으로 한 번 부르고, 답을 (키, 값)으로 들고 있는다. 답이 아직 generating이면 다시 1초 뒤 부른다. (3) 새 답이 올 때까지 직전 값을 그대로 보인다. 같은 키 안에서는 '불러오는 중'으로 돌아가지 않는다. (4) 상태가 generating이 아니게 되면 타이머를 지운다. 화면 언어가 바뀌거나 자리가 사라지면 타이머를 지우고 요청을 abort한다. 들고 있던 값은 키가 다르면 쓰지 않는다. (5) ready·done·off 등이면 다시 조회하지 않는다. U44 `use-briefing.ts`의 `shown` 덮개(경로·base 비교)와 같은 생각이지만 그 파일을 가져오지 않고 새 청크 안에 다시 쓴다. | 화면 시험(가짜 시계): generating → 1초 간격 조회, 폴링 중 '불러오는 중' 줄이 다시 나타나지 않음, generating → done 뒤 조회 멈춤, ready면 5분 뒤에도 조회 1회 그대로, 언어 전환 → 이전 요청 abort 후 1회, 언마운트 → 타이머 0개. **`onSection` 호출 수 = 상태가 바뀐 수**(같은 generating 답이 다시 와도 호출 없음) |

## 2. 묶음 크기

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR8.451 | **진입 판정선**은 CI(Node 22·24) 기준 + 500B다(요청자 Q1 A). 기준은 코드 생성 첫 단계에서 잰 값이고, 지금은 704,973B라 판정선은 705,473B다. 도구 한도 709,610B는 절대 한도다. 진입에 드는 것은 다섯이다. (1) 보고 자리 문(u11 `boundary.tsx`). (2) u11 `register.ts`·SLOT_OWNERS 줄. (3) `SummaryTab`의 자리 줄·`onSection` 콜백·ref. (4) `summaryMarkdown`의 절 붙이기(근거 id 검사, 줄마다 `escapeMarkdownText`, 이스케이프 도우미는 지금 것). (5) web-u8 문구 한 쌍('조직 브리핑을 불러오지 못했습니다'). 일곱 상태 문구는 u11 새 청크에 있으므로 진입에 들지 않는다. 어림은 +250~550B이고 상단은 판정선을 50B 넘을 수 있다. **넘을 때 미리 정한 후속**: (a) 절 붙이기를 세 문장 묶음에 같이 쓰는 도우미 하나로 줄인다. (b) 그래도 넘으면 멈추고 묻는다. 그때 안은 'U44처럼 몫을 넘친 만큼 늘림(도구 한도 안)'이다. | 고치기 전과 후 `npm run build` + check-bundle(Node 22·24, 참고 Node 26 + 약 600B), 판정선 대조 |
| NFR8.452 | 보고 절은 새 지연 청크 `briefing-report`다(요청자 Q2 A). 한도는 4,096B다(`briefing-settings`·`glossary` 선례). 이 청크는 U44 `use-briefing.ts`·`BriefingCard`·`briefing/briefing-messages.ts`·`part-messages.ts`를 가져오지 않는다. 그래서 경로에 `briefing`·`anomalies` 청크가 들지 않는다. 이를 지키려고 다음 넷을 한다(검토 R-04). (1) **vite 그룹**: `vite.config.ts`에 `u11-briefing/report/` 폴더를 `briefing-report` 그룹으로 더하고, `isAnomaliesModule`이 이 폴더를 제외하게 한다(지금 `briefing/`·`settings/` 제외와 같은 꼴). (2) **경로 단언**: `check-bundle.mjs`의 `CHART_CHUNKS` 줄에 '이 경로에 없어야 할 청크' 목록(`briefing`, `anomalies`)을 더하고, `checkChartChunks`가 경로 파일에 그 청크가 있으면 오류로 빌드를 실패시킨다. (3) **문구 파일**: 보고 절 전용 문구 `u11-briefing/report/report-messages.ts`(ko·en)를 새 청크에 둔다. 절 제목, 줄 이름 다섯(요약·판정·안건·특이점·다음 결정), 상태 일곱, 근거 낱말, 'AI 생성' 배지, 시각 줄이다. gzip 어림 약 0.9KB다. (4) 청크 크기 어림: 문구 0.9KB + 폴링·일곱 상태 매핑 약 1.4KB + 절 그리기 약 1.0KB = 약 3.3KB로, 4,096B 안에 약 0.8KB 여유가 있다. 넘으면 문구를 줄이고 매핑 함수를 합친 뒤, 그래도 넘으면 멈추고 묻는다. | check-bundle 새 경로 줄 ≤ 4,096B, **경로에 `briefing`·`anomalies` 청크가 있으면 check-bundle 오류**(순수 시험으로 그 오류를 확인), 청크 목록 시험에 세 항목: `isAnomaliesModule`이 `report/`를 제외함, `briefing-report` 그룹, 금지 청크 단언 |
| NFR8.453 | `briefing` 경로(특이점 청크 포함)에는 카드 차이 표시(배지·줄·사라진 안건 펼침)와 그 문구만 는다. 한도 16,384B, 남은 몫 1,039B다. 어림은 차이 표시 +400~700B, 문구 +250~350B로 +650~1,050B다. **상단은 16,395B로 한도를 11B 넘을 수 있다.** 넘을 때 미리 정한 후속은 '사라진 안건 펼침과 그 문구를 새 지연 청크 `briefing-diff`(한도 4,096B, 차이가 있을 때만 부름)로 떼고 `briefing`에는 배지와 한 줄만 둔다'다. 그래도 넘으면 멈추고 묻는다. | check-bundle `briefing` 경로 줄(떼면 `briefing-diff` 경로 줄도) |
| NFR8.454 | `report-export` 경로(150KB)는 그대로다. 진입 금지 글자·서버 전용 글자는 0건 그대로다. | check-bundle 줄 |
