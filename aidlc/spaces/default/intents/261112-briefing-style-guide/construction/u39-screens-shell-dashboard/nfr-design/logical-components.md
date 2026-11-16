# 논리 구성 요소 — U39 u39-screens-shell-dashboard

> 입력: `nfr-design/{performance,security}-design.md`, `nfr-requirements/{performance,security}-requirements.md`, `tech-stack-decisions.md`(NFR4.391~NFR12.391), `functional-design/{functional-spec,rules,frontend-components}.md`(고친 판). 대조한 코드: `src/web/app-shell/{registry.ts,ShellLayout.tsx}`, `src/web/u2-ingestion/TopBar.tsx`, `src/web/u7-demo/{register.ts,SampleNotice.tsx,guide-state.tsx,scenes.ts,messages.ts}`, `src/web/u3-hierarchy-people/{Dashboard.tsx,DetailedNumbers.tsx,SummaryLine.tsx,slots.tsx}`, `src/web/u8-reports-analytics/HeroSlot.tsx`, `src/web/u4-decisions-time/slots/NumberSlots.tsx`, `src/web/u10-value-insights/{register.ts,boundary.tsx,SavingsCard.tsx}`, `vitest.config.ts`(PATH_TARGETS 67, web include 규칙), `playwright.config.ts`.

## 1. 구성 요소

| ID | 구성 요소 | 파일 | 책임 | 통제·요구 |
|---|---|---|---|---|
| LC1 | 상단 항목 목록 | `src/web/app-shell/top-bar-items.ts`(새, 순수), `registry.ts`(`topBarItems` 필드, `ShellNotice` 넓힘) | `topBarEntriesOf(registrations)` → 순서·등록 순서·배열 순서로 정렬한 `{ key, component }[]` | BR391.6, SC-5·SC-6, NFR9.391 |
| LC2 | 폭 훅 | `src/web/app-shell/use-top-bar-narrow.ts`(새) | `useSyncExternalStore` + `matchMedia('(max-width: 1023.98px)')`, 안전한 기본 false | BR391.1, NFR1.391 |
| LC3 | 셸 | `src/web/app-shell/ShellLayout.tsx`, `top-bar.css`, `messages.ts` | LC1 목록 그리기, 좁은 데이터 모드 글자, inline 알림을 `content` 맨 위 Alert로, 닫은 뒤 h1 포커스, 표시줄 줄바꿈 없음 | BR391.2·391.4, BR392.4, A-5~A-7 |
| LC4 | U2 상단 조작 | `src/web/u2-ingestion/TopBar.tsx`, `u2.css`, `messages.ts` | 좁은 모양 숨김·메뉴 "데이터"·"읽지 못한 기록" 항목, 개수 배지·이름, 넓은 모양 전환 실패 중 배지, 줄임표, 쓰지 않는 CSS 삭제 | BR391.2~391.5, SC-4 |
| LC5 | U3 검색 폭 | `src/web/u3-hierarchy-people/u3.css` | 320px → 최소 120px | BR391.4 |
| LC6 | U7 정보 단추 | `src/web/u7-demo/SampleInfoButton.tsx`(새), `register.ts`(`topBarItems` 순서 16), `u7.css`, `messages.ts` | Popover(custom, `dismissButton={false}`), 띠 토큰 날 단추 + Icon | BR392.2, SC-4, A-3·A-5 |
| LC7 | U7 샘플 안내 | `src/web/u7-demo/SampleNotice.tsx`, `sample-notice-storage.ts`(새), `guide-state.tsx`(`sampleNoticeDismissed`) | inline·dismissible 항목, 닫은 기록 읽기·쓰기, 메모리 닫힘 | BR392.1·392.3, SC-2 |
| LC8 | U7 시연 장면 1 | `src/web/u7-demo/scenes.ts`, `messages.ts` | 선택자 `dashboard-org-table`, 새 강조 이름·말 ko·en | BR393.2 |
| LC9 | U3 대시보드 | `src/web/u3-hierarchy-people/Dashboard.tsx`, `DetailedNumbers.tsx`, `slots.tsx`, `messages.ts`, `SummaryLine.tsx`(지움) | 새 순서, Grid 8/4(s 경계), 자리 둘, 조직 목록 머리 링크, 자세한 숫자 inline 펼침, 요약 줄 삭제 | BR393.1~393.6 |
| LC10 | U8 히어로 | `src/web/u8-reports-analytics/HeroSlot.tsx`, `messages.ts`(조건부 `hero-table/`) | h2 시각 숨김, 기간 줄 + `TableViewToggle` 줄, 카드 ↔ 주별 표 | BR394.1~394.3, performance-design.md 1절 |
| LC11 | U4 최근 의사결정 | `src/web/u4-decisions-time/slots/NumberSlots.tsx`, `u4.css` | 배지 → 사람 → 단계 링크 · 인텐트 → 시각, 두 줄까지 넘어감 | BR395.1·395.2 |
| LC12 | U10 자리·절감 카드 | `src/web/u10-value-insights/{register.ts,boundary.tsx,SavingsCard.tsx}` | NumberSlot 둘 `dashboard.assurance`·`dashboard.savings`, metric 금액, `TintedBadge` | BR393.4, BR396.1·396.2 |
| LC13 | 문서 | `README.md` | 샘플 안내 설명과 수동 확인 문구 | BR392.5 |
| LC14 | 설정 | `vitest.config.ts`(server·web include, PATH_TARGETS +2), 조건부 `vite.config.ts`·`scripts/check-bundle.mjs`(`hero-table`) | 시험 등록과 측정 | NFR9.391, NFR8.392 |
| LC16 | 첫 실행 안내 포커스 | `src/web/u3-hierarchy-people/OnboardingCard.tsx`, `src/web/u8-reports-analytics/HeroSlot.tsx`(`HERO_FOCUS_ID`) | 닫을 때 포커스를 보이는 히어로 section으로 | security-design.md A-4 |
| LC15 | 시험 | `tests/u39-screens-shell-dashboard/{server,web}/`, `tests/e2e/u39-screens-shell-dashboard/shell-dashboard.spec.ts`, 옮기는 기존 시험(functional-spec.md 5절) | 단위·화면·대비·e2e | 전부 |

