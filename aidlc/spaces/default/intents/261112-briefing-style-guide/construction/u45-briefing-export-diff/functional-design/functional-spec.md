# 기능 명세 — U45 u45-briefing-export-diff

> 입력:
> - `functional-design-questions.md`(Q1~Q3 모두 A), `entities.md`, `rules.md`(BR451~BR454)
> - `inception/user-stories/stories.md`: 이 단위가 구현하는 스토리 US13.1 보고에 담긴 브리핑(AC13.1.1~13.1.3), US13.2 직전 브리핑과의 차이(AC13.2.1~13.2.2)
> - `inception/units-generation/unit-of-work.md` U45(service, M, Could)
> - `inception/requirements-analysis/requirements.md`: FR13.1·13.2, FR6.7
> - `inception/domain-design/components.md`: web-u8(내보내기), BriefingService(직전 보관·비교), BriefingScreens(차이 표시)
> - `inception/contract-design/contract-summary.md`: C50(BriefingView), C59(자리)

## 1. 범위

| 무엇 | 어디 | 규칙 |
|---|---|---|
| 보고 영역 맨 아래 '조직 브리핑' 절(PDF·PNG에 찍힘) | 새 자리 `reports.org-briefing`(u11 등록), web-u8 보고 영역 | BR451.1·451.2·451.5 |
| Markdown 내보내기의 '## 조직 브리핑' 절 | 자리 문맥 콜백 `onSection`(구조) → web-u8 `summaryMarkdown`(이스케이프) | BR451.3·454.1 |
| 브리핑이 없을 때 한 줄 | 보고 절, Markdown 절 | BR452.1 |
| 직전 브리핑과의 차이(새·사라진 안건) | 서버 브리핑 서비스 응답(`diff`), 새 순수 차이 계산, 브리핑 카드 | BR453 |

CSV는 바뀌지 않는다(BR451.4). 브리핑 캐시 형식·보관 규칙도 바뀌지 않는다(차이는 저장하지 않음).

## 2. 요청서·목업과 다른 점

1. **내보낼 브리핑은 조직 브리핑 하나다(Q1 A).** 보고 화면에는 기간만 있고 범위 거르개가 없다. 그래서 범위가 맞는 브리핑은 조직 브리핑뿐이다. 브리핑의 기준 시각은 보고 기간과 다르므로 따로 적는다.
2. **PDF는 Markdown에서 만들지 않는다.** 지금 PDF·PNG는 보고 영역을 그림으로 찍는다. 그래서 절을 보고 영역 안에 그려야 PDF에 들어간다. 단추가 그림에 찍히지 않도록 절은 읽기 전용이다.
3. **차이는 안건만 비교한다.** 요약·특이점·다음 결정은 매번 달라지는 것이 자연스럽다. 그래서 '새로 생긴 안건·사라진 안건'(FR13.2)만 본다.
4. **내보내기에는 차이를 넣지 않는다.** AC13.1은 브리핑과 근거 id·버린 수만 요구한다. 차이는 화면 카드에서 본다.

## 3. 지금 코드 (조사 결과, 2026-11-19)

- **보고 내보내기:** `src/web/u8-reports-analytics/`
  - `ExportMenu`는 `SummaryTab.tsx` 66~91, `makeBlob`·`exportAs`는 260~289다.
  - Markdown은 `export/markdown.ts` `summaryMarkdown` 30~74이고, 이스케이프 도우미는 `export/escape.ts` `escapeMarkdownText` 22~29다(지금은 조직 이름에만 씀).
  - PDF·PNG는 `export/render.ts`가 `u8-report-area`(`SummaryTab.tsx` 351)를 `html-to-image`로 찍고 `jsPDF`에 붙인다.
  - 보고 입력은 기간(`from`·`to`·`timeZone`)뿐이다.
  - 시험: `tests/u8-reports-analytics/web/{export.test.ts,reports.test.tsx}`(글자 내보내기는 서버를 다시 부르지 않음, BR63.2), e2e `reports.spec.ts`(CSV·Markdown 300ms, PDF·PNG 5s)
  - `SummaryTab`·`markdown.ts`·`escape.ts`는 진입 묶음이다.
- **브리핑 캐시:** `src/server/app-settings/briefing-cache.ts`(항목마다 파일 `<keyId>.json`), 서비스 `briefing/service.ts`
  - 슬롯마다 `entries`(keyId → 항목, 만든 시각 `createdMs`)와 `latest`(범위·언어 → keyId)가 있다(402~415).
  - 보관은 30일·200개·20MB(124~126)이고, 넘치면 오래된 것부터 지운다(`pruneMemory` 1711~1731).
  - `decide()`(1386~1428)는 같은 키가 없으면 `latest`로 done + dataChanged를 준다.
  - 샘플 모드는 슬롯에 넣지 않는다(1199~1235).
