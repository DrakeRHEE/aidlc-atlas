# 기능 명세 — U39 u39-screens-shell-dashboard

> 입력:
> - `inception/units-generation/unit-of-work.md`(U39), `unit-of-work-story-map.md`
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US9.1·US9.2**(AC9.1.1~AC9.1.5, AC9.2.1~AC9.2.6)다
> - `inception/requirements-analysis/requirements.md`(FR6.1의 상단 표시줄·샘플 안내, FR9.1, FR9.2), `inception/refined-mockups/mockups.md`(0.2~0.4, 1·2절), 스타일 가이드 `knowledge/documents/intent-briefs/2026-11-12-style-guide.md`(4장 "상단 표시줄·배너"·"대시보드" 줄)
> - `functional-design-questions.md`(Q1~Q3 모두 A), `rules.md`(BR391~BR396), `frontend-components.md`
> - 지금 코드 조사(3절)

## 1. 범위

- 상단 표시줄: 1024px 미만 접힘, 900px 이상 한 줄, 한 단위의 여러 항목 등록, 쓰지 않는 CSS 정리(US9.1).
- 샘플 안내: 꽉 찬 파란 줄을 없애고, "샘플" 옆 정보 아이콘과 처음 한 번 닫을 수 있는 `Alert`로 바꾼다. README도 고친다(US9.1).
- 대시보드: 리드 → 히어로 → 자세한 숫자 → [최근 의사결정 8 | 감사 가능성 4] → [조직 목록 8 | 절감 추정 4] 재배치, 요약 줄 없앰, 히어로 "표로 보기" 바꿈, 최근 의사결정 한 줄 구조, 절감 추정 금액 크기·배지(US9.2).
- 이 단위가 만들지 않는 것:
  - 히어로 카드 안 규격과 델타 칩(U38에서 끝남)
  - 조직 브리핑 요약(U44)과 팀 상황 줄(U43)의 내용. 이 단위는 순서만 비워 둔다.
  - 다른 화면의 페이지 틀(U40~U42)

## 2. 요청서·목업과 다른 점

