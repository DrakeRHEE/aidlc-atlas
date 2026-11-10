# 비즈니스 규칙 — u24-value-dashboard

> 입력: `functional-spec.md`(W1~W8 — 워크플로 원천), `inception/requirements-analysis/requirements.md`(FR1~4·7·10·12), `inception/contract-design/contract-summary.md`(C40~C43), `inception/refined-mockups/mockups.md` 0.4·1·2·5·11·12절, `src/shared/contracts/value-insights.ts`(U23 구현 모양). UI 단위라 규칙은 전부 화면 동작·표기 규칙이고, 계산은 전부 서버(U23) 값의 표시다.

```yaml
rules:
  # BR221 — 리드 문장 (US3)
  - id: BR221.1
    statement: >
      리드 문장은 LLM 없이 ko·en 템플릿 조합이다 — C40 lead.fragments의 available=true 조각만
      순서대로(기간 → 인원 → 완료 → 개입률 → 비용 → 결정·추적) 끼워 한 문장을 만들고, 핵심
      수치는 강조(<strong>)한다. 기간 표기는 "최근 8주" 고정(목업 Q4 A — 히어로와 동일 창).
    category: calculation
    applies_to: LeadSentence
    trigger: 대시보드 렌더링 때
    logic: IF fragment.available THEN 조각 포함 ELSE 생략
    violation: AC3.1.1~3.1.4·AC3.2.3 시험 실패
    source: FR3.1~3.2, 목업 1절
  - id: BR221.2
    statement: >
      과장 방지 분기 — decisions 조각의 note=full-trace면 "결정 N건 전부 추적 가능"(새 키
      u10.value.lead.fullTrace), note=partial-trace면 "결정 N건 · 추적률 p%" — **p의 원천은
      같은 응답 assurance.items의 decision-trace 항목 pct**(같은 최근 8주 창 —
      ASSURANCE_ORG_PERIODS, 반올림 정수 half-up — 보증 카드와 동일 표기; FD 검토 R-02로
      확정, 화면 계산 아님 — 같은 응답의 다른 필드 참조). 그 항목이 available=false면
      추적률 부분을 생략하고 "결정 N건"만. note=cost-caveat면 비용 조각에 "일부 인텐트
      비용 정보 없음" 단서(새 키 u10.value.lead.costCaveat — 기존 비용 단서와 같은 문구,
      키는 u10 소유)를 붙인다. 조각이 하나도 성립하지 않으면 리드 문장 블록 자체를 그리지
      않는다(생략 — questions 확정 3; 안내 문구 없음).
    category: policy
    applies_to: LeadSentence
    trigger: 조각 조립 때
    logic: IF 전 조각 unavailable THEN 블록 생략; IF note THEN 해당 완화 표기(p = decision-trace.pct)
    violation: AC3.2.1~3.2.5 시험 실패
    source: FR3.2a, 검토 R-3, FD 검토 R-02
  - id: BR221.3
    statement: >
      리드 문장의 금액은 센트 생략(moneyWhole — U22), 시간 조각은 일 병기(hoursWithDays —
      U22). 표시 형식은 화면의 이 두 형식 함수만 쓴다(서버는 raw만 — C40 검토 R-05).
      자릿수(FD 검토 R-08): 개입률 %는 소수 1자리 half-up(히어로 human-share와 같은 표기),
      시간은 h 소수 1자리, 지렛대 배수는 ×소수 1자리 half-up, 보증 pct는 정수 half-up.
    category: policy
    applies_to: LeadSentence·LeverageLine·보증 카드 공통 표기
    trigger: 조각 형식화 때
    logic: IF cents THEN moneyWhole; IF hours THEN hoursWithDays; 자릿수 고정
    violation: AC10.2.1·AC10.3.1 시험 실패
    source: FR10.2~10.3, C43, FD 검토 R-08

  # BR222 — 거버넌스 보증 카드 (US4)
  - id: BR222.1
    statement: >
      보증 카드는 긍정 주장 제목("감사 가능성") 아래 C40 assurance.items의 네 항목
      (decision-trace·named-approver·finding-disposition·chain-link)을 available=true일 때
      "라벨 p% [기간 표기]" 행으로 그린다. 항목별 기간 표기는 계약 상수
      ASSURANCE_ORG_PERIODS를 따른다(① 8주·②③④ 누적 — U23 확정).
    category: policy
    applies_to: GovernanceAssuranceCard
    trigger: 렌더링 때
    logic: IF item.available THEN 행 표시 (pct 반올림은 정수 half-up)
    violation: AC4.1.1~4.1.2 시험 실패
    source: FR4.1·4.3, C40
  - id: BR222.2
    statement: >
      분모가 빈 항목(available=false)은 그 행만 "집계 대상 없음" 보조 글자로 떨어지고
      카드·나머지 항목은 그대로다.
    category: policy
    applies_to: GovernanceAssuranceCard
    trigger: 렌더링 때
    logic: IF !available THEN 보조 글자 행
    violation: AC4.1.3 시험 실패
    source: FR4.1, NFR6
  - id: BR222.3
    statement: >
      항목마다 근거 화면 링크 — decision-trace·named-approver·finding-disposition은
      의사결정 찾기(기존 /decisions 경로), chain-link는 추적 목록(기존 /trace 경로)으로
      간다(목업 1절 "찾기 ×3 · 추적 ×1").
    category: policy
    applies_to: GovernanceAssuranceCard
    trigger: 링크 클릭 때
    logic: IF 항목 링크 THEN 해당 기존 경로로 이동
    violation: AC4.2.1 시험 실패
    source: FR4.2

  # BR223 — 절감 추정 카드 (US2.2)
  - id: BR223.1
    statement: >
      절감 카드는 C40 savings.state 4값으로 분기한다 — unset: "기준선을 설정하면 절감
      추정이 보입니다" 안내 + [설정으로 가기] 버튼; estimated: moneyWhole(amountCents) +
      상시 [추정] 배지 + "계산 근거 보기" 펼침(basis 항목 — 기존 비용 카드 패턴);
      currency-mismatch: 환산 없이 통화 불일치 안내; non-positive: 금액 대신 안내
      ("아직 절감으로 잡히지 않습니다" 류) + [추정] 배지 + 근거 펼침 유지(questions 확정 4
      — 음수를 긍정으로 꾸미지 않고 숨기지도 않음).
    category: policy
    applies_to: SavingsCard
    trigger: 렌더링 때
    logic: SWITCH state → unset|estimated|currency-mismatch|non-positive 표기
    violation: AC2.2.1~2.2.4·AC2.1.4 시험 실패
    source: FR2.2~2.3·2.5, C40
  - id: BR223.2
    statement: >
      근거 펼침의 basis 항목은 labelKey를 ko·en 문구로 풀고 raw를 unit별 형식(hours →
      hoursWithDays, cents → moneyWhole, count·multiplier → 그대로)으로 그린다. 마지막
      범위 항목(savings.scope.*)은 이름만 그리고 raw(항상 0)는 그리지 않는다(C40 검토
      R-07). labelKey → 메시지 키 대응은 `u10.value.basis.<labelKey>`(FD 검토 R-09),
      모르는 labelKey의 항목은 조용히 생략한다(NFR6 — 던지지 않음).
    category: policy
    applies_to: SavingsCard 근거 펼침
    trigger: 펼침 때
    logic: IF scope 항목 THEN 이름만; IF 모르는 labelKey THEN 항목 생략; ELSE unit별 형식
    violation: AC2.2.1 시험 실패
    source: C40, C43, FD 검토 R-09

  # BR224 — 기준선 설정 폼 (US2.1)
  - id: BR224.1
    statement: >
      설정 화면 "조직 기준선" 섹션 — 입력 ① 시간당 환산 단가(숫자) + 통화 셀렉트(USD·KRW
      목록 — 자유 입력 아님), ② 상위 FR당 전통 개발 소요 시간(시간). blur 시 0·음수·숫자
      아님은 인라인 오류("양수 숫자를 입력하세요")로 거절하고 저장 버튼 비활성(화면 검증은
      UX일 뿐 — 경계는 서버 C41 400).
    category: validation
    applies_to: BaselineSettingsSection
    trigger: 입력·blur·저장 때
    logic: IF 값 invalid THEN 인라인 오류 + 저장 비활성
    violation: AC2.1.1~2.1.3 시험 실패
    source: FR2.1, C41, 목업 2절
  - id: BR224.2
    statement: >
      저장은 PUT /value/baseline 한 번 — 저장 중 버튼 비활성(중복 클릭 방지), 실패 시
      인라인 오류 ko·en + 입력값 보존 + 버튼 재활성(목업 12절 검토 R-07). 저장 성공 후
      현재 값 다시 표시. 섹션 안에 [절감 추정 카드 보기 →] 링크 — 대시보드로 이동
      (AC2.2.3).
    category: policy
    applies_to: BaselineSettingsSection
    trigger: 저장·실패 때
    logic: IF 저장 중 THEN 비활성; IF 실패 THEN 오류+보존+재활성
    violation: AC2.2.3 시험 실패
    source: FR2.1, 목업 2·12절

  # BR225 — 대시보드 배치·자리 (US7)
  - id: BR225.1
    statement: >
      대시보드는 위에서부터 리드 문장(dashboard.lead) → 온보딩(기존 조건 그대로) → 히어로
      4카드(기존 dashboard.hero) → 한 줄 요약(기존) → 2열 그리드(왼쪽 최근 의사결정 |
      오른쪽 dashboard.right-column 카드 목록 + 컴팩트 조직 목록) → 접힌 "자세한 숫자"
      순이다. U18 카드 규격·접힘·온보딩 조건은 재구성 없이 재배치만(FR7.4).
    category: policy
    applies_to: web-u3 Dashboard
    trigger: 렌더링 때
    logic: 고정 순서 배치
    violation: AC7.1.1~7.1.2 시험 실패
    source: FR7.1·7.4, 목업 1절
  - id: BR225.2
    statement: >
      본문 최대 폭 1440px — **ShellLayout에 선택 속성(최대 폭)을 더해 대시보드만 넘긴다**
      (FD 검토 R-06; 다른 화면은 속성 없음 = 기존 그대로, ShellLayout.tsx가 변경 반경에
      들어간다). 초과 폭은 가운데 정렬 여백. 2열 그리드는 900px 이상 유지·900px 미만 1열
      (왼쪽 열 먼저) — 새 반응형 경계 없음(1440은 최대 폭 값일 뿐). 1600×1000 실제 모드
      (조직 2·프로젝트 2)에서 첫 화면에 세로 연속 200px 빈 띠가 없다. 컴팩트 조직 목록은
      **기존 OrgTable을 그대로 오른쪽 열로 이동**(열·모양·행 변경 없음 — FR7.4 우선;
      "컴팩트"는 열 폭에 맞아 보이는 배치를, "2행"은 실제 모드 데이터가 조직 2개라는
      뜻이다 — FD 검토 R-07).
    category: policy
    applies_to: web-u3 Dashboard·app-shell ShellLayout
    trigger: 렌더링·창 크기 때
    logic: IF ≥900px THEN 2열 ELSE 1열; 대시보드만 최대 폭 1440; OrgTable 이동만
    violation: AC7.2.1~7.2.2 시험 실패
    source: FR7.2~7.4, 목업 0.4·11절, FD 검토 R-06·R-07
  - id: BR225.3
    statement: >
      자리 계약 C42의 자리 3개 + 규모 행 자리 1개(FD 검토 R-01) — dashboard.lead(block,
      하나만: 둘 이상 등록은 수집 때 오류), dashboard.right-column(card-list, order
      오름차순·동률은 등록 수집 순서: 보증 10·절감 20, 조직 목록은 대시보드 자신이
      마지막에), intent-summary.extra-line(line, context.intentKey 전달),
      **dashboard.detailed.scale-row(line — "자세한 숫자" 표의 규모 행 자리, u10이 채움;
      C42에 없던 자리라 contract-summary의 C42 자리 목록에 같은 규칙으로 추가 기록)**.
      C42의 registration-item(render(ctx))은 기존 SlotComponent(SlotProps.context)에
      대응시킨다 — line·block은 기존 slots 맵 그대로, card-list만 {order, component}
      목록 등록을 registry에 최소 추가. 스키마 소유 registry.ts·확장은 U24 수행. 자리
      주인은 등록자를 가져오지 않고(ADR-002), 채우지 않은 자리는 그리지 않는다.
    category: constraint
    applies_to: app-shell registry·web-u3·web-u4
    trigger: 등록·렌더링 때
    logic: C42 규칙 + scale-row 자리 추가; block 중복 등록은 오류; order 동률은 수집 순서
    violation: ESLint 경계·AC7.1.1 시험 실패
    source: C42, ADR-002, FD 검토 R-01·R-03

  # BR226 — 요약 탭 지렛대 줄·규모 행 (US1.2~1.3)
  - id: BR226.1
    statement: >
      인텐트 상세 요약 탭의 기존 경과 줄 아래 한 줄 — "사람 1.4h → 5.7h (0.2일) 분량 ·
      ×4.1   완료 단위 7 · 상위 FR 15/16 · NFR Met 272"(목업 5절). 값은 그 인텐트 자신의
      C40(intentKey) 응답: leverage.available=false면 지렛대 조각 생략(AC1.1.2), 추적
      없는 인텐트는 규모 조각만 생략(AC1.2.3). 시간은 hoursWithDays 병기(AC10.3.1).
      기존 경과 줄은 불변.
    category: policy
    applies_to: LeverageLine (intent-summary.extra-line)
    trigger: 요약 탭 렌더링 때
    logic: IF available THEN 조각 표시 ELSE 조각 생략 (줄 전체가 비면 줄 생략)
    violation: AC1.3.2·AC1.1.2류 시험 실패
    source: FR1.3, 목업 5절
  - id: BR226.2
    statement: >
      조직 규모(완료 인텐트·완료 단위·상위/하위 FR·NFR Met)는 U18의 접힌 "자세한 숫자"
      표에 행으로 추가한다 — **값은 dashboard.detailed.scale-row 자리를 u10이 채우는
      방식**(FD 검토 R-01 — web-u3는 u10을 가져오지 않고 insights를 직접 부르지도 않음),
      카드 재구성 없음, 전부 C40 scale 값. 규모 행은 "자세한 숫자" 머리글의 개수({count} —
      카드 수 의미)에 **넣지 않는다**(FD 검토 R-10). scale.testMetrics가 있으면(U29 채택
      시) 행 끝에 "시험 N · 커버리지 p%" 조각을 덧붙인다(자리 신설 없음). 규모 조각은
      **필드별 생략**(완료 단위만 있고 FR·NFR이 없으면 그 조각들만 생략 — FD 검토 R-08).
    category: policy
    applies_to: web-u3 DetailedNumbers + u10 scale-row 부품
    trigger: 펼침 때
    logic: 자리 채움; IF testMetrics THEN 조각 덧붙임; 필드별 생략; 머리글 count 불변
    violation: AC1.2.1·AC1.2.3 시험 실패
    source: FR1.2, 목업 1절 검토 R-02, FD 검토 R-01·R-08·R-10

  # BR227 — 데이터·모드
  - id: BR227.1
    statement: >
      값의 원천은 GET /value/insights(조직 범위: 대시보드, intentKey: 요약 탭)와
      GET/PUT /value/baseline뿐 — 화면은 계산하지 않고 서버 verdict·raw를 형식화만 한다.
      **u10 전용 요청 훅**(기존 useRequest를 그대로 쓰지 않음 — FD 검토 R-05): 같은 범위
      키의 중복 요청을 모듈 수준 캐시로 합쳐 **u10이 내는 조직 insights 요청은 화면당
      1회**(리드·보증·절감·규모 행 공유; U25 히어로의 요청은 U25 설계 몫 — 이 상한은 u10
      발행분에 한정). 오류 경로 표: 404(요약 탭 intentKey) → 줄 생략, 리드 문장 실패 →
      블록 생략, 그 밖의 부품(보증·절감·규모 행) 실패(409 포함) → **부품 안 오류 문구**
      (앱 틀 알림으로 올리지 않음), 기준선 저장 실패 → BR224.2. 화면은 깨지지 않는다.
    category: constraint
    applies_to: 요청 훅(use-value-insights)
    trigger: 요청·실패 때
    logic: 모듈 캐시 중복 억제(조직 1회); 404→생략, 리드 실패→블록 생략, 그 외→부품 안 문구
    violation: 시험 실패
    source: C40·C41, NFR6, FD 검토 R-01·R-05
  - id: BR227.2
    statement: >
      샘플 모드에서도 같은 화면 — 샘플 기준선(U23 기본값)·샘플 조각으로 같은 리드 문장·
      카드가 나온다(demo-guide 기존 패턴). 샘플 값은 전부 지어낸 값.
    category: constraint
    applies_to: 전 부품
    trigger: 샘플 모드 때
    logic: 모드 분기 없는 같은 렌더 경로
    violation: AC12.1.1~12.1.2·AC3.3.1 시험 실패
    source: FR12, C40

  # BR228 — 호환·경계
  - id: BR228.1
    statement: >
      기존 숫자·카드의 의미·계산·표기는 불변 — 히어로 카드(U25 몫)·기존 경과 줄·비용
      센트(AC10.2.2)·U18 접힘 조건을 바꾸지 않는다. 기존 시험이 확인하던 내용(대시보드
      배치·요약 줄·온보딩)은 새 배치의 시험으로 옮기고 단언 수를 줄이지 않는다.
    category: constraint
    applies_to: 기존 화면·시험
    trigger: 재배치 때
    logic: IF 기대값 변경 THEN 단언 수 유지 + 이유 기록
    violation: team.md 위반
    source: FR7.4·FR1.4, team.md
  - id: BR228.2
    statement: >
      새 화면 폴더는 src/web/u10-value-insights/ 하나 — web-u3·u4는 u10을 가져오지 않고
      (자리 등록 — ADR-002), web-u2만 직접 배치 방향(화면→화면 금지 규칙 없음)이다.
      새 색 참조는 --atlas-g-* 공용 변수만(U28 보호). 기록에서 온 글자는 React 글자
      자식으로만. 메시지 키는 `u10.value.` 하위 접두사만 쓰고 `u10.visual.`(앱 틀
      VisualKit 소유)은 쓰지 않는다(FD 검토 R-09).
    category: constraint
    applies_to: u24 변경 반경
    trigger: 구현 때
    logic: IF web-u3/u4 → u10 import THEN 경계 위반
    violation: ESLint 경계 시험 실패
    source: ADR-002, NFR11, 검토 R-03
```

