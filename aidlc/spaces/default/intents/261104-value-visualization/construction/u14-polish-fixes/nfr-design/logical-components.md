# 논리 구성 요소 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/nfr-design/{performance-design.md, security-design.md}`, `construction/u14-polish-fixes/nfr-requirements/tech-stack-decisions.md`(NFR3.51·3.52, NFR8.51, NFR9.51·9.52, NFR10.52), `construction/u14-polish-fixes/functional-design/frontend-components.md` 1·6·7절, `inception/contract-design/contract-summary.md`(C25, C29), `vitest.config.ts`(PATH_TARGETS 17줄), `eslint.config.js`.

## 1. 조각과 실패 범위

| 조각 | 위치 | 실패가 미치는 범위 | 장치 |
|---|---|---|---|
| 진행률 셈·경로 | `src/server/u3-hierarchy-people/{directory/progress.ts(새, 순수), routes.ts}`, `src/shared/contracts/`(C29 타입·REQUIRED_FIELDS) | 목록·상세의 진행률 숫자 | 계산·경로·규모 시험, progress.ts 95% |
| 앱 틀 | `src/web/app-shell/{title.ts(새, 순수), document-title.tsx(새), now.tsx(새), ShellLayout.tsx, registry.ts, App.tsx, messages.ts, top-bar.css}` | 위 표시줄 순서, 사이드바, 문서 제목, 상대 시간 틱 | 단위·화면 시험, title.ts 95% |
| 공용 부품 | `src/web/app-shell/visual/{MetricCard.tsx(새), RelativeTime.tsx(새), Avatar.tsx, Skeleton.tsx, HeroMetricCard.tsx, visual-kit.css, index.ts}` | 모든 숫자 카드·시각·아바타·불러오는 중 | 부품 시험, axe |
| 설정 메뉴 | `src/web/u2-ingestion/{TopBar.tsx, messages.ts}` | 위 표시줄 설정 | 화면·끝-끝 |
| 인텐트 목록 | `src/web/u3-hierarchy-people/{list-model.ts(새, 순수), IntentTable.tsx, IntentListPage.tsx, api.ts, messages.ts}` | 목록 이름·경로·필터·진행률·시각 | 화면 시험, list-model.ts 95% |
| 상세 머리 | `src/web/u1-walking-skeleton/{IntentDetailHeader.tsx, format.ts}`(인텐트 상세·탐색 둘에서 씀) | 머리 진행률·시각 | 화면 시험 |
| 카드 적용 | `src/web/u3-hierarchy-people/Dashboard.tsx`, `src/web/u4-decisions-time/{SummaryTab.tsx, slots/NumberSlots.tsx}`, `src/web/u5-cost/{CostPage.tsx, slots/CostSlots.tsx}`, `src/web/u8-reports-analytics/SummaryTab.tsx` | 각 숫자 칸 | 지난 시험(값 그대로) |
| 배지·아바타 적용 | `src/web/u4-decisions-time/{feed/DecisionFeed.tsx, graph/GraphParts.tsx, DecisionSearchPage.tsx, slots/NumberSlots.tsx}`, `src/web/u3-hierarchy-people/PeoplePage.tsx` | 피드·그래프 상세·검색·사람 화면 | 화면 시험, axe |
| 막대 색 | `src/web/u5-cost/ShareBars.tsx`(+ donut-slices의 번호 규칙 공유) | 비용 비중 막대 | 화면 시험 |
| 파비콘 | `src/web/{favicon.svg(새), index.html}` | 브라우저 탭 아이콘·첫 화면 콘솔 | 단위·끝-끝 |

## 2. 시험 설정 (NFR9.51, NFR9.52)

- server 프로젝트 include에 `tests/u14-polish-fixes/server/**/*.test.ts`·`tests/u14-polish-fixes/web/**/*.test.ts`, web 프로젝트 include에 `tests/u14-polish-fixes/web/**/*.test.tsx`.
- `PATH_TARGETS` 새 세 줄 95%·소유자 [u14-polish-fixes]: `src/server/u3-hierarchy-people/directory/progress.ts`, `src/web/app-shell/title.ts`, `src/web/u3-hierarchy-people/list-model.ts`.
- 바뀌는 기존 단언: `tests/u10-visual-kit/server/vitest-config.test.ts` 전체 기준 수 17 → 20(이유: U14 세 줄), `pathTargets(['u14-polish-fixes'])`가 세 줄을 내는지 확인 줄 더함.
- 끝-끝 새 spec `tests/e2e/u14-polish-fixes/polish.spec.ts`.

## 3. 공유 자원

| 자원 | 같이 쓰는 단위 | 규칙 |
|---|---|---|
| 앱 틀 등록(`registry.ts`) | 모든 화면 단위 | 선택 필드 `topBarOrder`·`titleKey`만 더함, 없으면 지난 동작 |
| `visual/`(C25) | U9·U11·U12·U13 | Avatar·Skeleton props 그대로, MetricCard·RelativeTime 더함(계약 요약에 기록) |
| 진입 묶음 여유 | 다음 인텐트 | U14 상한 5,000B, 남는 약 1.6KB |
| 새 실행 의존 | — | 0개 |

## 4. 접근성·언어 (NFR3.51, NFR3.52, NFR8.51)

- 설정 메뉴: ButtonDropdown(checkbox 항목, expandToViewport), 닫힘 뒤 포커스 [⚙ 설정].
- RelativeTime 툴팁: 포커스·마우스로 열림, Esc 닫힘(포커스 남음), 포인터가 툴팁 위면 유지, `aria-describedby`. 피드 줄 머리 안에서는 focusable false(숨긴 절대 시각, 본문 첫 줄).
- Avatar 원 aria-hidden + 이름 글자, 미확인 점선 + "미확인". Skeleton role status·aria-busy·숨긴 busyLabel·움직임 줄이기.
- 새 문구 ko·en(설정, 필터 수, 진행률, 화면 이름, 미확인, busyLabel). 보이는 시각만 브라우저 시간대.
- 끝-끝 axe(모든 등급, 라이트·다크): 설정 메뉴 열림, 필터 접힘·펼침, 목록 진행률·툴팁, 피드 배지·아바타, 사람 화면, 스켈레톤(늦은 응답 대역), 비용 막대.