- **"자세한 숫자 (9)"를 히어로 표에 합치지 않는다(Q2 A).** 목업은 합친다고 했지만 범위는 FD에 맡겼다. 히어로 표는 네 지표의 주별 값이라 기간 값이 아닌 숫자 9개와 모양이 맞지 않는다. 그래서 히어로 바로 아래로 옮기고 접힌 채로 둔다.
- **히어로 "표로 보기"는 카드 아래 줄 오른쪽에 있다.** 목업 0.3은 "컨테이너 머리 오른쪽"이라고 했지만 히어로에는 눈에 보이는 머리가 없다(BR394.1). 대시보드 목업 2절의 그림도 카드 아래 오른쪽이다.
- **좁은 표시줄에서 "전환 중…"과 "전환 실패 [다시 시도]"는 표시줄에 남는다.** 목업 1절은 스위치를 메뉴로 옮긴다고만 했다. 결과 표시는 잠깐만 보이고, 메뉴 안에 두면 사람이 결과를 못 본다.
- **한 줄 보장의 아래 끝은 900px이다.** 목업 1절은 "어느 폭에서도"라고 했지만, 스타일 가이드 SG-15와 AC9.1.2의 기준은 900px이다. 영어·전환 실패·읽지 못한 기록이 함께 보이는 가장 긴 조합의 폭 어림(4.1절 표)으로 보면 768px에서는 넘친다. 900px 미만은 이 앱의 대상이 아니다(데스크톱 로컬 앱).
- **좁은 메뉴의 데이터 모드는 체크 항목 하나다.** 목업 1절은 "(o) 샘플 ( ) 실제" 라디오 두 칸이었다. Cloudscape ButtonDropdown은 라디오 묶음을 받지 않아서, 지금 스위치와 같은 뜻의 체크 항목 "실제 데이터" 하나로 쓴다. 목업의 [설정] 옆 개수 칩은 그대로다.
- **대시보드의 최근 의사결정에는 접힌 묶음이 없다.** 목업 2절 그림에는 "(A 승인) x3"이 있지만, 묶어 접기는 의사결정 피드(U40) 규격이고 대시보드 목록은 다섯 줄뿐이다.
- **오른쪽 열 ListSlot 하나를 두 자리로 나눈다.** 지금 `dashboard.right-column`(감사 가능성 → 절감 추정)과 조직 목록이 오른쪽 열 하나였다. 새 배치는 두 칸이 서로 다른 줄에 있어 자리를 `dashboard.assurance`·`dashboard.savings`로 나눈다.
- **두 줄이 나란히 서는 폭은 912px부터다.** FR9.2·목업에는 폭이 없고, 지금 ColumnLayout은 900px부터 나란했다. Cloudscape Grid의 경계가 정해진 값(s = 912px)이라 12px 차이가 난다.
- **두 칸을 같은 높이로 늘이지 않는다.** 높이를 맞추려면 U4·U10 자리의 감싸는 요소와 조직 목록 Table(Table에는 fitHeight가 없음)을 고쳐야 한다. AC9.2.3은 높이 차이 50% 이하만 요구하므로, 두 칸은 위쪽 끝만 맞추고 늘이지 않는다.
- **요약 줄의 숫자 셋은 첫 화면에서 빠진다(Q3 A의 결과).** 팀·진행 중·미분류 수는 리드 문장에도 조직 목록에도 없다. 이 셋은 접힌 "자세한 숫자 (9)" 카드에 그대로 있다. 질문할 때의 추천 이유("조직 목록이 보여 준다")는 조직·프로젝트·인텐트 수에만 맞았다. 이 결과는 요청자에게 알린다.
- **U39 경계에 web-u2와 web-u4(대시보드 최근 의사결정 부품 하나)가 더해진다.** `unit-of-work.md`의 U39 경계에는 둘이 없었다. 상단 표시줄 접힘은 U2의 스위치·메뉴를 고쳐야 하고, SG-38 한 줄 구조는 U4 `RecentDecisions`를 고쳐야 한다(AC9.2.5). U40은 인텐트 상세 쪽 U4만 고친다. `unit-of-work.md`에 변경 메모를 남긴다.

## 3. 지금 코드 (조사 결과)

