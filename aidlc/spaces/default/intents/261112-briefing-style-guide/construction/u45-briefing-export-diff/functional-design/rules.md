# 업무 규칙 — U45 u45-briefing-export-diff

> 입력:
> - `functional-design-questions.md`(Q1~Q3 모두 A)
> - `inception/user-stories/stories.md`: US13.1 AC13.1.1~13.1.3, US13.2 AC13.2.1~13.2.2
> - `inception/requirements-analysis/requirements.md`: FR13.1·13.2, FR6.7(React 글자만)
> - `inception/domain-design/components.md`: web-u8(내보내기), BriefingService(직전 보관·비교), BriefingScreens(차이 표시)
> - 계약 C50(BriefingView), C59(자리)
> - 앞 단위 규칙: U8 BR63.2(글자 내보내기는 서버를 다시 부르지 않음)·이스케이프 순서, U33 캐시, U34 가명, U44 조직 범위

```yaml
rules:
  # BR451 — 보고에 담긴 조직 브리핑 (Q1 A)
  - id: BR451.1
    statement: 보고 영역 맨 아래에 '조직 브리핑' 절이 있다.
    category: policy
    applies_to: web-u8 SummaryTab(보고 영역 u8-report-area), 새 자리 reports.org-briefing
    trigger: 보고 화면의 요약 탭
    logic: "보고 영역(그림으로 찍히는 영역) 안 맨 아래에 자리 `reports.org-briefing`을 둔다. u11이 이 자리를 등록한다. web-u8은 u11을 가져오지 않는다(C59 자리 규칙, ADR-007). 절에는 머리 '조직 브리핑', 'AI 생성' 배지, '브리핑 기준 시각 <asOf>'·'만든 시각 <generatedAt>', 요약, 상태 판정, 안건, 특이점, 다음 결정, 버린 문장 수가 있다. 문장마다 끝에 '(근거: f-3, f-7)'처럼 근거 id를 글자로 쓴다. 단추([만들기]·[다시 만들기]·[근거])는 없다. 그래서 PDF·PNG는 이 절을 그대로 찍는다."
    violation: "화면 시험: 절이 보고 영역 안 맨 아래, 단추 0개, 근거 id 글자. e2e: PDF·PNG 만들기 전 영역에 절이 있음"
    source: AC13.1.1, FR13.1

  - id: BR451.2
    statement: 보고 화면을 열 때 조직 브리핑을 한 번 불러오고, 내보낼 때 다시 부르지 않는다.
    category: constraint
    applies_to: reports.org-briefing 자리, 보고 내보내기
    trigger: 보고 화면 열기, 내보내기
    logic: "자리는 GET `/briefings?scope=org&lang=<화면 언어>`를 한 번 부른다(U44 `useBriefing({ org: true })`). 이 조회는 브리핑을 만들지 않는다(AC3.1.2). generating이면 그 훅이 지금처럼 1초마다 다시 조회해, 끝나면 절이 바뀐다. 내보내기는 이미 받은 값만 쓴다. 그래서 U8 BR63.2 '글자 내보내기는 서버를 다시 부르지 않는다'가 그대로이고, Markdown 갈래는 지금처럼 동기다(300ms 한도 그대로). 화면 언어가 바뀌면 다시 부른다(기존 자원 키 규칙). 변경(2026-11-20, U45 NFR 요구 검토 R-01, 요청자 NFR Q2 A): 보고 절은 새 지연 청크 `briefing-report`에 있고 U44 `useBriefing`을 가져오지 않는다. 첫 조회는 앱 셸 `useResource`로 하고, generating일 때의 1초 다시 조회는 절이 가진 타이머 하나로 한다. 새 답이 올 때까지 직전 값을 그대로 보이므로 '불러오는 중'으로 돌아가지 않는다. 자세한 방식은 NFR1.454다."
    violation: "화면 시험: 보고 화면 열기 → 조직 조회 1회, Markdown·CSV 내보내기 → 추가 요청 0회(U8 시험 그대로)"
    source: AC13.1.1, U8 BR63.2

  - id: BR451.3
    statement: Markdown 내보내기에는 같은 내용의 '## 조직 브리핑' 절이 붙고, 모델 글자는 모두 이스케이프한다.
    category: validation
    applies_to: web-u8 summaryMarkdown, u11 내보내기 절 제공
    trigger: Markdown 내보내기
    logic: "절은 '## 조직 브리핑', 기준 시각·만든 시각 줄, 문장마다 '- <이름>: <글자> (근거: f-n, …)' 한 줄, 끝에 '버린 문장: N개' 줄이다. 붙이는 자리는 '## 조직별' 표 뒤다. **이스케이프는 web-u8 한 곳에서만 한다(검토 R-01).** u11은 이스케이프하지 않은 구조만 넘긴다(BR454.1의 `ReportExportSection`: 제목, 줄마다 이름·글자·근거 id, 근거 낱말). web-u8 `summaryMarkdown`이 제목·이름·글자·근거 낱말을 모두 지금 도우미 `escapeMarkdownText`(백슬래시 → 기호 → 줄바꿈 → 링크 끊기, U8)로 이스케이프한다. 근거 id는 'f-' + 숫자인지 검사하고, 아니면 그 id를 버린다. 그래서 이스케이프 규칙은 U8 한 곳에 남는다. u11은 Markdown 기호를 쓰지 않는다."
    violation: "시험: 마크다운 문법(`# * _ [ ] ( ) | < > !` 등)을 담은 가짜 응답 → 내보낸 글을 GFM으로 그려도 링크·이미지·제목·표·스크립트가 생기지 않음(AC13.1.3), 근거 id·버린 수 있음"
    source: AC13.1.1, AC13.1.3, FR13.1

  - id: BR451.4
    statement: CSV 내보내기는 바뀌지 않는다.
    category: constraint
    applies_to: web-u8 summaryCsv
    trigger: CSV 내보내기
    logic: "CSV는 숫자 표 전용이라 브리핑을 넣지 않는다. AC13.1은 Markdown·PDF만 요구한다. PNG는 PDF와 같은 영역을 찍으므로 절이 함께 들어간다."
    violation: "U8 CSV 시험 그대로 녹색"
    source: FR13.1

  - id: BR451.5
    statement: 브리핑 기준 시각은 보고 기간과 따로 적는다.
    category: policy
    applies_to: 보고 절, Markdown 절
    trigger: 늘
    logic: "브리핑은 정시 기준 시각(asOf)의 사실로 만든 것이고 보고 기간(from~to)과 다르다. 그래서 절 머리 바로 아래에 '브리핑 기준 시각'을 적고, 기간 숫자와 같은 줄에 두지 않는다. dataChanged면 '이 브리핑 뒤로 데이터가 바뀌었습니다' 한 줄을 더한다."
    violation: "화면 시험: 기준 시각 줄, dataChanged 줄"
    source: AC13.1.1

  # BR452 — 브리핑이 없을 때 (Q2 A)
  - id: BR452.1
    statement: 내보낼 브리핑이 없으면 절은 두고 이유 한 줄을 쓴다.
    category: policy
    applies_to: 보고 절, Markdown 절
    trigger: 조직 조회 결과가 done이 아님
    logic: "상태와 줄은 functional-spec.md 4.3절 표 하나로 정한다. 화면(그래서 PDF·PNG)과 Markdown은 같은 글자다(검토 R-06). 요점: 불러오는 중은 스피너 없이 '조직 브리핑을 불러오는 중입니다' 한 줄이다. 그래서 그때 찍은 PDF에도 그 글자만 들어간다. 자리 청크가 아직 오지 않아 web-u8이 받은 구조가 없으면 Markdown은 web-u8의 문구 한 쌍 '조직 브리핑을 불러오지 못했습니다'를 쓴다. 이것이 진입에 드는 유일한 새 문구다. 내보내기는 기다리지 않고, 어느 경우에도 오류 없이 끝난다."
    violation: "화면 시험: 표의 상태마다 화면 줄 = Markdown 줄, 구조 없음 → web-u8 문구, 내보내기 오류 0"
    source: AC13.1.2

  # BR453 — 직전 브리핑과의 차이 (Q3 A)
  - id: BR453.1
    statement: 직전 브리핑은 같은 범위·언어의 저장된 브리핑 가운데 지금 것보다 먼저 만든 가장 최근 것이다.
    category: calculation
    applies_to: briefing/service.ts(캐시 항목)
    trigger: done 응답을 만들 때
    logic: "같은 (범위 종류, 범위 키, 언어)의 캐시 항목 가운데, 지금 보이는 브리핑보다 앞선 것에서 가장 늦은 것이다. **고르는 규칙(검토 R-04):** (1) 순서는 (만든 시각, keyId)다. 만든 시각이 같으면 keyId 글자 순서로 정해, 같은 시각 둘이어도 직전이 정해진다. (2) 모두 버림(allDropped) 항목은 건너뛴다. 안건이 0개라 비교할 것이 없기 때문이다. (3) 지금 것과 묶음 해시(packHash)가 같은 항목은 건너뛴다. 모델·지시문 판만 다른 것이라 데이터는 그대로이고, '지난번 이후'가 데이터 변화처럼 읽히면 안 되기 때문이다. 지금 보이는 브리핑이 `latest` 대체(dataChanged)여도 같은 규칙이다. 캐시 보관(30일·200개·20MB)에서 지워진 항목은 없다. 샘플 모드는 캐시를 쓰지 않으므로 직전이 없다."
    violation: "서비스 시험: 항목 셋(t1<t2<t3)에서 t3을 보이면 직전 t2, 같은 시각 둘은 keyId 순서, allDropped 직전 건너뜀, 같은 packHash 건너뜀, `latest` 항목을 지운 뒤 diff가 새 latest를 따라감, 다른 언어·다른 범위 항목은 무시, 샘플 모드는 diff 없음"
    source: AC13.2.1, AC13.2.2

  - id: BR453.2
    statement: 두 안건은 근거 대상(ItemKey)이 하나라도 겹치면 같다.
    category: calculation
    applies_to: 새 순수 파일(차이 계산)
    trigger: 차이를 계산할 때
    logic: "안건마다 근거의 (source, label) 쌍 모음(ItemKey 모음)을 만든다. label은 그 브리핑 묶음의 가명표로 되돌린 글자이고, NFKC·앞뒤 공백 정리 뒤 비교한다. 값과 사실 id는 보지 않는다. **빼는 근거(검토 R-03):** 범위 자신의 합계 사실은 여러 안건이 함께 인용하므로 뺀다. 빼는 것은 label이 범위 이름과 같거나 '<범위 이름>:'으로 시작하는 근거다. 조직은 'organization'과 'organization:in-progress'·'organization:complete'·'organization:<상태>', 스페이스는 그 스페이스 이름과 '<이름>:<상태>', 인텐트는 그 인텐트 이름이다. **가명이 남은 근거(검토 R-05):** 되돌린 뒤에도 '사람 N'이 남은 label의 근거는 뺀다. 직전 묶음의 가명표가 없으면(앱을 다시 켬) 그렇게 된다. 이 근거로 짝을 지으면 같은 대상이 갈라지거나 다른 사람이 같은 '사람 N'으로 묶이기 때문이다. **빈 모음:** 빼고 나서 모음이 비는 안건은 글자로 비교한다. NFKC·공백·문장부호를 뺀 글자가 같으면 같은 안건이다."
    violation: "순수 시험: 겹침 하나 → 같음, 값만 다름 → 같음, 겹침 없음 → 다름, 사실 id만 같음 → 다름, 가명 되돌림 뒤 같음, 범위 합계만 겹침 → 다름, 가명이 남은 근거만 겹침 → 다름, 빈 모음 + 같은 글자 → 같음, 빈 모음 + 다른 글자 → 다름, '#k' 라벨이 바뀐 스페이스 → 다름(알려 둔 한계)"
    source: AC13.2.1, Q3 A

  - id: BR453.3
    statement: 새 안건은 짝이 없는 지금 안건, 사라진 안건은 짝이 없는 직전 안건이다.
    category: calculation
    applies_to: 차이 계산
    trigger: 직전 브리핑이 있고 지금 브리핑이 모두 버림이 아님
    logic: "비교 대상은 안건(items)뿐이다. 요약·특이점·다음 결정은 비교하지 않는다. 버린 문장은 이미 없으므로 남은 안건끼리 비교한다. **두 방향(검토 R-03):** 새 안건은 직전 안건 어느 것과도 같지 않은 지금 안건이다. 사라진 안건은 지금 안건 어느 것과도 같지 않은 직전 안건이다. 짝을 하나씩 맞추지는 않는다. 그래서 지금 안건 하나가 직전 둘과 같으면 셋 모두 새·사라짐이 아니다. 결과는 C50 `BriefingView.diff?: { previousGeneratedAt, newItems, goneItems }`다. newItems는 지금 items의 자리 번호, goneItems는 직전 안건 문장(되돌린 글자와 근거)이다. 안건은 5개까지라(C56) 사라진 안건도 5개까지다. allDropped 직전은 BR453.1이 건너뛴다."
    violation: "순수 시험: 같음 둘·새 하나·사라짐 하나 표, 하나가 둘과 같음, 지금 0개, 사라짐 5개"
    source: AC13.2.1

  - id: BR453.4
    statement: 직전 브리핑이 없으면 비교 없이 보인다.
    category: policy
    applies_to: C50 응답, 브리핑 카드
    trigger: 직전 없음, 또는 지금이 모두 버림
    logic: "diff 필드를 싣지 않는다. 카드는 차이 줄을 그리지 않고 지금처럼 보인다."
    violation: "서비스 시험: 항목 하나 → diff 없음. 화면 시험: diff 없음 → 차이 줄 0"
    source: AC13.2.2

  - id: BR453.5
    statement: 카드는 안건 아래에 차이 줄과 사라진 안건 펼침을 보인다.
    category: policy
    applies_to: BriefingCard(DoneBody)
    trigger: diff가 있음
    logic: "안건 목록의 새 안건 번호 옆에 엷은 '새로' 배지를 단다. 안건 목록 바로 아래에 한 줄 '지난번(<직전 만든 시각>) 이후: 새 안건 n · 사라진 안건 m'이 있다. 둘 다 0이면 '지난번(<시각>) 이후 새 안건·사라진 안건이 없습니다'다. m > 0이면 그 아래 '사라진 안건 m' 펼침(Cloudscape ExpandableSection, 처음 접힘)에 직전 안건 글자를 React 글자 자식으로 보이고, 근거는 지금 카드의 근거 펼침과 같은 모양이다. 사라진 안건 글자에 '사람 N'이 남아 있으면(직전 가명표 없음) 펼침 안 맨 위에 지금 `pseudonymsKept` 안내와 같은 한 줄을 보인다(검토 R-05). 스페이스·인텐트·조직 카드가 모두 같다."
    violation: "화면 시험: 배지 자리, 줄 글자 두 갈래, 펼침 접힘·열림, 글자에 태그를 넣어도 글자 그대로"
    source: AC13.2.1, FR6.7

  - id: BR453.6
    statement: 차이는 서버가 응답 때 계산한다.
    category: constraint
    applies_to: briefing/service.ts(state·generate 응답)
    trigger: done 응답
    logic: "직전 항목과 두 가명표가 서버에 있으므로 서버가 계산한다. 웹은 받은 diff를 그리기만 한다. 직전 브리핑 전체를 웹으로 보내지 않고 사라진 안건만 보낸다. 같은 응답 안에서 계산은 한 번이다."
    violation: "서비스 시험: done 응답에 diff, 직전 브리핑의 요약·특이점은 응답에 없음"
    source: AC13.2.1

  # BR454 — 경계와 계약
  - id: BR454.1
    statement: 보고 화면과 브리핑은 자리와 등록으로만 이어진다.
    category: constraint
    applies_to: web-u8, u11, app-shell 자리 목록
    trigger: 늘
    logic: "새 자리 `reports.org-briefing`을 SLOT_OWNERS에 더한다(C59 확장). **자료 경로(검토 R-02):** 등록 항목을 새로 만들지 않는다. 자리 문맥에 콜백 하나를 싣는다. 문맥은 `{ onSection(section: ReportExportSection | null): void }`다. web-u8 `SummaryTab`이 이 콜백을 자리에 넘기고, 받은 값을 자기 상태(ref)에 둔다. u11 자리는 조회 상태가 바뀔 때마다 이스케이프하지 않은 구조를 콜백으로 올린다. 구조는 `{ title, lines: { label, text, evidenceIds }[], evidenceWord }`이고 형은 `src/shared/contracts/reports.ts`에 둔다. 방향은 자리 → web-u8 하나다. Markdown 내보내기는 그 상태값을 `summaryMarkdown`에 넘긴다. 동기이고 서버를 부르지 않는다. web-u8은 u11을 가져오지 않는다(ESLint 경계 그대로). 버린 대안은 둘이다. (a) app-shell 등록에 '보고 내보내기 절' 항목 신설: 등록 함수가 자리 컴포넌트의 상태에 닿을 길이 없고, 훅으로 두면 보고 화면 밖에서도 돈다. (b) 내보낼 때 u11 함수가 따로 조회: BR63.2가 깨지고 Markdown 갈래가 비동기가 된다. 변경(2026-11-20, U45 NFR 설계 ADR-U45-1): 콜백은 문맥 안이 아니라 `SlotProps`의 선택 필드 `onSection`이다. 문맥(`context`)은 글자 값만 받는 형이고 자리 부품 21개 파일이 글자로 읽기 때문이다. 문맥에는 글자 값 `timeZone`(보고 기간의 시간대)만 싣는다."
    violation: "린트 녹색, 경계 시험(web-u8 → u11 가져오기 0건), 화면 시험(콜백으로 올린 구조가 Markdown에 들어감, 구조 없음 → web-u8 문구)"
    source: AC13.1.1, ADR-007

  - id: BR454.2
    statement: 계약은 더하기만 한다.
    category: constraint
    applies_to: src/shared/contracts/briefings.ts, C50, C59
    trigger: 늘
    logic: "BriefingView에 선택 필드 diff를 더한다. 필수 필드 목록은 그대로다. 캐시 항목 형식은 바뀌지 않는다(차이는 저장하지 않고 응답 때 계산). 자리 하나(문맥에 콜백)와 공유 형 `ReportExportSection` 하나가 는다. 등록 항목은 늘지 않는다(BR454.1)."
    violation: "계약 불변 시험, 캐시 형식 시험 그대로"
    source: FR13.2, C50