- **근거:** `BriefingEvidence { factId, label, value, unit, source, termId? }`(`briefings.ts` 140~151). 사실 id는 묶음마다 다시 매겨진다(`fact-pack.ts`).
- **카드:** `BriefingCard.tsx` `DoneBody` 114~166(요약 → 판정 → 안건 `<ol>` → 특이점 → 다음 결정 → 버린 수)
- **경계:** web-u8은 `src/web/u11-briefing/**`를 가져오지 못한다(`eslint.config.js`). 앞 선례는 C59 자리다.
- **묶음:** `briefing` 경로 15,345B / 16,384B(U44 뒤, Node 22·24). 진입 704,973B(U44 판정선 705,238B).

## 4. 보고 절과 Markdown 절

### 4.1 보고 영역 (1440px, 요약 탭)

```
기간 요약 (2026-10-01 ~ 2026-10-31)
[숫자 카드 다섯]
[조직별 표]
[각주]
+-- 조직 브리핑 -------------------------------------------- (AI 생성) --+
| 브리핑 기준 시각 2026-11-04 00:00 · 만든 시각 2026-11-04 09:12           |
| 요약: 결정 대기 2건과 오래 머문 단계 1건이 있습니다. (근거: f-3, f-12)   |
| 판정: 주의                                                              |
| 안건                                                                    |
|  1. checkout-redesign의 결정이 58시간 기다립니다. (근거: f-21)           |
|  2. …                                                                   |
| 특이점 / 다음 결정 (같은 모양)                                           |
| 버린 문장: 1개                                                          |
+------------------------------------------------------------------------+
```

- 위 절 전체가 `u8-report-area` 안에 있어 PDF·PNG에 찍힌다.
- 단추가 없다. 근거 id는 글자다.
- 글자는 React 글자 자식이다(FR6.7).
- dataChanged면 기준 시각 줄 아래에 '이 브리핑 뒤로 데이터가 바뀌었습니다'가 있다.

### 4.2 Markdown 절 (`## 조직별` 표 뒤)

```
## 조직 브리핑

- 브리핑 기준 시각: 2026-11-04 00:00
- 만든 시각: 2026-11-04 09:12
- 요약: <이스케이프한 글자> (근거: f-3, f-12)
- 판정: 주의
- 안건 1: <이스케이프한 글자> (근거: f-21)
- 특이점 1: …
- 다음 결정 1: …
- 버린 문장: 1개
```

- **자료 경로와 이스케이프(검토 R-01·R-02, BR451.3·454.1).**
  - u11 자리는 이스케이프하지 않은 구조 `ReportExportSection { title, lines: { label, text, evidenceIds }[], evidenceWord }`를 자리 문맥의 콜백 `onSection`으로 올린다. 조회 상태가 바뀔 때마다 올린다.
  - `SummaryTab`은 받은 값을 ref에 두고, Markdown을 만들 때 `summaryMarkdown`에 넘긴다. 동기이고 서버를 부르지 않는다.
  - `summaryMarkdown`이 제목·이름·글자·근거 낱말을 모두 `escapeMarkdownText`로 이스케이프한다(AC13.1.3). 근거 id는 `f-<숫자>` 꼴만 남긴다.
  - u11은 Markdown 기호를 쓰지 않는다.

### 4.3 상태와 줄 (Q2 A, BR452.1 — 화면·PDF·PNG·Markdown이 같은 글자)

| 상태 | 조건 | 보고 절(그래서 PDF·PNG)과 Markdown 절 |
|---|---|---|
| shown | done, 모두 버림 아님 | 4.1·4.2 모양. 요약이 버려졌으면 요약 줄은 '요약: 요약 문장은 근거와 맞지 않아 버렸습니다' |
| none-yet | ready, failed, off + sample | 조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다 |
| generating | generating(1초마다 다시 조회해 끝나면 shown으로) | 조직 브리핑을 만드는 중입니다 |
| off | off(실제 모드 꺼짐) | 브리핑이 꺼져 있습니다 |
| not-made | done + 모두 버림 | 조직 브리핑을 만들지 못했습니다 — 버린 문장 N개 |
| loading | 자리가 조회 중 | 조직 브리핑을 불러오는 중입니다(스피너 없음) |
| unavailable | 조회 실패 | 조직 브리핑을 불러오지 못했습니다 |
| (구조 없음) | 자리 청크가 아직 오지 않음·실패 | 화면은 LazyPlace의 지금 줄. Markdown은 web-u8 문구 '조직 브리핑을 불러오지 못했습니다'(진입의 유일한 새 문구). 변경(2026-11-20, 코드 생성 편차 1·코드 검토 R-03): Markdown에서는 이 문구가 '## 조직 브리핑' 아래 본문이 아니라 제목 한 줄(`## 조직 브리핑을 불러오지 못했습니다`)이다. 제목을 따로 두면 진입 문구가 한 쌍 더 들기 때문이다 |