| 대상 | 지금 | 위치 |
|---|---|---|
| 상단 표시줄 | 자체 `<header id="atlas-top-bar">`(Cloudscape TopNavigation 아님). 앱 이름 링크 + `top-bar-slots`(항목은 `topBarOrder`로 정렬, 기본 50) | `app-shell/ShellLayout.tsx:252-283`, `top-bar.css` |
| 항목 순서 | 10 검색(U3, 폭 320px 고정) → 15 데이터 모드 글자(셸, "데이터: 샘플") → 20 U2 조작(스위치, 전환 중·실패, [설정] 메뉴, "읽지 못한 기록 N개") → 30 [▶ 시연 시작](U7) | `u3/register.ts`, `ShellLayout.tsx:23`, `u2-ingestion/TopBar.tsx:101-167`, `u7-demo/TopBarControls.tsx` |
| 설정 메뉴 | ButtonDropdown: 언어(한국어·English), 테마(다크), 기록([다시 읽기], 마지막 읽기 시각) | `TopBar.tsx:184-257` |
| 줄바꿈 | 미디어 질의 없음. `.u2-top`만 `flex-wrap: wrap` | `u2.css:5-10` |
| 폭 판단 선례 | `initialNavigationOpen()` — `matchMedia('(min-width: 1600px)')`, 없거나 오류면 열림 | `ShellLayout.tsx:209-222` |
| 샘플 안내 | U7 `useSampleNotice`가 `useNotices`로 Flashbar 항목(`u7-sample-self`, info)을 낸다. 닫을 수 없다 | `u7-demo/SampleNotice.tsx:11-27`, `ShellLayout.tsx:53-109, 311-317` |
| 닫은 기록 선례 | localStorage `atlas.onboarding.dismissed`, `readDismissed`·`writeDismissed`(저장소 주입, 예외 삼킴) | `u3-hierarchy-people/onboarding.ts:6-7, 44-68` |
| 대시보드 | PageHeader → 리드(U10 `dashboard.lead`) → 특이점 개수(U11 `dashboard.lead-anomalies`) → 첫 실행 카드 → 히어로(U8 `dashboard.hero`) → 요약 줄 → 두 열 ColumnLayout(왼쪽 U4 `dashboard.recentDecisions`, 오른쪽 U10 ListSlot `dashboard.right-column`[감사 가능성, 절감 추정] + 조직 목록) → 자세한 숫자(접힘, 9장) | `u3-hierarchy-people/Dashboard.tsx:108-159` |
| 히어로 | 날 `h2` "핵심 지표" + 기간 줄 → 카드 4장(ColumnLayout 4) → ExpandableSection "표로 보기"(주별 표) | `u8-reports-analytics/HeroSlot.tsx:190-305` |
| 최근 의사결정 | 5줄, "시각 · 사람 · [배지(링크)] · 단계 (단위) · 인텐트" 한 글줄 | `u4-decisions-time/slots/NumberSlots.tsx:98-131` |
| 절감 추정 | 금액 `Box fontSize="display-l"`(42px), Cloudscape `Badge` "추정" | `u10-value-insights/SavingsCard.tsx:63-65` |
| U38 부품 | `TableViewToggle`(inline-link, aria-controls, 알림 한 줄), `TintedBadge` | `app-shell/visual/` |
| 경계 | U7 밖의 웹 코드는 U7을 가져오지 못한다. U3은 U8·U10·U11을 가져오지 못해 자리(slot)로 받는다 | `eslint.config.js` |
| 시험 | 상단 표시줄 순서(U14), 설정 메뉴(U14·U21), 900px 시연 단추 한 줄(U21 e2e), 샘플 안내 글(U7), 대시보드 순서(U12·U18·U24), 1280px 나란함·1440px 폭(U24 e2e), 3초 첫 표시(U3 e2e) | `tests/` (NFR Design·코드 계획이 단언 수를 센다) |
| e2e 서버 | 두 서버 모두 `ATLAS_DEMO_SELF=off`라 e2e에는 샘플 안내가 보이지 않는다 | `playwright.config.ts` |

## 4. 화면

### 4.1 상단 표시줄

```
1024px 이상(넓은 모양 — 지금과 같음 + (i))
| AIDLC Atlas | [검색 ........] | 데이터: 샘플 (i) | [실제 데이터 ○] | [설정 v] | 읽지 못한 기록 2개 | [▶ 시연 시작] |

1024px 미만(좁은 모양, 900px까지 한 줄)
| AIDLC Atlas | [검색 ....] | 샘플 (i) | [설정 (2) v] | [▶ 시연 시작] |
                                   | 데이터                 |
                                   |  [✓] 실제 데이터       |
                                   | 언어 · 테마            |
                                   | 기록                   |
                                   |  읽지 못한 기록 2개 >  |
                                   |  다시 읽기             |
```

<!-- Text fallback: 1024px 이상에서는 앱 이름, 검색, "데이터: 샘플"과 정보 아이콘, 실제 데이터 스위치, 설정 메뉴, 읽지 못한 기록 개수, 시연 시작 단추가 한 줄이다. 1024px 미만에서는 앱 이름, 줄어든 검색, "샘플"과 정보 아이콘, 개수가 붙은 설정 메뉴, 시연 시작 단추가 한 줄이고, 설정 메뉴 안에 데이터 묶음의 "실제 데이터" 체크 항목과 기록 묶음의 "읽지 못한 기록 2개" 항목이 더해진다. -->

| 상태 | 넓은 모양 | 좁은 모양 |
|---|---|---|
| 샘플 모드, self 포함 | "데이터: 샘플" + (i) | "샘플" + (i) |
| 샘플 모드, self 없음 | "데이터: 샘플" | "샘플" |
| 실제 모드 | "데이터: 실제" | "실제" |
| 읽지 못한 기록 N > 0 | 표시줄에 "읽지 못한 기록 N개" | [설정] 단추에 N 배지, 메뉴에 항목 |
| 전환 중·실패 | 표시줄에 표시 | 표시줄에 표시(같음) |

