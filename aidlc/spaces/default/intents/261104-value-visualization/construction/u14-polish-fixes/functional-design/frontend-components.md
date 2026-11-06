# 화면 부품 — U14 화면 다듬기·동작 수정

> 입력: `functional-spec.md`, `rules.md`(BR99.1~BR106.1), `inception/refined-mockups/{mockups.md 0절, design-system-mapping.md 1·2절, accessibility-checklist.md}`, `inception/contract-design/contract-summary.md`(C25, C27, C29), 지금 코드 `src/web/app-shell/{ShellLayout.tsx, registry.ts, App.tsx, visual/{Avatar.tsx, Skeleton.tsx, HeroMetricCard.tsx, DecisionKindBadge.tsx, format.ts, colors.ts}}`, `src/web/u2-ingestion/TopBar.tsx`, `src/web/u3-hierarchy-people/{IntentTable.tsx, IntentListPage.tsx, Dashboard.tsx, PeoplePage.tsx}`, `src/web/u1-walking-skeleton/{IntentDetailHeader.tsx, format.ts}`, `src/web/u4-decisions-time/{feed/DecisionFeed.tsx, graph/GraphParts.tsx, DecisionSearchPage.tsx, slots/NumberSlots.tsx, SummaryTab.tsx}`, `src/web/u5-cost/{ShareBars.tsx, CostPage.tsx, slots/CostSlots.tsx, charts/donut-slices.ts}`, `src/web/u8-reports-analytics/SummaryTab.tsx`.

## 1. 부품 계층

```
ShellLayout (앱 틀, 바뀜)
├─ 위 표시줄: AppNameLink(새, → /) · [칸, topBarOrder 순: U3 SearchBox(10) · U2 TopBar(20, 바뀜) · U7 TopBar(30, 그대로)]
│   └─ U2 TopBar: 데이터 모드 전환(그대로) · SettingsMenu(새, ButtonDropdown expandToViewport) · 마지막 읽은 시각·읽기 문제(그대로), 저장값 불러오기 효과 그대로
├─ SideNavigation(머리 제목 없음)
├─ DocumentTitle(앱 틀이 쓰는 유일한 곳) ← 라우트 titleKey + useTitleTarget(name)으로 알린 상세 이름
└─ NowProvider(앱 하나의 1분 틱, 시험은 고정 now 주입)

VisualKit (U10 파일, U14가 채움)
├─ MetricCard(새: label / value / secondary / href?) ← HeroMetricCard가 같은 틀 사용
├─ Skeleton(구현 바꿈, props 그대로)
├─ Avatar(구현 바꿈, props 그대로)
└─ RelativeTime(새: instant → 상대 글자 + 포커스·마우스 절대 시각)

U3 IntentListPage > FilterSection(ExpandableSection, 새) + IntentTable(바뀜: 이름 → 상세, 경로 링크 셋, ProgressCell, RelativeTime)
U1 IntentDetailHeader(바뀜: ProgressCell, 앱 언어 절대 형식)
U4 DecisionFeed·GraphParts PointDetail·DecisionSearchPage·NumberSlots(바뀜: DecisionKindBadge + 이름, Avatar, RelativeTime)
U3 Dashboard Cards·U4 SummaryTab 숫자·U5 CostPage 합계·CostSlots·U8 SummaryTab Card → MetricCard
U3 PeoplePage(바뀜: Avatar)
U5 ShareBars(바뀜: 줄마다 modelAgentColor)
```

## 2. props와 상태

| 부품 | props | 상태 |
|---|---|---|
| SettingsMenu | 없음(앱 틀 문맥: lang, theme, status, setLang, setTheme, 다시 읽기) | 메뉴 열림(Cloudscape가 가짐) |
| DocumentTitle(앱 틀) | 없음(지금 라우트·언어·알린 이름) | 알린 이름(라우트가 바뀌면 지움) |
| useTitleTarget | `(name: string \| null)` — 상세 화면이 이름을 알림 | 없음 |
| useNow | `() => number` — NowProvider의 공유 틱 | 없음 |
| MetricCard | `{ label, value, secondary?, href?, testids? }` | 없음 |
| RelativeTime | `{ instant: string \| null, focusable?: boolean(기본 true), testid? }` — focusable false면 숨긴 절대 시각 글자만(피드 줄 머리) | 툴팁 보임 |
| ProgressCell | `{ completed, currentStage, progress?: { doneStages, totalStages } }` | 없음 |
| FilterSection | `{ activeCount, children }` | expanded(처음 = activeCount > 0) |
| Skeleton | `{ shape, busyLabel }`(C25 그대로) | 없음 |
| Avatar | `{ name, unresolved }`(C25 그대로) | 없음 |

