# 화면 부품 — U42 u42-screens-lists-settings

> 입력: `functional-spec.md`, `rules.md`(BR421~BR426), 지금 코드(functional-spec 3절)

## 1. 바꾸는 부품

| 부품 | 파일 | 바꾸는 것 | 규칙 |
|---|---|---|---|
| AidlcCatalogTab | `src/web/u6-governance/plugins-tabs/AidlcCatalogTab.tsx` | `Cards variant="full-page"`(stickyHeader 없음), 기여 배지 `Badge` → `TintedBadge`(neutral) | BR422.1·422.2 |
| GovernanceSlots(프로젝트 카드 버전) | `src/web/u6-governance/slots/GovernanceSlots.tsx` | 채움 `Badge` → `TintedBadge`(info·warning) | BR422.3 |
| ExplorerPage | `src/web/u1-walking-skeleton/ExplorerPage.tsx` | 표 위 `LazyEmptyState`와 not-found 줄을 없애고 IntentList에 넘김 | BR424.1 |
| IntentList | `src/web/u1-walking-skeleton/IntentList.tsx` | `Table` `filter` 자리에 첫 화면 안내(`explorer.first`)·찾지 못함 줄 | BR424.1 |
| 트리 쪽 CSS | `src/web/u1-walking-skeleton/u1.css` | 처음 폭 토큰(320px), 오른쪽 1px 구분선(의미 색 토큰) | BR424.2 |
| SettingsPage(읽기 주기) | `src/web/u2-ingestion/SettingsPage.tsx` | [저장]을 `Form` actions로, 입력란 감싸기 class | BR425.1·425.2 |
| 출처 추가 폼 | `src/web/u2-ingestion/SettingsPage.tsx` | 입력란 감싸기 class | BR425.1 |
| BaselineSettingsSection | `src/web/u10-value-insights/BaselineSettingsSection.tsx` | 입력란 감싸기 class(비율·통화·시간) | BR425.1 |
| BriefingSettingsPart | `src/web/u11-briefing/settings/BriefingSettingsPart.tsx` | 통제 모듈의 부품 넷을 폼 순서대로 그림, [저장]이 상한까지 보냄, 모듈 오기 전 [저장] 꺼짐, 400 필드 오류 넷 | BR425.1·425.3 |
| BriefingControls(모듈) | `src/web/u11-briefing/settings/BriefingControls.tsx` | 한 덩어리 부품 대신 `BriefingSwitch`·`PeriodLimitField`·`ConsentLine`·`ConsentModal`·`limitOf`를 내보냄, [상한 저장] 없앰 | BR425.3 |
| 토큰 | `src/web/app-shell/visual/tokens.css`, `tokens.ts` | `--atlas-field-width: 30rem`, `--atlas-explorer-tree-width: 20rem`(같은 이름 상수) | BR424.2·425.1 |
| FieldWidth(새) | `src/web/app-shell/visual/FieldWidth.tsx`(진입) | 자식을 `width: var(--atlas-field-width); max-width: 100%` class로 감쌈 | BR425.1 |

## 2. 상태와 속성

### 통제 모듈이 내보내는 것 (BR425.3)

| 이름 | 속성 | 설명 |
|---|---|---|
| `BriefingSwitch` | `settings`, `formValues`(프로필·리전·모델·상한의 지금 폼 값), `onSaved` | 라디오. 켜기는 동의 모달을 폼 값으로 열고 PUT 한 번 |
| `PeriodLimitField` | `value`, `onChange`, `error` | 상한 입력 + '기간: 최근 1일'(FieldWidth 안) |
| `ConsentLine` | `consent`, `onRenew` | 동의 상태 줄·[다시 동의] |
| `ConsentModal` | U36 그대로 | 동의 모달 |
| `limitOf` | (글자) → 숫자 또는 이유 | 상한 글자 검사(1~200 정수) |

설정 부분이 폼 값(상한 포함)과 400 필드 오류를 소유한다. 모듈 부품은 값을 속성으로 받고 바꾸면 알린다. `settings/`의 다른 파일을 정적으로 가져오지 않는다는 U36 규칙은 그대로다.

### 조직 탐색의 표 컨테이너

| 상태 | 표 머리 아래(filter 자리) | 요약 패널 |
|---|---|---|
| none(고르지 않음) | 작은 빈 상태 `explorer.first` | U19 그대로(닫힘) |
| loading | 없음 | U19 그대로 |
| selected | 없음 | 요약(U19 그대로) |
| not-found | 찾지 못함 줄 | U19 그대로 |

## 3. 접근성

- 플러그인 머리는 h2 하나다. 카드 제목 위계는 그대로다.
- 엷은 배지 글자는 4.5:1이다(라이트·다크, U38 대비 시험).
- 탐색 첫 화면 안내는 빈 상태 부품이다. 제목은 heading이 아니다(U46 BR461.1과 같음). 표 머리 h2 다음, 첫 줄 앞에 읽힌다.
- 설정의 입력은 모두 보이는 이름(FormField label)이 있다. 오류는 입력에 연결된다(Cloudscape FormField). 저장 단추는 컨테이너마다 하나다.
- axe 위반 등급 무관 0건이다(라이트·다크): 플러그인 탭, 조직 탐색 첫 화면, 설정(샘플·흉내).