## 5. 직전 브리핑과의 차이 (Q3 A)

### 5.1 계산 (서버, BR453.1~453.3·453.6)

1. done 응답을 만들 때 직전 항목을 고른다. 같은 (범위 종류, 범위 키, 언어)의 캐시 항목 가운데, 지금 항목보다 (만든 시각, keyId) 순서로 앞선 가장 늦은 것이다. allDropped 항목과 같은 packHash 항목은 건너뛴다. 없으면 diff 없음.
2. 지금 안건과 직전 안건마다 ItemKey 모음 {(source, 되돌린 label)}을 만든다. 되돌리기는 각 항목 묶음의 가명표로 한다. 다음 근거는 뺀다.
   - 범위 자신의 합계 근거: label이 범위 이름과 같거나 '<범위 이름>:'으로 시작하는 것
   - 되돌린 뒤에도 '사람 N'이 남은 근거
3. 같음을 정한다. 두 안건이 ItemKey를 하나라도 나누면 같은 안건이다. 모음이 빈 안건은 NFKC·공백·문장부호를 뺀 글자가 같으면 같은 안건이다.
4. 새 안건은 직전 어느 안건과도 같지 않은 지금 안건이고, 사라진 안건은 지금 어느 안건과도 같지 않은 직전 안건이다. 짝은 하나씩 맞추지 않는다.
5. `BriefingView.diff = { previousGeneratedAt, newItems, goneItems }`. 사라진 안건은 5개까지다(안건 상한).

### 5.2 카드 (BR453.5)

```
안건
 1. (새로) checkout-redesign의 결정이 58시간 기다립니다.   [근거]
 2. payments의 비용이 지난주의 2.1배입니다.                 [근거]
지난번(2026-11-03 09:00) 이후: 새 안건 1 · 사라진 안건 1
▸ 사라진 안건 1
   - billing의 막힌 단계가 풀렸습니다.                     [근거]
```

- '(새로)'는 엷은 배지다(U38 대비 표 안의 뜻).
- 새 안건·사라진 안건이 모두 0이면 '지난번(<시각>) 이후 새 안건·사라진 안건이 없습니다'다.
- 사라진 안건 펼침은 처음 접혀 있다.

### 5.3 흐름

- W1 첫 브리핑(AC13.2.2): 직전이 없다. diff가 없고, 카드는 지금 그대로다.
- W2 두 번째 브리핑(AC13.2.1): 데이터가 바뀐 뒤 [다시 만들기]를 누른다. 새 항목이 생기고 직전 항목이 남는다. 응답의 diff로 차이 줄이 보인다.
- W3 앱을 다시 켬: 캐시 항목은 디스크에서 다시 읽힌다. 다시 켠 뒤 처음 새로 만들면 지금 것만 가명표가 있다. 직전의 '사람 N'이 남은 근거는 비교에서 빠지고, 사라진 안건 펼침에 가명 안내 줄이 보인다(BR453.2·453.5).

## 6. 시험에 주는 영향 (기존 시험 이동)

| 시험 | 바뀌는 기대 | 원칙 |
|---|---|---|
| U8 `tests/u8-reports-analytics/web/export.test.ts` | Markdown 끝에 '## 조직 브리핑' 절(등록된 절이 있을 때) | 단언 수 그대로, 이유를 코드 요약에 |
| U8 `tests/u8-reports-analytics/web/reports.test.tsx` | 보고 영역 안 자리 하나. 글자 내보내기는 서버를 다시 부르지 않음(그대로) | 같음 |
| U8 e2e `reports.spec.ts` | 보고 영역에 절이 있어도 CSV·Markdown 300ms, PDF·PNG 5s 그대로 | 녹색 그대로 |
| `SLOT_OWNERS` 시험 | 자리 `reports.org-briefing` | 같음 |
| U33·U36 카드 시험 | diff 없으면 지금 그대로 | 녹색 그대로 |

## 7. 시험 범위 (뒤 단계로 넘김)

- **서버 시험**
  - 직전 찾기: 시각 순서, 같은 시각의 keyId 순서, allDropped·같은 packHash 건너뜀, `latest`를 지운 뒤, 다른 범위·언어 무시, 샘플 없음
  - 같은 안건 판정 표: BR453.2 시험 열 갈래
  - 새·사라짐 표: 두 방향, 하나가 둘과 같음
  - diff 없음 두 갈래
  - 응답에 직전 요약·특이점 없음
  - 다시 켠 뒤 첫 비교(직전만 가명표 없음)
  - 계약 불변
