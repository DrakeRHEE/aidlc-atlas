# 화면 규칙 — U42 u42-screens-lists-settings

> 입력:
> - `functional-design-questions.md`(Q1~Q4 모두 A)
> - `inception/user-stories/stories.md`: US9.9 AC9.9.1~9.9.4, US9.10 AC9.10.1~9.10.4, US9.11 AC9.11.1~9.11.3, US9.12 AC9.12.1~9.12.4, US9.13 AC9.13.1~9.13.4
> - `inception/requirements-analysis/requirements.md`: FR9.1, FR9.4, NFR3, NFR5
> - `inception/domain-design/components.md`: 부품 묶음 web-u6·web-u1·web-u2·web-u9·web-u3, `visual-kit`, `BriefingScreens`
> - `inception/refined-mockups/mockups.md` 6·11~14절
> - 스타일 가이드 4장 표, SG-1·10·13·22·26~28·37·39
> - 지금 코드(2026-11-18 조사, 근거 줄은 `functional-spec.md` 3절)
>
> UI 단위라 엔티티는 없다. 이 문서는 화면 규칙만 둔다. 숫자의 의미·계산·API 응답은 바꾸지 않는다(NFR5).

```yaml
rules:
  # BR421 — 추적 (US9.9) — U38이 이미 고침, 확인만
  - id: BR421.1
    statement: 같은 이유로 빈 줄은 이유를 이름 옆 배지로 한 번만 보이고 나머지 칸은 "—"다.
    category: policy
    applies_to: web-u9 TraceListPage
    trigger: 추적 정보가 없는 인텐트 줄
    logic: "U38이 만든 그대로다(`rowReason`, 엷은 StatusBadge + EmptyCell). U42는 코드를 바꾸지 않는다. 기존 시험(U38 `tables.test.tsx`, e2e `shared-components.spec.ts`)이 AC9.9.2를 확인하는지 대조하고, 캡처 전/후 표에 줄을 둔다."
    violation: "기존 시험 녹색. 대조 결과를 코드 요약에 적는다"
    source: AC9.9.1, AC9.9.2, SG-26

  - id: BR421.2
    statement: 게이지는 막대와 'n/m · p%'가 한 줄이고, 분모가 0이면 "—"다.
    category: policy
    applies_to: visual-kit GaugeCell
    trigger: 추적 목록의 NFR Met 칸
    logic: "U38 그대로다. 코드는 바꾸지 않는다. 다만 AC9.9.3은 [e2e]인데 지금은 단위 시험(`gauge-cell.test.tsx`)만 분모 0을 본다(검토 Minor 3). 그래서 U42 e2e에 분모 0인 줄(데모 데이터의 NFR 판정 대상 0인 인텐트, 없으면 추적 정보 없는 줄의 게이지 칸)이 '—'인지 보는 단언 하나를 더한다."
    violation: "기존 시험(U38 `gauge-cell.test.tsx`, e2e 한 줄 2px) 녹색. 새 e2e: 분모 0인 줄의 게이지 칸 글자 '—', 막대 없음"
    source: AC9.9.1, AC9.9.3, SG-27

  - id: BR421.3
    statement: 행 펼침의 구조와 키보드 동작은 그대로다.
    category: constraint
    applies_to: web-u9 TraceListPage(U20 행 펼침)
    trigger: 늘
    logic: "바꾸지 않는다. 기존 U20 e2e(`trace.spec.ts`)가 확인한다."
    violation: "기존 시험 녹색"
    source: AC9.9.4

  # BR422 — 플러그인 (US9.10)
  - id: BR422.1
    statement: 플러그인 제목은 카드 묶음의 머리이고, 머리만 있는 컨테이너가 없다.
    category: policy
    applies_to: web-u6 AidlcCatalogTab
    trigger: 플러그인 탭
    logic: "제목 'AI-DLC 플러그인 (n)'은 U16부터 이미 `Cards`의 `header`(Header h2 + counter)다(`AidlcCatalogTab.tsx` 101~110, 2026-11-08). 스타일 가이드가 본 '제목만 있는 빈 컨테이너'는 `Cards`의 기본 `variant=\"container\"`가 머리를 상자 하나에 담고 카드를 그 아래에 따로 그리는 모양이다(검토 Major 4). 그래서 `Cards`를 `variant=\"full-page\"`로 바꾼다. 그러면 머리를 담은 바깥 상자가 없어지고, 머리가 카드 묶음의 제목으로 바로 위에 붙는다. 탭 안이라 `stickyHeader`는 쓰지 않는다. 카드 하나하나의 상자는 Cloudscape 기본 그대로다. 직접 테두리·둥근 모서리는 그리지 않는다(SG-10)."
    violation: "화면 시험: Cloudscape test-utils로 Cards가 full-page variant임을 확인. 머리 h2 글자와 개수. 캡처 전/후"
    source: AC9.10.1, AC9.10.2, SG-10

  - id: BR422.2
    statement: 기여 배지는 엷은 중립 배지다.
    category: policy
    applies_to: web-u6 AidlcCatalogTab
    trigger: 카드의 기여 종류(stages, overlays 등)
    logic: "지금의 회색 채움 `Badge`를 visual-kit `TintedBadge`(중립)로 바꾼다. 글자는 그대로다. 대비는 U38 대비 시험(4.5:1, 라이트·다크)을 지난다."
    violation: "화면 시험: 기여 배지가 TintedBadge(neutral), 글자 그대로. 대비 시험 녹색"
    source: AC9.10.1, AC9.10.3, SG-22

  - id: BR422.3
    statement: 프로젝트 카드의 버전 배지도 엷은 배지다.
    category: policy
    applies_to: web-u6 GovernanceSlots
    trigger: 프로젝트 카드의 버전 표시
    logic: "지금은 채움 `Badge`(파랑 또는 severity-medium)다. 사람이 행동해야 하는 것이 아니므로 SG-22에 따라 엷은 배지로 바꾼다. 색의 뜻은 유지한다. 파랑은 `TintedBadge` info, severity-medium은 warning이다. 글자는 그대로다."
    violation: "화면 시험: 두 경우의 배지가 TintedBadge이고 뜻(info·warning)이 맞음. 대비 시험 녹색"
    source: AC9.10.3, SG-22

  - id: BR422.4
    statement: 탭 넷과 채택 판정 표시는 값과 동작이 그대로다.
    category: constraint
    applies_to: web-u6 PluginsPage, AidlcStatusTab
    trigger: 늘
    logic: "탭 넷(`?tab=` 주소 유지), 채택 판정 셀(AdoptionCell, AdoptionBadge)은 바꾸지 않는다."
    violation: "기존 U16·U6 시험 녹색(axe 4탭 포함)"
    source: AC9.10.4

  # BR423 — 사람 (US9.11) — U37·U38이 이미 고침, 확인만
  - id: BR423.1
    statement: 사람 화면의 컨테이너 사이는 20px 이상이고, 출처 배지는 같은 엷은 모양이다.
    category: policy
    applies_to: web-u3 PeoplePage
    trigger: 늘
    logic: "U37 BR372.4(간격)와 U38(같은 TintedBadge)이 만든 그대로다. 바꾸지 않는다. 사람 수와 이름 해석 결과도 그대로다."
    violation: "기존 시험(U37 `spacing.spec.ts`, U38 `badges.test.tsx`, U3 `people.test.tsx`) 녹색. 캡처 전/후 표"
    source: AC9.11.1, AC9.11.2, AC9.11.3, SG-1, SG-22

  # BR424 — 조직 탐색 (US9.12)
  - id: BR424.1
    statement: 첫 화면 안내는 인텐트 표 컨테이너 안, 표 머리 바로 아래에 빈 상태 부품으로 보인다.
    category: policy
    applies_to: web-u1 ExplorerPage, IntentList
    trigger: 아무것도 고르지 않은 첫 화면(verification none)
    logic: "지금 표 위에 따로 있는 `LazyEmptyState place=\"explorer.first\"`를 표 컨테이너 안으로 옮긴다. 자리는 표 머리(h2 '인텐트 (n)') 바로 아래, 첫 줄 위다. 그러면 안내가 떠 보이지 않고 표와 한 덩어리가 된다(Q3 다시 물음 B). 부품은 같은 빈 상태 부품의 작은 모양이다. 제목은 heading이 아니다(U46 BR461.1). 넣는 자리는 Cloudscape `Table`의 `filter` 자리이고, 표 머리와 줄 사이에 그려진다. 인텐트를 고르면 안내가 사라진다(지금 그대로). 요약 패널의 동작(처음 닫힘, 고르면 열림, 고르지 않음으로 돌아가면 닫힘)은 U19 그대로다. 찾지 못함(not-found) 줄도 같은 자리로 옮겨, 표 위에 떠 있는 줄이 없게 한다."
    violation: "화면 시험: 고르지 않음 → 안내가 표 컨테이너 안이고, 표 머리 h2 뒤·첫 줄 앞에 있음, 표 밖에 안내 없음. 고름 → 안내 없음. U19 패널 시험(고르지 않음으로 돌아가면 닫힘)은 그대로 녹색. e2e: 첫 화면 axe 두 테마"
    source: AC9.12.1, AC9.12.3, SG-39, Q3 B(다시 물음)

  - id: BR424.2
    statement: 트리 쪽은 처음 320px이고, 오른쪽 끝에 구분선이 있다.
    category: policy
    applies_to: web-u1 u1.css(트리 쪽)
    trigger: 늘
    logic: "처음 폭을 280px에서 320px로 바꾼다. 최소 200px·최대 50%와 CSS 크기 조절은 그대로다(U19 기능). 트리 쪽 오른쪽 끝에 1px 구분선을 긋는다. 선은 트리 쪽 칸의 높이 전체다. 탐색 본문(`.u1-explorer-body`)의 `align-items`를 `flex-start`에서 `stretch`로 바꾼다(NFR 검토 Minor 4). 그러면 칸이 본문 줄 높이(트리와 표 가운데 긴 쪽)로 늘어난다. 색은 의미 색 파일의 구분선 토큰이고, 두께는 허용 예외(테두리 1px, U37)다. 그러면 브라우저의 크기 조절 표시가 그 선의 아래 끝에 붙어 보인다. 크기 값(20rem = 320px)은 토큰 파일에 둔다. **'소속' 열 확인(검토 Minor 4):** 1440px 창에서 본문 폭은 최대 1,440px에서 셸 여백을 뺀 값이다. 1600px 미만이라 옆 메뉴는 접혀 있다. 트리가 40px 넓어지면 표 칸이 그만큼 좁아진다. 표는 `wrapLines`와 열 최소 폭으로 줄바꿈하므로 잘리지 않아야 한다. 이를 기존 e2e(마지막 머리가 표 안)로 320px에서 확인한다. 실패하면 열 최소 폭을 줄여 맞추고, 트리 폭은 320px로 둔다."
    violation: "e2e: 1440px에서 트리 쪽 폭 320px±2, 오른쪽 테두리 1px, 선 높이 = 칸 높이. 크기 조절 뒤에도 표가 잘리지 않음. 정적 시험: 새 값이 토큰 파일에만 있음"
    source: AC9.12.1, Q4 A

  - id: BR424.3
    statement: 1440px에서 '소속' 열이 잘리지 않는다.
    category: policy
    applies_to: web-u1 IntentList
    trigger: 늘
    logic: "U38이 고친 그대로다(`wrapLines`, 열 최소 폭). 트리 쪽이 320px로 넓어져도 잘리지 않아야 한다. 기존 e2e(`shared-components.spec.ts` '마지막 머리가 1440px 안')를 320px에서도 녹색으로 둔다."
    violation: "기존 e2e 녹색(트리 320px)"
    source: AC9.12.2, SG-28

  - id: BR424.4
    statement: F6 포커스 이동과 분할 패널 동작은 그대로다.
    category: constraint
    applies_to: web-u1 ExplorerPage
    trigger: 늘
    logic: "바꾸지 않는다. F6은 트리 → 패널 뿌리 → 고른 트리 링크다. 패널의 쓸 수 있음 판정(`useExplorerPanelAvailable`)과 열림·닫힘 동작도 그대로다(Q3 B라 패널을 건드리지 않음)."
    violation: "기존 U19 시험(`explorer-master-detail.test.tsx` 211~216 '고르지 않음으로 돌아가면 닫힘' 포함, e2e `explorer.spec.ts`) 기대값 그대로 녹색"
    source: AC9.12.4

  # BR425 — 설정 (US9.13)
  - id: BR425.1
    statement: 설정 화면의 입력란 폭은 480px 하나다.
    category: policy
    applies_to: web-u2 SettingsPage, u10 BaselineSettingsSection, u11 BriefingSettingsPart·BriefingControls
    trigger: 늘
    logic: "토큰 `--atlas-field-width: 30rem`을 `visual/tokens.css`에 둔다. 앱 뿌리 글자 16px이라 480px다. `tokens.ts`에는 같은 이름의 상수를 둔다(값 글자 '30rem', 시험이 둘을 대조). 감싸는 부품 `FieldWidth`(visual-kit, 진입)가 `width: var(--atlas-field-width); max-width: 100%`인 class를 준다. Cloudscape 입력에는 폭 속성이 없어서 이렇게 한다. 대상은 설정 화면의 글자 입력·숫자 입력·Select·Autosuggest 전부다(검토 Minor 1). 출처 추가는 종류 Select, 주소·경로 Input, 토큰 변수 이름 Input이다. 읽기 주기는 Input이다. 기준선은 비율 Input, 통화 Select, 시간 Input이다. 브리핑은 프로필 Input, 리전 Input(지금 코드는 Select가 아니라 Input), 모델 Autosuggest, 횟수 상한 Input이다. Select·Autosuggest의 펼침 목록은 Cloudscape 기본대로 트리거 폭을 따른다. 대상 밖은 라디오, 단추, 출처 표 안의 칸, 읽기 설정(ReadSettings) 표다. 인라인 크기 값은 쓰지 않는다."
    violation: "e2e: 1440px에서 설정의 대상 입력란 폭이 모두 480px±2(950px·180px 없음), 600px 창에서는 컨테이너 폭 안. 정적 시험: 30rem이 토큰 파일에만 있음"
    source: AC9.13.1, AC9.13.2, SG-37, Q1 A

  - id: BR425.2
    statement: 설정의 컨테이너마다 저장 단추는 하나이고 오른쪽 아래다.
    category: policy
    applies_to: web-u2 SettingsPage(읽기 주기), u10 BaselineSettingsSection, u11 브리핑
    trigger: 늘
    logic: "'읽기 주기'는 입력란 옆 [저장]을 Cloudscape `Form` actions(오른쪽 아래)로 옮긴다. 기준선은 지금 그대로다(`Form` actions). 출처 컨테이너의 [이 파일 읽기]·[읽기 캐시 지우기]는 항목 동작이라 저장 단추가 아니다. 출처 추가 폼의 [추가](주)·[취소]도 그대로다. 저장 동작·검증·문구는 바꾸지 않는다."
    violation: "화면 시험: 컨테이너마다 '저장' 단추 수 1, Form actions 안. 기존 저장 동작 시험 녹색"
    source: AC9.13.1, AC9.13.3, SG-37

  - id: BR425.3
    statement: 실제 모드 브리핑 컨테이너는 [저장] 하나로 프로필·리전·모델·횟수 상한을 저장한다.
    category: policy
    applies_to: u11 BriefingSettingsPart, BriefingControls
    trigger: 실제 모드(와 흉내) 설정
    logic: "U36의 [상한 저장]을 없앤다. **부품 경계(검토 Major 3):** 통제 청크 모듈(`briefing-controls`, `BriefingControls.tsx`)은 한 덩어리 부품 대신 다섯을 내보낸다. `BriefingSwitch`(라디오 + 동의 모달 열기), `PeriodLimitField`(상한 입력), `ConsentLine`(동의 상태 줄·[다시 동의]), `ConsentModal`, `limitOf`(상한 글자 검사)다. 설정 부분(`BriefingSettingsPart`, briefing-settings 청크)의 폼이 이 모듈을 한 번 불러온다(불러오기는 진입 `settings/boundary.tsx`, U36 그대로). 폼은 스위치 → 프로필 → 리전 → 모델 → 횟수 상한 → 동의 줄 → [저장] 순서로 그린다(목업 6절). 모듈이 오기 전에는 두 가지가 다르다. 스위치·상한·동의 줄 자리는 불러오는 중 표시이고, [저장]은 꺼져 있다. 그래서 PUT에는 늘 상한이 실린다. **저장:** [저장]은 먼저 `limitOf`로 상한을 검사한다. 틀리면 그 입력 아래에 이유를 보이고 PUT하지 않는다. 맞으면 프로필·리전·모델·상한을 PUT 한 번으로 보낸다. 켜진 채 받는 곳(프로필·리전·모델)이 바뀌었으면 저장 전에 동의 모달을 연다(U36 BR362.3). [동의하고 켜기]는 consentFor와 함께 같은 PUT이다. 상한만 바뀐 저장에는 동의가 필요 없다. 400의 필드 오류는 여러 개여도 각 입력 아래에 함께 보인다(profileName·region·modelId·periodLimit). 409 consent-stale이면 새 값으로 모달을 다시 연다(U36 그대로). **스위치:** 바꾸는 즉시 적용한다(U36 BR361.5). 저장하지 않은 받는 곳 수정이 있을 때 켜면 동의 모달은 폼의 지금 값을 보인다(검토 Minor 2). 그 값과 consentFor, 켜짐, 상한을 같은 PUT으로 보낸다. 그러니 켜기는 '보이는 값으로 동의하고 저장'이다. 끄면 PUT `{enabled: false}`만 나가고, 저장하지 않은 수정은 폼에 그대로 남는다."
    violation: "화면 시험: 저장 단추 하나. 상한만 바꾸고 [저장] → PUT 한 번(periodLimit). 상한 0 → 오류·PUT 0회. 켜진 채 모델 바꾸고 [저장] → 동의 모달 먼저. 모델을 바꾼 채(저장 안 함) 켜기 → 모달이 바꾼 모델을 보이고 PUT에 그 모델. 400 두 필드 → 두 오류. 모듈 오기 전 [저장] 꺼짐. 기존 U35·U36 설정 시험의 기대값을 옮긴다(단언 수 그대로)"
    source: AC9.13.3, AC9.13.4, Q2 A

  - id: BR425.4
    statement: 설정 화면의 머리는 다른 화면과 같다.
    category: policy
    applies_to: web-u2 SettingsPage
    trigger: 늘
    logic: "U38이 고친 그대로다('대시보드 › 설정' 이동 경로 + PageHeader h1). 확인만 한다."
    violation: "기존 e2e(`shared-components.spec.ts`) 녹색"
    source: AC9.13.1, SG-13

  # BR426 — 공통
  - id: BR426.1
    statement: 다섯 화면의 캡처 전/후 표를 Build and Test에 둔다.
    category: policy
    applies_to: Build and Test
    trigger: Build and Test
    logic: "추적·플러그인·사람·조직 탐색·설정을 라이트·다크 × 1440px로 찍는다. 설정은 샘플 모드와 흉내 서버 둘이다. 샘플 모드로만 찍고, git이 무시하는 폴더에 둔다(팀 관행 Q11 B). 기록에는 표와 해시만 둔다."
    violation: "Build and Test 기록"
    source: AC9.9.1, AC9.10.1, AC9.11.1, AC9.12.1, AC9.13.1, NFR12
```

## 요약 표

| ID | 규칙 | 근거 |
|---|---|---|
| BR421.1~421.3 | 추적: 이유 한 번·게이지 한 줄·행 펼침 그대로(U38, 확인만) | AC9.9.1~9.9.4 |
| BR422.1~422.4 | 플러그인: 제목은 Cards 머리, 기여 배지 엷음, 프로젝트 카드 버전 배지 엷음, 탭·판정 그대로 | AC9.10.1~9.10.4 |
| BR423.1 | 사람: 간격·출처 배지(U37·U38, 확인만) | AC9.11.1~9.11.3 |
| BR424.1~424.4 | 조직 탐색: 안내는 표 컨테이너 안 표 머리 아래(Q3 다시 물음 B), 트리 320px + 구분선(Q4 A), 소속 열, F6·패널 그대로 | AC9.12.1~9.12.4 |
| BR425.1~425.4 | 설정: 입력란 480px(Q1 A, 대상 목록), 컨테이너마다 저장 하나, 브리핑은 [저장] 하나(Q2 A, 통제 모듈 다섯 부품), 머리 그대로 | AC9.13.1~9.13.4 |
| BR426.1 | 캡처 전/후 표 | 각 스토리의 첫 AC |