```mermaid
flowchart LR
  REG["unit register.ts (topBar, topBarItems, useNotices)"] --> ITEMS["top-bar-items.ts (LC1, pure)"]
  ITEMS --> SHELL["ShellLayout (LC3)"]
  NARROW["useTopBarNarrow (LC2)"] --> SHELL
  NARROW --> U2["U2 TopBar (LC4)"]
  U7I["U7 SampleInfoButton (LC6)"] -->|topBarItems 16| REG
  U7N["U7 SampleNotice (LC7)"] -->|useNotices inline| REG
  SHELL -->|content top Alert| PAGE["page content"]
  PAGE --> DASH["U3 Dashboard (LC9)"]
  DASH -->|slots| HERO["U8 HeroSlot (LC10)"]
  DASH -->|slots| RECENT["U4 RecentDecisions (LC11)"]
  DASH -->|slots| U10["U10 assurance, savings (LC12)"]
```

<!-- Text fallback: 각 단위의 register.ts가 topBar, topBarItems, useNotices를 등록한다. 순수 top-bar-items.ts가 상단 항목을 한 목록으로 정렬하고 ShellLayout이 그린다. 폭 훅은 셸과 U2 상단 조작이 함께 쓴다. U7은 정보 단추를 topBarItems 16으로, 샘플 안내를 inline 알림으로 등록하고, 셸은 그 안내를 본문 맨 위 Alert로 그린다. 본문의 U3 대시보드는 자리로 U8 히어로, U4 최근 의사결정, U10 감사 가능성·절감 추정을 받는다. -->

## 2. 시험 배치와 커버리지 (NFR9.391, NFR9.392)

| 폴더 | 프로젝트 | 내용 |
|---|---|---|
| `tests/u39-screens-shell-dashboard/server/*.test.ts` | server | `top-bar-items.ts` 정렬(두 필드 섞임, 같은 순서, 배열 순서, 빈 목록), 띠 대비(A-3), 문구 쌍(새 7쌍, `{count}`만) |
| `tests/u39-screens-shell-dashboard/web/*.test.tsx` | web | 폭 훅(넓음·좁음·바뀜·없음·다시 그리기 횟수), 셸 표시줄·inline Alert·포커스·알림 역할, U2 좁은 메뉴·배지·이름·전환 실패 배지, U7 정보 단추·Popover·닫은 기록(읽기·쓰기 실패·화면 이동), 대시보드 순서·자리·링크·자세한 숫자, 히어로 전환·제목 숨김, 최근 의사결정 줄, 절감 카드 |
| `tests/e2e/u39-screens-shell-dashboard/shell-dashboard.spec.ts` | e2e(Chromium channel, 4781) | 폭 행렬(불러오기 8 + 실패 2), 키보드(A-2), axe 5묶음 × 두 테마, 대시보드 배치(1440 순서·8:4·912 경계·높이 차이·간격), 샘플 안내(닫고 화면 이동·새로 고침), 시연 장면 1 강조 |

- web 프로젝트 include는 `*.test.tsx`다. 문구 쌍 시험은 server 쪽 `.test.ts`에 둔다(U33 편차 11의 반대 방향, include 규칙대로).
- PATH_TARGETS에 두 줄을 더한다(67 → 69). 소유는 둘 다 `u39-screens-shell-dashboard`이고, 이 단위의 시험만으로 각 파일 전체를 덮는다(팀 소유 규칙).
  - `src/web/app-shell/top-bar-items.ts`: server 프로젝트 시험으로 덮는다(DOM 없음).
  - `src/web/u7-demo/sample-notice-storage.ts`: 같은 모양의 U3 `onboarding.ts`가 이미 95% 목표다(소유 U12). 저장소 읽기·쓰기 실패 분기가 핵심이라 경로 목표에 넣는다(검토 Major). 주입한 가짜 저장소로 server 프로젝트에서 덮는다.
  - `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값을 고친다.
- 기존 시험 이동은 functional-spec.md 5절 표다. 코드 계획 첫 단계가 파일마다 `expect(` 수를 센다.

## 3. 기능 설계와 다른 점 (NFR Design에서 정함)

- [설정] 개수 배지는 띠 토큰으로 그린다. `TintedBadge`를 쓰지 않는다(security-design.md 4절).
- 정렬 함수는 새 순수 파일 `top-bar-items.ts`이고, 저장소 함수는 `sample-notice-storage.ts`다. 둘 다 경로 목표에 넣는다(67 → 69). NFR9.391의 "67 → 68"을 고친다.
- 첫 실행 안내 카드의 포커스 대상을 숨긴 히어로 `h2`에서 보이는 히어로 section으로 옮긴다(security-design.md A-4). U3 `OnboardingCard.tsx`도 고친다.
- e2e는 언어·테마·데이터 모드를 모두 `page.route`로 다뤄 서버 설정을 바꾸지 않는다(performance-design.md 4절).
- 히어로 주별 표의 지연 청크는 진입이 목표를 넘을 때만 만든다(performance-design.md 1절).
- `inline` 알림은 `info`만 받는다(SC-6).
- 폭 훅은 `useSyncExternalStore`로 구독한다(performance-design.md 3절).