- **화면 시험**
  - 보고 절: 4.3절 표 여덟 줄, 기준 시각, 근거 id 글자, 단추 0, 태그 글자 그대로
  - Markdown 절: 이스케이프·근거 id 꼴 검사·버린 수·구조 없음 문구
  - 콜백 경로: 내보내기 추가 요청 0, Markdown 동기
  - 언어 전환 → 다시 조회
  - 카드 차이 줄·배지·펼침·가명 안내
- **e2e**
  - 샘플 모드 보고 화면의 절(없음 줄)
  - 흉내 서버에서 조직 브리핑을 만든 뒤 보고 절·Markdown 내려받기 내용
  - 두 번 만든 뒤 차이 줄
  - PDF 만들기: 보고 영역 높이가 절만큼 는 뒤에도 쪽 나누기 한계(`MAX_CANVAS_PX` 16,000, `ExportTooTallError`) 안이고 5s 안. 바깥 요청 0, CSP 위반 0
  - axe 두 테마
- **NFR 단계가 정할 것(검토 R-07)**
  - **청크 배치:** 보고 절 부품과 구조 만들기는 `briefing` 청크(u11 `briefing/` 폴더)에 둔다. 카드 차이 표시도 같은 청크다. `briefing` 경로는 남은 약 1,039B이고, 어림은 보고 절 +500~700B, 차이 표시 +400~600B, 문구 +250~350B로 합 +1.15~1.65KB다. 넘칠 수 있다. 그래서 NFR 설계가 보고 절을 새 지연 청크로 뗄지 먼저 정한다.
  - **진입에 드는 것:** 자리 문(`boundary.tsx`의 보고 자리 감싸기), u11 `register.ts` 줄, SLOT_OWNERS 줄, `SummaryTab`의 자리 줄·콜백·ref, `summaryMarkdown`의 절 붙이기(일반 코드), web-u8 문구 한 쌍. 어림은 +250~450B다. U45 몫은 처음 0이었으므로 NFR 요구가 몫을 정한다.
  - 차이 계산 시간(캐시 200개 가운데 같은 범위·언어만 훑기)

## 7-1. 요구사항 대응 (FR·계약 → 규칙, 검토 R-08)

`traceability.json`은 수용 기준만 대응한다. 그 밖의 근거는 아래 규칙이 맡는다.

| 요구·계약 | 규칙 |
|---|---|
| FR13.1 | BR451.1~451.5, BR452.1, BR454.1 |
| FR13.2 | BR453.1~453.6 |
| FR6.7(React 글자만) | BR451.1(보고 절), BR453.5(사라진 안건) |
| C50(`BriefingView.diff?`) | BR453.3, BR454.2 |
| C59(자리 `reports.org-briefing`, 문맥 콜백) | BR454.1 |

## 8. 엔티티 관계 (entities.md에서 끌어온 보기)

```mermaid
erDiagram
  BriefingView ||--o| BriefingDiff : "diff (직전이 있을 때)"
  BriefingDiff ||--o{ Sentence : "goneItems"
  Sentence ||--o{ ItemKey : "근거 (source, label)"
  ReportBriefingSection ||--o| BriefingView : "조직 범위 done"
  ReportExportSection }o--|| ReportBriefingSection : "같은 내용의 Markdown"
```

글자 대체: 브리핑 응답은 직전 브리핑이 있을 때 차이 하나를 가진다. 차이는 사라진 안건 문장들을 담는다. 문장마다 근거에서 (source, label) 대상 키를 만든다. 보고 절은 조직 범위의 done 브리핑을 그리고, Markdown 절은 그 내용을 이스케이프한 글자다.

## 9. 규칙 요약 (rules.md에서 끌어온 보기)

| ID | 요약 |
|---|---|
| BR451 | 보고 영역 맨 아래 조직 브리핑 절, 열 때 한 번 조회, Markdown 절 이스케이프, CSV 그대로, 기준 시각 따로 |
| BR452 | 없을 때 이유 한 줄 |
| BR453 | 직전 찾기, 근거 대상 겹침, 새·사라짐, 없으면 비교 없음, 카드 줄·배지·펼침, 서버 계산 |
| BR454 | 자리·등록으로만 잇기, 계약 더하기만 |

## Assumptions & Open Questions

- [assumption] 샘플 모드에서는 대시보드에서 조직 샘플을 만들기 전까지 보고 절이 '아직 없습니다'다. 샘플 GET이 그 전까지 ready이기 때문이다(U36 규칙 그대로).
- [assumption] 직전 브리핑은 캐시에 남아 있을 때만 비교된다(30일·200개·20MB). 그보다 오래된 것은 없는 것으로 본다.
- [assumption] 차이 계산은 같은 범위·언어 항목만 훑는다. 캐시 200개를 넘지 않으므로 응답 시간 영향은 작다고 어림한다. NFR 요구에서 잰다.
- 열린 질문: 없음.