폭 어림(영어, 가장 긴 조합, px — 코드 생성 첫 단계에서 실측으로 바꾼다):

| 항목 | 넓은 모양 1024px | 좁은 모양 900px |
|---|---|---|
| 좌우 여백 + 간격 | 48 + 16 + 12×7 = 148 | 48 + 16 + 12×5 = 124 |
| 제목 "AIDLC Atlas" | 95 | 95 |
| 검색(줄어든 뒤) | 120 | 120 |
| 모드 글자 + (i) | "Data: Sample" 105 + 24 | "Sample" 55 + 24 |
| 스위치 "Real data" | 95 | — |
| [Settings] (+ 배지) | 95 | 115 |
| "12 unreadable records"(줄임표 최소 4em) | 64 | — |
| "Switch failed"(줄임표 최소 4em) + [Try again] | 64 + 80 | 64 + 80 |
| [▶ Start walkthrough] | 150 | 150 |
| 합 | 1,040 (16px 넘침) | 827 (73px 남음) |

- 넓은 모양 1024px의 가장 긴 조합(영어 + 읽지 못한 기록 + 전환 실패)은 검색 상자가 최소 120px이고 두 글자가 4em까지 줄어도 어림 16px이 넘친다. 그래서 이 조합에서는 전환 실패가 보이는 동안만 넓은 모양의 "읽지 못한 기록" 글자를 숨긴다(64px). 그동안에는 [설정] 단추에 좁은 모양과 같은 개수 배지와 이름(BR391.3)을 붙여 개수를 계속 보인다. 배지는 글자보다 좁다(약 24px). 실측이 어림과 다르면 NFR Design이 이 규칙을 그대로 둘지 정한다.

### 4.2 샘플 안내

```
| 상단 표시줄 ... 샘플 (i) ...                                    |
+------------------------------------------------------------------+
| 대시보드 > ...                                                   |
| [i] 샘플 모드에는 이 앱 저장소의 실제 작업 기록도 보입니다.   [x] |
|     상단 표시줄의 정보 아이콘으로 다시 볼 수 있습니다.           |
| 조직 대시보드                                             (h1)   |
```

<!-- Text fallback: 처음 한 번은 본문 맨 위, 페이지 제목 위에 닫기 단추가 있는 정보 Alert가 보인다. 글은 지금 안내 글과 "상단 표시줄의 정보 아이콘으로 다시 볼 수 있습니다."다. 닫으면 브라우저 저장소에 기록하고 다시 보이지 않는다. 안내는 상단 표시줄 "샘플" 옆 정보 아이콘으로 언제든 연다. -->

- Alert는 셸이 `content` 안 맨 위에 그린다(BR392.4). AppLayout의 `notifications` 칸은 이동 경로보다 위라서 쓰지 않는다. 그래서 이동 경로 아래, 페이지 머리 위다.

### 4.3 대시보드 (1440px, 샘플 모드)

```
| 조직 대시보드                                                        (h1) |
| 한 줄 설명                                                                |
| 최근 8주: 1명 · 인텐트 6건 완료 · …                         (리드, U10)  |
| 조직 특이점 5건 · 팀 목록 보기                                (U11)      |
| [첫 실행 안내 — 있을 때만]                                               |
| +------+ +------+ +------+ +------+                         (히어로, U8)  |
| | 카드 | | 카드 | | 카드 | | 카드 |                                       |
| +------+ +------+ +------+ +------+                                       |
| 최근 8주 · 직전 8주 대비 (small)                         [표로 보기]      |
| ▸ 자세한 숫자 (9)                                       (접힘, U3)       |
| +-- 최근 의사결정 (8) -------------------+ +-- 감사 가능성 (4) --+         |
| | (A 승인) 사람 1  requirements · 인텐트  10:40 | 결정 추적률 100% |       |
| +----------------------------------------+ +---------------------+         |
| +-- 조직 목록 (2)          조직 탐색 → --+ +-- 절감 추정 (4) ---+         |
| | 조직 | 프로젝트 | 인텐트                | | $41,200 (추정)     |         |
| +----------------------------------------+ +---------------------+         |
| (팀 상황 줄 — U43이 더함)                                                |
```