순수 함수(시험 대상): `documentTitle(screenName, targetName, appName)`, `activeFilterCount(query)`, `progressText(progress, lang)`, `initialOf(name)`, `shareColorIndex(rows)`(도넛과 같은 번호 — donut-slices의 규칙을 공용으로).

## 3. 상호작용

| 동작 | 결과 | 포커스 |
|---|---|---|
| [⚙ 설정] Enter·Space·클릭 | 메뉴 열림 | 첫 항목 |
| 메뉴 항목 고름 | 지난 동작, 닫힘 | [⚙ 설정] |
| Esc(메뉴) | 닫힘 | [⚙ 설정] |
| 앱 이름 누름 | 대시보드 | 페이지 |
| 인텐트 이름 누름 | `/intents/:intentKey` | 페이지 |
| 경로 링크 누름 | 그 범위 탐색 | 페이지 |
| 필터 머리 누름 | 펼침·접힘 | 머리 |
| 상대 시간 포커스·마우스 | 절대 시각 상자 보임, Esc·나감 → 숨김 | 그대로 |

## 4. 검증·오류

- 진행률 요청 실패는 숫자 없이 "✓ 완료"(앱 알림 없음). 지난 목록 요청 실패는 지난 오류 알림 그대로.
- 기록 글자(인텐트·사람 이름)는 문서 제목·아바타·배지 옆에 글자로만.
- 설정 메뉴 저장 실패는 지난 TopBar의 오류 처리(앱 알림) 그대로.

## 5. API 연결

| 부품 | 요청 | 계약 |
|---|---|---|
| IntentTable(목록 쪽) | `GET /api/v1/intents/progress?keys=…`(보이는 쪽 key, 50개까지) | C29 |
| IntentDetailHeader(완료) | 같은 경로, key 하나 | C29 |
| 나머지 | 새 요청 없음 | — |

## 5.1 접근성

- 설정 메뉴: ButtonDropdown 기본 키보드(↑↓·Enter·Esc), 체크 항목은 체크 상태를 읽음, 포커스 갇힘 없음(accessibility-checklist 7번).
- 문서 제목: 라우트마다 다름(2.4.2, 11번).
- Avatar 원은 aria-hidden, 이름 글자가 이름. 미확인은 "미확인" 글자.
- RelativeTime: `<time dateTime>` + 포커스 가능(목록 칸), 접근 가능한 이름에 상대·절대 둘 다. 피드 줄 머리는 펼치기 버튼이라 focusable false(숨긴 절대 시각 글자, 본문 첫 줄에 절대 시각) — 버튼 안 포커스 요소 0개(axe nested-interactive).
- 피드 줄 머리: 배지·아바타·시각 모두 포커스 없는 그림·글자, 버튼 이름 = 종류 코드·이름·사람·시각(지금 문자열 머리와 같은 정보).
- Skeleton: role status + aria-busy + 숨긴 busyLabel, 움직임 줄이기.
- axe 모든 등급(라이트·다크): 메뉴 열림, 필터 접힘·펼침, 목록 진행률, 피드 배지·아바타, 사람 화면, 스켈레톤 상태.

## 6. 이 단위가 바꾸는 파일

| 파일 | 바뀜 |
|---|---|
| `src/web/index.html`, 파비콘 파일(새) | icon 링크 |
| `src/web/app-shell/{ShellLayout.tsx, registry.ts(topBarOrder·titleKey 선택 필드), App.tsx, messages.ts, top-bar.css}`, 새 `document-title.tsx`·`now.tsx` | 위 표시줄 순서, 사이드바 머리, 제목, 공유 틱 |
| `src/web/app-shell/visual/{Avatar.tsx, Skeleton.tsx, HeroMetricCard.tsx, visual-kit.css, index.ts}`, 새 `MetricCard.tsx`·`RelativeTime.tsx` | 구현·새 부품(C25에 더하는 변경 — 계약 요약에 기록) |
| `src/web/u1-walking-skeleton/ExplorerPage.tsx` | 탐색 안 상세 머리도 같은 진행률 칸(머리 부품 공유) |
| `src/web/u2-ingestion/TopBar.tsx`, `messages.ts` | 설정 메뉴 |
| `src/web/u3-hierarchy-people/{IntentTable.tsx, IntentListPage.tsx, Dashboard.tsx, PeoplePage.tsx, api.ts, messages.ts}` | 이름·경로·진행률·필터·카드·아바타 |
| `src/server/u3-hierarchy-people/`(경로·계산), `src/shared/contracts/`(C29 타입) | `GET /intents/progress` |
| `src/web/u1-walking-skeleton/{IntentDetailHeader.tsx, format.ts}` | 진행률·형식 |
| `src/web/u4-decisions-time/{feed/DecisionFeed.tsx, graph/GraphParts.tsx, DecisionSearchPage.tsx, slots/NumberSlots.tsx, SummaryTab.tsx, format.ts}` | 배지·아바타·시각·카드 |
| `src/web/u5-cost/{ShareBars.tsx, CostPage.tsx, slots/CostSlots.tsx}` | 막대 색·카드 |
| `src/web/u8-reports-analytics/SummaryTab.tsx` | 카드 |
| 라우트 등록(`src/web/u*/register.ts`) | titleKey(필요한 곳만) |

