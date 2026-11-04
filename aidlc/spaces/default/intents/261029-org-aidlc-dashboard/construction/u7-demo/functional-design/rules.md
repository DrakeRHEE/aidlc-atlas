# 업무 규칙 — U7 시연

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C8, C9, C13), `inception/requirements-analysis/requirements.md`(FR11, FR12, FR15, NFR4, NFR7), `inception/user-stories/stories.md`(US1.4, US5.1, US5.4), `inception/refined-mockups/mockups.md`(시연 가이드 패널, 상단 막대, 역할 선택), U1~U6 `rules.md`(BR1~BR53, 그대로 유효), 이 단계의 `functional-design-questions.md`(Q1 B, Q2 A, Q3 A + '샘플' 표기). 아래 YAML이 기준이다. U7 규칙은 BR54~BR60을 쓴다.

```yaml
rules:
  # BR54 — 샘플 데이터 완성 (DemoDataset, FR11.1, US1.4, Q1 B)
  - id: BR54.1
    statement: 샘플 워크스페이스 billing(Kiro 하니스)을 더해 시연 규모를 채운다
    category: policy
    applies_to: SampleWorkspace
    trigger: 저장소의 샘플 데이터
    logic: "demo/workspaces/billing을 더한다: atlas-workspace.json remote = https://github.com/demo-platform/billing(조직 demo-platform), 하니스 폴더 .kiro(tools/data/aidlc-stamp.json: frameworkVersion 2.10.4, distribution kiro, harnessDir .kiro), 스페이스 default에 인텐트 둘(하나 완료, 하나 진행 중), 감사 기록은 생성기 DEMO_INTENTS에 더해 시드 고정으로 만든다(costs false — Kiro는 비용 기록이 없음). 지어낸 사람은 U3 샘플 매핑표에 둘 중 하나만 연결해 '미확인' 참여자가 생기게 한다. 기존 insights·orders·sandbox와 그 감사 기록은 바꾸지 않는다"
    violation: 해당 없음
    source: FR11.1, AC1.4.1, Q1 B
  - id: BR54.2
    statement: 샘플 모드의 시연 규모는 이 저장소 자신의 기록을 다섯 번째 프로젝트로 센다
    category: policy
    applies_to: SampleWorkspace
    trigger: 샘플 모드에서 출처를 모을 때
    logic: "샘플 모드 출처 = 샘플 워크스페이스 넷 + 이 앱 저장소 자신(U1의 '이 저장소도 데모 출처', 설정 ATLAS_DEMO_SELF가 off가 아닐 때, 기본 켜짐). 그러면 조직 3개(demo-data, demo-platform, 이 저장소 원격의 조직) + 미분류 1(sandbox), 프로젝트 5개, 하니스 2종(Claude Code, Kiro), 미확인 참여자 1명 이상, 변경 요청·리뷰 지적 처리가 있는 인텐트(orders checkout-redesign 등)가 보인다. 세 번째 조직은 이 저장소의 Git origin(`.git/config`)에서 나온다. 두 경우 AC1.4.1을 채우지 않는다: (a) origin이 없음(zip으로 받음 등) — 프로젝트 5, 조직 2, 미분류 2(이 저장소가 미분류), (b) ATLAS_DEMO_SELF=off — 프로젝트 4, 조직 2, 미분류 1. 그래서 (a) 시험은 서버 시험이 임시 앱 루트(가짜 origin `https://github.com/demo-self/atlas-app`, `.claude` 하니스 폴더, 최소 인텐트 하나)를 `listDemoSources(appRoot, { includeSelf: true })`에 넘겨 조직 3·프로젝트 5·하니스 2종·미확인 참여자·변경 요청과 지적 처리 인텐트를 확인한다(화면·끝-끝 시험은 지금처럼 ATLAS_DEMO_SELF=off). (b) README의 '시연 전 점검'에 '이 저장소의 원격(origin)이 있고 ATLAS_DEMO_SELF가 off가 아니어야 조직 3개·프로젝트 5개가 보인다'를 적는다. 대안(저장소 루트에 고정 atlas-workspace.json 표지)은 포크·다른 원격에서도 같은 조직 이름을 보여 사실과 달라지므로 쓰지 않는다"
    violation: 해당 없음
    source: AC1.4.1, Q1 B, U1 데모 출처 규칙
  - id: BR54.3
    statement: 저장소의 샘플 파일에는 실제 사내 이름·이메일·저장소 주소가 없다
    category: constraint
    applies_to: SampleWorkspace
    trigger: 저장소 검사
    logic: "demo/** 의 모든 파일: 이메일은 example.com, URL은 https://github.com/demo-* 또는 docs.example.com 계열만, 사람 이름은 지어낸 이름. U1 demo-data 시험과 U6 demo-values 시험이 billing과 demo-guide.json까지 덮는다. 이 저장소 자신의 기록은 샘플 파일이 아니다(저장소의 진짜 작업 기록이며 사내 데이터가 아님)"
    violation: "시험 실패(병합 막음)"
    source: AC1.4.3, NFR4, project.md 금지 규칙
  - id: BR54.4
    statement: 샘플 데이터 폴더를 실제 출처로 등록해도 샘플 모드와 같은 화면이 나온다
    category: policy
    applies_to: SampleWorkspace
    trigger: 설정에서 demo/workspaces/<이름>을 로컬 출처로 등록
    logic: "샘플 파일은 실제 기록과 같은 형식이고 같은 수집 기능(U2)으로 읽힌다. 실제 모드에서 같은 워크스페이스를 등록하면 프로젝트·인텐트·의사결정·비용·플러그인 숫자가 샘플 모드와 같다(사람 연결은 실제 모드 매핑표를 따르므로 이름은 다를 수 있음 — '미확인'으로 보일 수 있다)"
    violation: 해당 없음
    source: AC1.4.2, FR11.3

  # BR55 — 대표 대상 (C8 /demo/featured, Q2 A)
  - id: BR55.1
    statement: 샘플 모드의 대표 대상은 demo-guide.json에 적힌 값이다
    category: calculation
    applies_to: FeaturedTargets
    trigger: GET /demo/featured, 스냅샷 dataMode = demo
    logic: "demo/demo-guide.json의 featuredProjectKey(orders 프로젝트)·featuredIntentKey(orders/default/261015-checkout-redesign). 지금 스냅샷에 그 key가 없으면 그 값만 null(basis config). 파일이 없거나 깨졌으면 BR55.2로 자동 고른다"
    violation: "깨진 파일은 ReadIssue 하나(U2 방식)로 세고 자동 고르기"
    source: Q2 A
  - id: BR55.2
    statement: 실제 모드의 대표 대상은 자동으로 고른다
    category: calculation
    applies_to: FeaturedTargets
    trigger: GET /demo/featured, dataMode = real (또는 샘플 설정이 없음)
    logic: "인텐트마다 점수 = 사람 의사결정 수(U4 `src/server/u4-decisions-time/index.ts`의 집계 `humanDecisions`, U4 입구로 받음) + (U5 `intentCosts(keys)`에서 status가 has-cost면 5). 마지막 활동 시각 = 스냅샷 인텐트의 감사 기록 중 가장 늦은 Timestamp. 점수 큰 순 → 마지막 활동 시각이 늦은 순 → intentKey 순으로 첫 인텐트가 featuredIntentKey, 그 프로젝트가 featuredProjectKey(basis auto). 인텐트가 없으면 둘 다 null(basis none)"
    violation: 해당 없음
    source: Q2 A, FR12.2

  # BR56 — 시연 가이드 (DemoGuide, FR12, US5.1)
  - id: BR56.1
    statement: 시연은 고정된 8장면을 차례로 보인다
    category: policy
    applies_to: Scene
    trigger: [▶ 시연 시작], [다음], [이전]
    logic: "장면(mockups 장면 표): 1 추적 대시보드(/) 요약 카드, 2 추적 프로젝트 상세(대표 프로젝트) 팀 목록, 3 추적 인텐트 상세(대표 인텐트) 의사결정 그래프의 첫 승인 점, 4 성과 인텐트 상세 단계 타임라인, 5 성과 비용 화면(/cost) 모델별 비중, 6 성과 인텐트 상세 산출물 영역, 7 거버넌스 플러그인 적용 현황(/plugins?tab=status) 표 전체, 8 거버넌스 사내 문서(/documents) 문서 목록. [시연 시작]은 장면 1을 연다. [다음]은 다음 장면(8에서는 [끝내기]), [이전]은 앞 장면(1에서는 비활성). 장면마다 그 화면으로 이동하고(대상 key는 `encodeURIComponent`로 인코딩해 경로를 만든다 — intentKey에 '/'가 있음), 강조하고, 막 이름·'1막 추적 · 3/3' 같은 위치·제목·발표 메모를 보인다. 패널은 앱 틀의 오른쪽 분할 패널(BR59.1)이고, 열릴 때 포커스는 패널 제목으로 간다. 좁은 화면(Cloudscape 모바일 폭)에서는 패널이 화면 아래쪽 덮개로 열린다(Cloudscape 기본)"
    violation: 해당 없음
    source: FR12.1, AC5.1.1, mockups 시연 가이드 패널
  - id: BR56.2
    statement: 강조는 이미 있는 요소에 테두리와 낭독 알림으로 한다
    category: policy
    applies_to: Scene
    trigger: 장면을 보일 때
    logic: "이동한 화면이 그려진 뒤(최대 3초 기다림) 장면의 highlight 선택자(이미 있는 data-testid와 data-* 속성만으로 만든 CSS 선택자, functional-spec 5절 표)에 맞는 첫 요소에 주황 테두리(outline, 레이아웃을 바꾸지 않음)를 두르고 화면 안으로 스크롤한다. 화면 낭독기에 '강조됨: <이름>'을 알림 영역(aria-live polite)으로 알린다. 요소를 찾지 못하면 강조 없이 '이 화면에서 강조할 곳을 찾지 못했습니다' 한 줄. 다른 장면으로 가거나 패널을 닫으면 테두리를 없앤다. 강조를 위해 다른 단위 화면 파일을 고치지 않는다(이미 있는 data-testid·data-* 속성만 씀). 같은 문구를 다시 알릴 때는 알림 영역을 비웠다가 다시 채워 낭독기가 다시 읽게 한다"
    violation: 해당 없음
    source: FR12.1, NFR7, mockups
  - id: BR56.3
    statement: 데이터 모드를 바꿔도 지금 장면에 머물고 데이터만 다시 읽는다
    category: policy
    applies_to: GuideState
    trigger: 시연 중 데이터 모드 전환
    logic: "sceneIndex를 그대로 두고, 앱 틀의 상태(`statusMeta.dataMode`가 바뀌고 모드 전환 중 표시가 끝남)를 보고 전환이 끝났을 때 한 번만 /demo/featured를 다시 받아 지금 장면의 화면으로 다시 이동한다. 장면이 대상(프로젝트·인텐트)을 요구하는데 그 값이 null이면 이동하지 않고 '이 모드에는 보여줄 데이터가 없습니다'를 패널에 보인다. 대상이 필요 없는 장면(1, 5, 7, 8)은 그 화면을 그대로 보이되, 그 화면이 비어 있으면 같은 문구를 덧붙인다"
    violation: 해당 없음
    source: FR12.2, AC5.1.2
  - id: BR56.4
    statement: 패널은 Esc·[닫기]로 닫히고 포커스가 [시연 시작]으로 돌아온다
    category: policy
    applies_to: GuideState
    trigger: Esc 또는 [닫기]·[끝내기]
    logic: "Esc는 문서에서 받되 이미 처리된 이벤트(`defaultPrevented`)이거나 열린 모달·드롭다운·U4 산출물 패널이 있으면 무시하고, 그 밖에는 패널을 닫는다. 패널을 닫으면 강조를 없애고 포커스를 상단 막대의 [▶ 시연 시작] 버튼으로 옮긴다. 패널이 열려 있는 동안 패널 안 버튼은 Tab으로 오가고, 이동한 화면도 그대로 조작할 수 있다(패널이 포커스를 가두지 않음). 다시 [시연 시작]을 누르면 장면 1부터"
    violation: 해당 없음
    source: FR12.3, AC5.1.3, NFR7

  # BR57 — 역할별 첫 화면 (FR15.1, US5.4, Q3 A)
  - id: BR57.1
    statement: 역할을 고르면 그 역할의 첫 화면으로 이동한다
    category: policy
    applies_to: Role
    trigger: 상단 막대 [역할 ▾]에서 고르기
    logic: "첫 화면: 경영진 → / (대시보드), 팀 리더 → /intents?status=in-flight, 확산 담당 → /plugins?tab=status, 감사 → /decisions, 개발자 → /intents, 역할 없음 → 이동하지 않음. 고른 값은 이 브라우저 localStorage('atlas.role')에 둔다. 앱을 / 로 열 때 저장된 역할이 있고 그 첫 화면이 / 가 아니면 페이지 로드마다 한 번, history `replace`로 그 화면으로 이동한다(뒤로 가기가 / 로 돌아오지 않음, 다른 주소로 열면 이동하지 않음). 저장된 값이 모르는 값이면 역할 없음. localStorage를 쓸 수 없으면 이번 탭 메모리에만 둔다"
    violation: 해당 없음
    source: FR15.1, AC5.4.1, Q3 A
  - id: BR57.2
    statement: 역할은 메뉴와 데이터 접근을 바꾸지 않는다
    category: constraint
    applies_to: Role
    trigger: 늘
    logic: "모든 메뉴 항목과 API는 역할과 상관없이 그대로다. 역할은 서버로 보내지 않는다"
    violation: 해당 없음
    source: FR15.1, AC5.4.2

  # BR58 — '샘플' 표기 (요청자 요청, Q3 덧붙임)
  - id: BR58.1
    statement: 실제 데이터가 아닌 것은 화면에서 '샘플'이라고 부른다
    category: policy
    applies_to: SampleWorkspace
    trigger: 화면 문구
    logic: "사람이 읽는 화면 문구에서 '데모'를 '샘플'로 바꾼다(en: 'Demo' → 'Sample'): 상단 '데이터: 샘플 / 실제', [샘플 켜기], '샘플 매핑표', '샘플 카탈로그 기본값', [샘플 기본값으로 되돌리기], 빈 상태·안내 문구, README의 사용 설명. 코드 식별자·API 값(dataMode = demo, 구역 이름 *-demo, demo/ 폴더, ATLAS_DEMO_SELF)은 바꾸지 않는다(계약·기록 호환). 이 단계는 U1~U6의 messages.ts 문구 값만 고치고 키는 그대로 둔다"
    violation: 해당 없음
    source: 요청자(이 단계 Q3 답), FR11.2
  - id: BR58.2
    statement: 샘플 모드에서 이 저장소 자신의 기록은 실제 기록임을 따로 보인다
    category: policy
    applies_to: SampleWorkspace
    trigger: 샘플 모드에서 그 프로젝트를 보일 때
    logic: "샘플 모드에 섞이는 이 앱 저장소 자신의 프로젝트(프로젝트 DTO `sources`에 출처 id `demo:self`가 있음)는 프로젝트 이름이 보이는 곳 중 프로젝트 상세 머리에 '이 앱의 실제 작업 기록' 글자 배지를 붙인다 — U3 프로젝트 상세 머리에 C13 자리 `project.header.badges`를 더한다(U3 `slots.tsx`의 SLOT_OWNERS와 ProjectDetailPage 머리, 더하기만, 소유 u7-demo). 대시보드 조직 표에는 붙이지 않는다(조직 행에 다른 샘플 프로젝트가 섞임). 또 샘플 모드일 때 상단 막대 아래 한 줄 '샘플 모드에는 이 앱 저장소의 실제 작업 기록(사람 이름 포함)도 함께 보입니다'를 보인다(인물·의사결정·비용·인텐트 목록에도 섞이므로). 이 저장소 기록의 사람 이름은 실제 작성자다"
    violation: 해당 없음
    source: 요청자 '샘플' 표기 요청, BR54.2

  # BR59 — 시연 시작 버튼과 패널 위치
  - id: BR59.1
    statement: 시연 시작과 역할 고르기는 상단 막대에 둔다
    category: policy
    applies_to: GuideState
    trigger: 늘
    logic: "U1 앱 틀의 상단 막대 자리(topBar 등록)에 [▶ 시연 시작] 버튼과 [역할 ▾] 선택을 둔다. 시연 패널은 U1 앱 틀에 더하는 분할 패널 등록 자리(`UnitRegistration.splitPanel` + `ShellLayout`의 Cloudscape `AppLayout` `splitPanel`, 더하기만 — 등록한 단위가 하나면 그것을 그린다)로 그린다. 두 모드 모두에서 보인다. 패널이 열린 동안 [시연 시작]은 '시연 중' 글자로 바뀌고 누르면 패널로 포커스를 옮긴다"
    violation: 해당 없음
    source: mockups 상단 막대, FR12.1

  # BR60 — 소유
  - id: BR60.1
    statement: 시연 장면·대표 대상은 U7 폴더에만 둔다
    category: policy
    applies_to: Scene
    trigger: 늘
    logic: "장면 목록과 강조 대상은 src/web/u7-demo/의 고정 데이터, 대표 대상 계산은 src/server/u7-demo/. U4 집계는 U4 입구(index.ts)로, 비용 유무는 U5 입구(intentCosts)로만 묻는다. U7이 고치는 다른 단위 파일(더하기만): U1 앱 틀 `registry.ts`·`ShellLayout.tsx`(분할 패널 자리), U3 `slots.tsx`·`ProjectDetailPage.tsx`(project.header.badges 자리), U1~U6 `messages.ts`의 문구 값(BR58.1), U2 감사 기록 생성기 `scripts/make-demo-audit.mjs`(billing 인텐트), U3 `demo/people-mapping.json`(billing 클론 하나)"
    violation: 해당 없음
    source: C8, C13
```

## 규칙 요약

| 묶음 | ID | 무엇 | 출처 |
|---|---|---|---|
| 샘플 데이터 | BR54.1~BR54.4 | billing(Kiro) 더함, 이 저장소를 다섯 번째로, 실제 정보 없음, 실제로 등록해도 같은 화면 | FR11, US1.4, Q1 |
| 대표 대상 | BR55.1~BR55.2 | 샘플은 demo-guide.json, 실제는 자동 | C8, Q2 |
| 시연 가이드 | BR56.1~BR56.4 | 8장면, 강조, 모드 전환에 머묾, Esc·포커스 | FR12, US5.1 |
| 역할 | BR57.1~BR57.2 | 첫 화면, 권한 그대로 | FR15, US5.4, Q3 |
| 샘플 표기 | BR58.1~BR58.2 | '데모' → '샘플', 이 저장소 기록 배지 | 요청자 요청 |
| 자리 | BR59.1 | 상단 막대 | mockups |
| 소유 | BR60.1 | U7 폴더 | C8 |

U1~U6의 규칙(BR1~BR53)은 그대로 유효하다. 다만 BR58.1에 따라 화면 문구의 '데모'는 '샘플'로 읽는다.

## Assumptions & Open Questions

None.
