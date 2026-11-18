# 성능 요구 — U42 u42-screens-lists-settings

> 입력:
> - 이 단위 기능 설계 `functional-design/{rules,functional-spec,frontend-components}.md`(BR421~BR426, 검토 반영판)
> - `inception/requirements-analysis/requirements.md`: NFR1, NFR3, NFR5, NFR8, NFR9, NFR12
> - U36 실측(Node 22·24): 진입 705,807B, `briefing-settings` 3,742B, `briefing-controls` 3,610B, `briefing` 12,420B. 한도는 도구 709,610B, 두 설정 청크 각 4,096B
> - 뒤 단위 몫 표: **U42 +500**, U44 +128
> - 팀 관행: 진입 몫은 CI 숫자로, 넘치면 지연 청크로 나누고 한도는 올리지 않음, 넘으면 먼저 물음
>
> UI 단위다. 서버·API·데이터는 바뀌지 않는다. 시간 요구는 기존 한도를 지키는 것뿐이다.

## 1. 시간

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.421 | 대시보드 첫 표시 3초, 화면 이동 1초, 기존 perf 시험은 그대로다. 다섯 화면은 새 요청·새 계산을 더하지 않는다. 플러그인·조직 탐색은 지연 청크 그대로다. | 기존 perf·e2e 녹색. 새 perf 항목은 없다(perf 10파일 그대로) |
| NFR1.422 | 설정의 브리핑 부분은 통제 모듈이 오기 전 [저장]을 꺼 둔다(BR425.3). 모듈은 지금처럼 진입 경계가 한 번 불러온다. 불러오는 중 표시는 화면을 막지 않는다. | 화면 시험: 모듈 오기 전 [저장] 꺼짐, 온 뒤 켜짐 |

## 2. 묶음 크기

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR8.421 | **진입 판정선**은 CI(Node 22·24) 기준 + 500B(U42 몫)다. 기준은 코드 생성 첫 단계에서 잰 값이고, 지금은 705,807B라 판정선은 706,307B다. **진입에 드는 것은 넷이다.** (1) 새 visual-kit 부품 `FieldWidth`와 그 class. (2) 토큰 두 줄(`--atlas-field-width`, `--atlas-explorer-tree-width`). (3) 설정 화면(진입)의 읽기 주기 `Form`과 출처 추가·읽기 주기 입력의 `FieldWidth` 감싸기. (4) 프로젝트 카드 버전 배지. `GovernanceSlots`는 진입이다(`vite.config.ts`, 검토 Minor 1). `Badge` → `TintedBadge`라 거의 늘지 않는다(TintedBadge는 이미 진입). 어림은 +150~350B다. U43은 어림 +300~450B가 실측 +718B였다. 그래서 첫 빌드에서 바로 잰다. | 고치기 전과 후 `npm run build` + check-bundle(Node 22·24, 참고 Node 26), 판정선 대조. 넘으면 먼저 묻는다 |
| NFR8.422 | `briefing-settings` 경로(지금 3,742B, 한도 4,096B, 남은 354B). **늘어나는 것은 다섯이다(검토 Major 2).** (1) 폼이 통제 모듈 부품을 순서대로 그리는 줄. (2) 상한 값과 저장하지 않은 받는 곳 값을 폼 상태로 끌어올림(스위치가 읽음). (3) 통제 모듈 불러오기의 실패·다시 시도 상태(NFR6.421). (4) 400 필드 오류에 periodLimit 매핑. (5) `FieldWidth` 감싸기 넷. 어림은 +200~450B라 354B를 넘을 수 있다. **넘으면 기본 길:** 한도를 올리지 않는다. 상한 상태, 상한 검사, PUT 본문 만들기(`saveBodyOf`)를 통제 모듈(`briefing-controls`, 남은 486B)로 옮긴다. 폼은 불러온 모듈 객체의 함수를 부른다. 지연 청크 사이의 이동이라 묻지 않는다(팀 관행 '넘치면 지연 청크로'). 옮긴 뒤에도 두 청크 가운데 하나라도 4,096B를 넘으면 멈추고 묻는다. | check-bundle의 `briefing-settings`·`briefing-controls` 경로 줄. 옮겼으면 코드 요약에 전/후 |
| NFR8.423 | `briefing-controls` 경로(지금 3,610B, 한도 4,096B)는 부품을 다섯으로 나누어 내보내고 [상한 저장]을 없앤다. 그래서 크기는 늘지 않거나 조금 준다(어림 -100~+100B). 4,096B 안이다. | check-bundle의 `briefing-controls` 경로 줄 |
| NFR8.424 | 다른 지연 경로도 한도 안이다(검토 Minor 8). `governance-plugins`(지금 15,546B, 한도 61,440B)는 `Cards` variant와 배지 부품이 바뀐다. `TintedBadge`는 진입에 이미 있다. `value-insights`(7,596B, 한도 30,720B)에는 기준선 입력의 `FieldWidth` 감싸기가 든다. `FieldWidth`는 진입이라 이 경로에서는 부르는 줄만 는다. `explorer-panel`(2,839B, 한도 30,720B)은 바뀌지 않는다. 탐색 화면(React.lazy 청크)에는 IntentList의 filter 자리가 들고, 이름 있는 청크 한도는 없다. | check-bundle 경로 줄(코드 요약에 전/후) |

## 3. 화면 크기 (NFR3·SG-37·SG-28)

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR3.421 | 설정의 대상 입력란 폭은 1440px에서 모두 480px±2px다. 600px 창에서는 컨테이너 폭을 넘지 않는다(BR425.1). **재는 요소(검토 Minor 5):** `FieldWidth`가 감싼 요소(`data-testid="field-width"`)의 너비다. 그 안의 Cloudscape 트리거도 같은 너비로 늘어난다. 이것도 한 번 확인한다. | e2e: 샘플 모드(첫 서버) + 흉내(둘째 서버)의 설정. 1440px에서 감싼 요소 모두 478~482px이고, 첫 트리거도 같은 범위다. 600px 창에서 감싼 요소 너비 ≤ 가장 가까운 컨테이너 내용 너비, 페이지 가로 넘침 0 |
| NFR3.422 | 조직 탐색 트리 쪽의 처음 폭은 1440px에서 320px±2px이고, 오른쪽 테두리는 1px이다. 표의 마지막 열 머리는 표 안에 있다(잘리지 않음, BR424.2·424.3). **선 높이(검토 Minor 4):** 지금 `.u1-explorer-body`는 `align-items: flex-start`라 트리 칸이 자기 내용 높이다. 그래서 `align-items: stretch`로 바꾼다. 그러면 트리 칸이 본문 줄 높이(트리와 표 가운데 긴 쪽)가 되고, 선이 그 높이 전체다. | e2e(U38 '마지막 머리' 시험을 트리 320px에서 그대로). 트리 칸 높이 = 표 쪽 칸 높이 ±2px, 오른쪽 테두리 1px |