## 7. 바뀌는 기존 시험 (기대값만, 확인 수 유지)

| 시험 | 바뀜 | 이유 |
|---|---|---|
| 언어·테마·다시 읽기를 누르는 끝-끝 8개 파일과 U2 화면 시험 둘 | 메뉴를 여는 단계 더함, 같은 testid | BR99.1 |
| `ingestion.spec.ts`의 Tab으로 테마까지 가는 시험 | Tab 대상이 [⚙ 설정] → 메뉴 | BR99.1 |
| 시작 시각 글자를 보는 시험(U1·U3 목록) | 상대 시간 글자, 절대 시각은 툴팁 | BR101.2 |
| 현재 단계 "—"를 보는 완료 줄 시험 | "✓ 완료 · 끝난 단계 n / m" | BR101.1 |
| 이름 링크 주소를 보는 U3 시험 | `/intents/:key` | BR100.1 |
| 필터 칸이 보인다고 가정하는 U3 시험 | 펼친 뒤 고름(걸린 필터 있으면 그대로) | BR100.2 |
| 사이드바 링크 수(U7 역할 시험) | 머리 링크 하나 빠짐(시험이 자기 첫 수와 비교 — 그대로 통과 예상) | BR99.4 |
| 피드 줄 머리·카드 마크업을 보는 U4·U5·U8 시험 | 배지·카드 구조 | BR102.1, BR103.1 |
| `tests/u10-visual-kit/web/avatar-skeleton.test.tsx` | Avatar를 `role=img`가 아니라 이름 글자로 찾음, Skeleton은 Spinner가 아니라 자리 막대·aria-busy | BR104.1, BR103.2 |
| `tests/u10-visual-kit/web/hero-metric-card.test.tsx` | 같은 틀(MetricCard) 위 구조 | BR103.1 |
| `tests/u2-ingestion/web/first-run-i18n.test.tsx`(98~100행)·`top-bar.test.tsx` | `aria-pressed` 대신 메뉴 항목 `menuitemcheckbox`의 `aria-checked`(testid는 항목 `li`에, 상태는 안쪽 요소) | BR99.1 |
| U13 차트 시험·U4 `detail.test.tsx` 등 불러오는 중 Spinner를 보는 시험 | Skeleton(aria-busy) | BR103.2 |
| 탐색 화면 시험(`skeleton.spec.ts`, U1 탐색 단위 시험) | 상세 머리 진행률·시각 형식 | BR101.1, BR101.2 |

모든 줄은 단언 수를 유지하고 대상 요소·글자만 바뀐다. 정확한 목록은 코드 생성 계획에서 grep으로 확정한다. 시연 장면 선택자는 바뀌지 않아야 한다(BR106.1).

## 8. 진입 묶음

U13 뒤 진입 703,016B, 한도 709,610B(여유 약 6.5KB). 새 코드는 진입에 들어간다(앱 틀·목록 화면). Cloudscape `button-dropdown`·`expandable-section`은 이미 진입에 있어 더해지는 것은 U14 자기 코드·문구·CSS뿐이다(어림 2~4KB). 코드 생성 첫 단계에서 기준선을 재고, U14 증가분 상한을 5,000B(남은 여유 6,594B 안, 약 1.6KB를 다음 인텐트 몫으로 남김)로 둔다. 마지막 측정이 상한을 넘으면 RelativeTime 툴팁·FilterSection을 해당 화면 지연 묶음으로 옮기거나 새 문구를 화면 묶음 쪽 등록으로 옮긴다. 한도(`ENTRY_GZIP_LIMIT`)는 늘리지 않는다.