<!-- Text fallback: 1440px 대시보드는 위에서부터 제목과 한 줄 설명, 리드 문장, 특이점 개수, 첫 실행 안내(있을 때), 히어로 카드 4장, 카드 아래의 기간 글자와 표로 보기 단추, 접힌 자세한 숫자, 그리고 8:4 두 줄(최근 의사결정과 감사 가능성, 조직 목록과 절감 추정) 순서다. 조직 목록 머리 오른쪽에 조직 탐색 링크가 있다. 팀 상황 줄은 U43이 그 아래에 더한다. -->

- 대시보드 본문 폭 912px 미만이면 두 줄의 칸이 위아래로 쌓인다(BR393.4).
- 히어로 "표로 보기"를 누르면 카드 4장 자리에 주별 표가 그려진다. 단추 글자는 U38 `TableViewToggle`의 문구 규칙을 따른다.

### 4.4 시연 장면 1 (BR393.2)

| 키 | ko | en |
|---|---|---|
| `u7.scene.1.title` | 조직 전체를 한눈에 (그대로) | The whole organization at a glance (그대로) |
| `u7.scene.1.highlight` | 조직 목록 | organization list |
| `u7.scene.1.notes` | 대시보드의 조직 목록은 조직마다 프로젝트와 인텐트 수를 보여 줍니다. 조직 전체가 AI-DLC를 어디까지 쓰는지 숫자로 먼저 봅니다. | The organization list on the dashboard shows the project and intent counts of each organization. Start with how far the organization uses AI-DLC. |

- 선택자는 `[data-testid="dashboard-org-table"]`다. 장면 순서·행동(`trace`, `none`)·경로는 그대로다.

## 5. 시연·시험에 주는 영향

**대시보드 준비 신호를 바꾼다.** 요약 줄(`dashboard-summary-line`)은 여러 시험에서 "대시보드가 떴다"는 신호로 쓰였다. 새 신호는 조직 목록 `dashboard-org-table`이다. 둘 다 같은 `/dashboard` 응답으로 그려지고, 자리를 거치지 않으며, 리드가 실패해도 그려진다. 아래 표의 파일은 이 신호만 바꾸고 단언 수는 그대로다.