## 규칙 요약

| 규칙 | 한 줄 | 출처 |
|---|---|---|
| BR221.1 | 리드 문장 = ko·en 템플릿 조합, "최근 8주" 고정, 수치 강조 | FR3.1 |
| BR221.2 | 과장 방지 분기, 전 조각 공백은 블록 생략 | FR3.2a |
| BR221.3 | 금액 센트 생략·시간 일 병기(U22 함수만) | FR10.2~3 |
| BR222.1 | 보증 4항목 + ASSURANCE_ORG_PERIODS 기간 표기 | FR4.1·4.3 |
| BR222.2 | 분모 빈 항목만 "집계 대상 없음" | AC4.1.3 |
| BR222.3 | 찾기 ×3 · 추적 ×1 링크 | FR4.2 |
| BR223.1 | 절감 4상태 분기(non-positive는 안내+배지+근거 유지) | FR2.2~2.5 |
| BR223.2 | basis 형식화, 범위 항목은 이름만 | C40 R-07 |
| BR224.1 | 기준선 폼 검증(인라인 오류·저장 비활성) | FR2.1 |
| BR224.2 | 저장 중 비활성·실패 보존·카드 링크 | 목업 12절 |
| BR225.1 | 대시보드 고정 순서(리드→히어로→2열), 재배치만 | FR7.1·7.4 |
| BR225.2 | 최대 폭 1440·900px 경계 유지·빈 띠 기준 | FR7.2~7.3 |
| BR225.3 | C42 자리 3개 그대로(스키마는 registry) | C42 |
| BR226.1 | 요약 탭 지렛대 줄(조각 생략 규칙) | FR1.3 |
| BR226.2 | "자세한 숫자" 규모 행(+testMetrics 조각) | FR1.2 |
| BR227.1 | 서버 verdict·raw의 형식화만, 실패는 부품 안 | NFR6 |
| BR227.2 | 샘플 모드 동등 | FR12 |
| BR228.1 | 기존 숫자·표기 불변, 단언 수 유지 | FR7.4 |
| BR228.2 | 반경·자리 등록·공용 색 변수 | ADR-002 |

## Assumptions & Open Questions

- 없음 (questions 파일의 가정 2건 참조 — card-list 최소 확장, testMetrics 분기 보류).