```

## 요약 표

| ID | 규칙 | 근거 |
|---|---|---|
| BR451.1~451.5 | 보고 영역 맨 아래 '조직 브리핑' 절(근거 id 글자, 단추 없음), 열 때 한 번 조회, Markdown 절 이스케이프, CSV 그대로, 기준 시각 따로 | AC13.1.1·13.1.3, Q1 A |
| BR452.1 | 없을 때 이유 한 줄(상태 일곱) | AC13.1.2, Q2 A |
| BR453.1~453.6 | 직전 = 같은 범위·언어의 더 이른 최근 캐시 항목, 같음 = 근거 대상 겹침, 새·사라짐, 없으면 비교 없음, 카드 줄·배지·펼침, 서버 계산 | AC13.2.1·13.2.2, Q3 A |
| BR454.1·454.2 | 자리 문맥의 콜백으로만 잇기(이스케이프는 web-u8), 계약 더하기만 | ADR-007, C50·C59 |

검토(NOT-READY, Major 3·Minor 5, 2026-11-19)를 모두 반영했다. R-01·R-02는 BR451.3·BR454.1(구조만 넘기고 web-u8이 이스케이프, 자리 문맥 콜백), R-03은 BR453.2·453.3(범위 합계 근거 빼기, 두 방향), R-04는 BR453.1(동률·allDropped·같은 packHash), R-05는 BR453.2·453.5(가명이 남은 근거 빼기, 안내 줄)에 반영했다. R-06은 BR452.1과 functional-spec 4.3절 표, R-07은 functional-spec 7절(청크 배치·진입 항목), R-08은 functional-spec 7절·9-1절에 반영했다.