| 대상 | 파일 | 바뀜 |
|---|---|---|
| 준비 신호(`dashboard-summary-line` → `dashboard-org-table`) | e2e: `u3-hierarchy-people/hierarchy.spec.ts`, `u5-cost/cost.spec.ts`, `u6-governance/governance.spec.ts`, `u8-reports-analytics/reports.spec.ts`, `u13-cost-report-charts/charts.spec.ts`, `u14-polish-fixes/polish.spec.ts`, `u21-polish-spread/spread-polish.spec.ts`, `u37-style-foundation/spacing.spec.ts`, `u46-empty-states/empty-states.spec.ts`. 화면: `tests/u5-cost/web/slots.test.tsx`, `tests/u19-explorer-master-detail/web/guide-running.test.tsx` | 기다리는 선택자만 바꾼다 |
| 요약 줄 내용 단언(`dashboard-summary-counts` 글자, "조직 탐색 →" 링크) | `tests/u3-hierarchy-people/web/dashboard.test.tsx`, `tests/u18-metric-cards-dashboard/web/dashboard.test.tsx`, e2e `u18-metric-cards-dashboard/dashboard.spec.ts` | 숫자 단언은 "자세한 숫자" 카드의 같은 숫자(조직·프로젝트·스페이스·인텐트·진행 중·미배정)로 옮긴다. 링크 단언은 조직 목록 머리의 링크로 옮긴다 |
| 대시보드 순서 | `tests/u12-dashboard-hero/web/dashboard-layout.test.tsx`, `tests/u24-value-dashboard/web/dashboard-layout.test.tsx`, e2e `u24-value-dashboard/value-dashboard.spec.ts` | 새 순서(BR393.1)와 두 자리 id로 기대값을 바꾼다. "1280px에서 오른쪽 열이 옆"은 줄 1의 감사 가능성 칸이 최근 의사결정 옆인지로 옮긴다 |
| "1600×1000에서 히어로와 요약 줄이 스크롤 없이 보임" | e2e `u18-metric-cards-dashboard/dashboard.spec.ts:139-183` | 요약 줄 대신 기간 줄·표로 보기 줄(`hero-period`)로 옮긴다 |
| 시연 장면 1 | `tests/u7-demo/web/{highlight,role}.test.tsx`, e2e `u7-demo/demo.spec.ts`(장면 표, 48행 근처) | 선택자 `dashboard-org-table`, 새 강조 이름·말(4.4절) |
| 히어로 표 | `tests/u12-dashboard-hero/web/hero-slot.test.tsx`(97행 근처), e2e `u12-dashboard-hero/dashboard-hero.spec.ts`(175·239행 근처) | "펼치면 포커스가 표 제목으로" → "포커스가 단추에 남고 알림 한 줄이 한 번, 표 제목이 보임"(BR394.2). 열·값 단언은 그대로 |
| 최근 의사결정 링크 | `tests/u4-decisions-time/web/search-slots.test.tsx`, `tests/u14-polish-fixes/web/kind-badge.test.tsx`(U14 BR102.1 — 배지 전체 이름이 링크 글자) | 링크 이름이 "단계 (단위)"로 바뀐다. 배지 이름 단언은 링크 밖의 배지로 옮긴다 |
| 상단 표시줄 순서 | `tests/u14-polish-fixes/web/app-shell.test.tsx:73-100` | U7 정보 아이콘(16)이 데이터 모드 뒤에 더해진다(샘플 + self일 때만). `topBarItems` 정렬 단언을 더한다 |
| 샘플 안내 | `tests/u7-demo/web/sample-notice.test.tsx`, e2e `u7-demo/demo.spec.ts:187-194` | Flashbar가 아니라 inline Alert와 아이콘이다. 글은 그대로이고 한 문장이 더해진다 |
| 설정 메뉴 | `tests/u14-polish-fixes/web/settings-menu.test.tsx`, `tests/u21-polish-spread/web/settings-last-read.test.tsx`, e2e `u14-polish-fixes/polish.spec.ts:129-152` | 넓은 모양은 그대로다. 좁은 모양 단언을 더한다 |
| 그대로 녹색이어야 하는 것 | e2e `u21-polish-spread/spread-polish.spec.ts:123-136`(900px 시연 단추 한 줄), `u3-hierarchy-people/hierarchy.spec.ts`(3초 첫 표시), `u38-shared-components/shared-components.spec.ts`(히어로 136px), `u24-value-dashboard/value-dashboard.spec.ts:121-141`(1440px 폭) | — |

기존 시험의 기대값이 바뀌면 이유를 코드 요약에 남기고 기대값만 고친다. 단언 수는 줄이지 않는다(팀 관행). 코드 계획 첫 단계가 위 파일의 단언 수를 센다. 표 밖에서 바뀌는 시험이 나오면 먼저 세고 표에 더한다.

## 6. 시험 범위 (뒤 단계로 넘김)

| 대상 | 시험 | 스토리 |
|---|---|---|
| 폭 훅: 넓음·좁음·바뀜·matchMedia 없음 | 화면 | AC9.1.3 |
| 좁은 표시줄: 빠진 항목, 메뉴 항목 순서·체크·저장 호출·href·[설정] 이름과 배지 | 화면 | AC9.1.3 |
| 한 줄: 900·1023·1024·1440px × ko·en × 샘플·실제 × 읽지 못한 기록 있음·없음, 그리고 900·1024px × en × 전환 실패 + 읽지 못한 기록(`page.route` 가짜 응답) | e2e | AC9.1.1·9.1.2 |
| 키보드로 좁은 메뉴의 두 항목에 닿음 | e2e | AC9.1.3 |
| 정보 아이콘·Popover, inline Alert 처음 보임·닫음·저장·저장 실패, Flashbar에 없음 | 화면, e2e(`/demo/featured` 가짜 응답으로 self 포함) | AC9.1.4 |
| README 문구 | 문서 확인 | AC9.1.5 |
| 대시보드 DOM 순서, 요약 줄 없음, 조직 탐색 링크 위치, 자세한 숫자 위치·접힘, 자리 id 둘 | 화면 | AC9.2.1·9.2.2 |
| 1440px 세로 순서, 8:4 폭 비, 본문 911px 이하 쌓임·912px 이상 나란함, 줄마다 칸 높이 차이 ≤ 50%, 컨테이너 간격 ≥ 20px | e2e | AC9.2.2·9.2.3 |
| 절감 금액 metric·배지 엷음, 금액 < 히어로 숫자 | 화면, e2e | AC9.2.4 |
| 최근 의사결정 한 줄 구조·배지 무게·굵기 없음 | 화면 | AC9.2.5 |
| 히어로 카드 4장·값 그대로, 제목 시각 숨김, 표로 보기 전환 | 화면(기존 시험 이전) | AC9.2.1·9.2.6 |
| axe 0건(라이트·다크): 넓은·좁은 표시줄, 메뉴 열림, Alert, 대시보드 | e2e | (팀 관행) |
| 캡처 전/후(1440·900, 라이트·다크) | Build and Test | AC9.1.1·9.2.1 |

