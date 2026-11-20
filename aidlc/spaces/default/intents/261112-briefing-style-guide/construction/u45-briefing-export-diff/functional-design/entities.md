# 엔티티 — U45 u45-briefing-export-diff

> 입력: `functional-design-questions.md`(Q1~Q3 모두 A), 계약 C50·C59, 지금 코드(2026-11-19 조사, `functional-spec.md` 3절)
>
> 새 저장 파일은 없다. 직전 브리핑은 지금 브리핑 캐시(앱 데이터 폴더 `briefings/`, 30일·200개·20MB)에 이미 있는 항목을 쓴다. 아래는 새로 생기는 값 모양만 적는다.

```yaml
entities:
  - name: ItemKey
    description: 안건 하나가 가리키는 근거 대상 하나(Q3 A). 값은 보지 않는다.
    attributes:
      - { name: source, type: string, required: true, constraints: "근거 사실의 source(C55, 닫힌 목록). 사실 종류가 이 이름에 들어 있다" }
      - { name: label, type: string, required: true, constraints: "근거 사실의 대상 이름. 그 브리핑 묶음의 가명표로 되돌린 글자. 표가 없으면 저장된 글자 그대로" }
    constraints:
      - "두 ItemKey는 source와 label이 글자 그대로 같을 때 같다(NFKC, 앞뒤 공백 정리 뒤)"
      - "사실 id(f-n)는 쓰지 않는다. 묶음마다 다시 매겨지기 때문이다"
      - "범위 자신의 합계 근거(label이 범위 이름이거나 '<범위 이름>:'으로 시작)와 '사람 N'이 남은 근거는 ItemKey로 만들지 않는다(BR453.2)"

  - name: BriefingDiff
    description: 지금 브리핑과 같은 범위·언어의 직전 브리핑 사이 안건의 차이. C50 BriefingView의 선택 필드 diff.
    attributes:
      - { name: previousGeneratedAt, type: datetime, required: true, constraints: "직전 브리핑을 처음 만든 시각" }
      - { name: newItems, type: list, required: true, constraints: "지금 items의 0부터 센 자리 번호 목록, 오름차순" }
      - { name: goneItems, type: list, required: true, references: Sentence, constraints: "직전 items 가운데 짝이 없는 것. 되돌린 글자와 근거 그대로, 직전 순서" }
      - { name: pseudonymsKept, type: boolean, required: false, constraints: "변경(2026-11-20, U45 NFR 설계 SD-3): 직전 가명표가 없고 사라진 안건 글자나 근거 label에 '사람 N'이 남을 때만 true. 카드는 이 값으로 가명 안내 줄을 보인다(BR453.5). '사람 N' 판정은 서버에만 둔다" }
    constraints:
      - "직전 브리핑이 없으면 필드가 없다(AC13.2.2)"
      - "지금 브리핑이 모두 버림(allDropped)이면 필드가 없다"

  - name: ReportBriefingSection
    description: 보고 영역 맨 아래의 '조직 브리핑' 절과, Markdown 내보내기에 들어가는 같은 내용(Q1 A). 화면 상태이며 저장하지 않는다.
    attributes:
      - { name: state, type: enum, required: true, allowed: [loading, shown, none-yet, off, not-made, generating, unavailable], constraints: "functional-spec.md 4.3절 표와 일대일(구조 없음은 상태가 아니라 자리 청크가 없는 경우)" }
      - { name: asOf, type: datetime, required: false, constraints: "shown일 때 브리핑 기준 시각" }
      - { name: generatedAt, type: datetime, required: false }
      - { name: sentences, type: list, required: false, constraints: "요약·안건·특이점·다음 결정. 문장마다 근거 id 목록" }
      - { name: droppedCount, type: count, required: false }
      - { name: dataChanged, type: boolean, required: false }
    constraints:
      - "보고 화면을 열 때 한 번 불러오고, 내보낼 때 다시 부르지 않는다"
      - "단추([만들기]·[다시 만들기]·[근거])를 그리지 않는다. 근거 id는 글자로 쓴다"

  - name: ReportExportSection
    description: 보고 Markdown 내보내기에 붙는 절 하나의 구조(검토 R-01·R-02). u11 자리가 자리 문맥 콜백 onSection으로 올린다. 이스케이프하지 않은 글자이고, web-u8이 이스케이프한다. 형은 src/shared/contracts/reports.ts.
    attributes:
      - { name: title, type: string, required: true, constraints: "절 제목('조직 브리핑' / 'Org briefing')" }
      - { name: lines, type: list, required: true, constraints: "줄마다 { label, text, evidenceIds }. label은 '요약'·'안건 1' 같은 이름, evidenceIds는 f-<숫자> 꼴만" }
      - { name: evidenceWord, type: string, required: true, constraints: "'근거' / 'Evidence'" }
```

## 요약

- **같은 안건:** 근거 사실의 (source, 되돌린 대상 이름)이 하나라도 겹치면 같은 안건이다. 값과 사실 id는 보지 않는다.
- **차이:** 서버가 응답 때 계산해 `diff`로 싣는다. 직전이 없거나 모두 버렸으면 싣지 않는다.
- **보고 절:** 보고 화면을 열 때 조직 브리핑을 한 번 불러와 보고 영역에 그린다. 그래서 PDF·PNG에 그대로 찍힌다. Markdown에도 같은 내용이 이스케이프된 절로 붙는다.