## Assumptions & Open Questions

- [assumption] 좁은 메뉴의 "읽지 못한 기록 N개" 항목은 설정 화면으로 간다. 출처마다 읽기 상태가 그 화면에 있기 때문이다. 문제 목록만 따로 보이는 화면은 지금 없다.
- [assumption] [설정] 단추의 개수 배지는 엷은 배지(경고 의미)다. 사람이 볼 것이지만 바로 행동할 것은 아니어서 채움 배지(SG-22)가 아니다.
- [assumption] 히어로의 기간 줄은 눈에 보이게 남긴다. 델타 칩의 비교 기준("직전 8주 대비")을 알려 주는 유일한 글이기 때문이다. 다만 카드 아래로 내리고 small로 낮춘다.
- [assumption] 페이지 머리의 한 줄 설명은 남긴다(SG-13, 모든 페이지 같은 머리). 위계 단계는 "핵심 지표" 제목과 요약 줄을 빼서 줄인다.
- [assumption] 진입 묶음: 상단 표시줄(셸·U2·U7)과 대시보드(U3)·히어로(U8)·최근 의사결정(U4)은 모두 진입에 있다(eager 등록). 그래서 이 단위의 바뀜은 대부분 진입에 든다. 지금 Node 22 여유는 4,205B다. NFR 요구는 아래 목록으로 진입 몫을 정한다.
  - 느는 것: `topBarItems` 정렬, `useTopBarNarrow` 훅, 좁은 메뉴 항목·배지, U7 아이콘 단추와 Popover 사용, inline Alert와 닫은 기록, Grid 칸, 최근 의사결정 줄 구조, 새 문구 ko·en 약 7쌍
  - 주는 것: 요약 줄 부품과 그 문구 키, 히어로의 ExpandableSection 사용
  - 확인할 것: Popover·Grid가 진입에 이미 있는지(매니페스트). 없어서 크게 늘면 Popover 내용을 지연 청크로 뺀다.
- [assumption] e2e 두 서버는 `ATLAS_DEMO_SELF=off`다. 그래서 샘플 안내 e2e는 `/demo/featured`를 `page.route`로 self 포함 응답으로 바꿔 띄운다(U31 선례). self 포함 여부를 정하는 값이 그 응답에 있는지는 NFR Design이 코드로 확인한다. 다른 응답이면 그 응답을 바꾼다. 서버 설정은 바꾸지 않는다.

> 이 판은 자문 검토(NOT-READY, Major 7·Minor 8) 뒤에 고친 판이다(Guard Policy off). 고친 곳: 2절(900px, 체크 하나, 912px, 늘이지 않음, 요약 줄 숫자 셋, U39 경계), 4.1절 폭 어림, 4.2절 Alert 위치, 4.4절 시연 장면 1 문구, 5절 시험 이동 표, 6절 시험 폭, 가정의 진입 목록. 규칙은 rules.md의 BR391.3·391.4·391.6(새)·392.2~392.4·393.2·393.4·393.5·394.2·395.1이다.
