# 화면 부품 — U12 대시보드 핵심 지표 영역

> 입력: `functional-spec.md`, `rules.md`(BR89.1~BR89.4), `inception/refined-mockups/{mockups.md 1절, interaction-spec.md HeroMetricCard·OnboardingCard, accessibility-checklist.md}`, `inception/contract-design/contract-summary.md`(C19, C25, C26), 지금 코드 `src/web/u3-hierarchy-people/{Dashboard.tsx, slots.tsx}`, `src/web/u8-reports-analytics/{register.ts, api.ts}`, `src/web/u7-demo/{register.ts, TopBarControls.tsx, guide-state.tsx}`, `src/web/app-shell/visual/{HeroMetricCard.tsx, Sparkline.tsx}`.

## 1. 부품 계층

```
DashboardPage (U3, 바뀜)
├─ Header h1 "조직 대시보드"
├─ [기록 있음]
│  ├─ NumberSlot dashboard.hero ──► HeroSlot (U8 화면, 새)
│  │   ├─ HeroHeading h2 "핵심 지표" (tabindex -1) + 기간 줄
│  │   ├─ HeroMetricCard × 4 (U10 C25)
│  │   ├─ [표로 보기] ExpandableTable (HeroWeeksTable)
│  │   └─ [다시 시도] (error일 때)
│  ├─ OnboardingCard (U3, 새) — BR89.2 조건일 때
│  │   └─ NumberSlot dashboard.onboarding.demo ──► DemoStartButton (U7, 새)
│  ├─ Cards (지난 그대로)
│  ├─ NumberSlot dashboard.recentDecisions (지난 그대로)
│  └─ OrgTable (지난 그대로)
└─ [기록 없음] OnboardingCard (닫기 없음) — 지난 EmptyGuide 대신
```

## 2. props와 상태

| 부품 | props | 상태 |
|---|---|---|
| HeroSlot | SlotProps(keys 없음) | request(loading·ready·error), tableOpen |
| HeroWeeksTable | weeks, metrics | 없음 |
| OnboardingCard | `{ dataMode, sourceCount, intentCount, dismissible }` | dismissed(localStorage에서 첫 그리기 때 읽음) |
| DemoStartButton | SlotProps | 없음 — `useGuide().start` 호출(지난 상단 버튼과 같은 동작) |

- OnboardingCard는 보일지 판단을 순수 함수 `onboardingOf({ dataMode, sourceCount, intentCount, dismissed, empty })` → `{ show, buttons: ('settings'|'demo-mode'|'demo-start')[] , dismissible }`로 둔다(시험 대상).
- HeroSlot의 표시 글자는 순수 함수 `heroCardProps(metric, weeks, t, lang)` → HeroMetricCardProps로 만든다(BR89.3, 시험 대상).

## 3. 상호작용 흐름

| 동작 | 결과 | 포커스 |
|---|---|---|
| [표로 보기] | 표 펼침/접음, aria-expanded | 펼치면 표 제목 |
| [다시 시도] | 다시 요청, 카드 넷 loading | 그대로 |
| [닫기](안내) | 닫음 표시 쓰고 숨김 | "핵심 지표" 제목 |
| [출처 등록] | `/settings`로 이동 | 새 화면 |
| [샘플 모드 켜기] | 설정 저장 → 상태 다시 읽기 | 그대로 |
| [시연 시작] | 시연 안내 패널 열림(U7) | U7 규칙 |

키보드: 카드 안에는 Tab 정지가 없다. 영역 안 Tab 정지는 [표로 보기]와 (error일 때) [다시 시도]뿐이다. 안내 카드는 버튼마다 Tab 정지.

## 4. 검증·오류

- 응답의 모르는 kind는 그리지 않고, 모르는 emptyReason은 "알 수 없음"으로 그린다(계약 소유 규칙).
- metrics가 넷이 아니거나 points가 여덟이 아니면 error 상태(잘못된 응답)로 그린다.
- localStorage 읽기·쓰기 예외는 삼키고 "닫지 않음"으로 본다(BR89.2).

## 5. API 연결

| 부품 | 요청 | 계약 |
|---|---|---|
| HeroSlot | `GET /api/v1/metrics/hero`(U8 화면 `api.ts`에 `fetchHeroMetrics` 더함, api-client 10초) | C19 |
| DashboardPage | `GET /api/v1/dashboard`(지난 그대로) | 지난 U3 계약 |
| OnboardingCard | 없음 — 출처 수는 U2 상태(`useU2State().sources`), 모드는 `useShell().statusMeta` | — |

## 6. 이 단위가 바꾸는 다른 단위·공통 파일

| 파일 | 바뀜 |
|---|---|
| `src/web/u3-hierarchy-people/Dashboard.tsx` | 배치(BR89.1), EmptyGuide를 OnboardingCard로 |
| `src/web/u3-hierarchy-people/OnboardingCard.tsx` (새) | 안내 카드 |
| `src/web/u3-hierarchy-people/onboarding.ts` (새) | 안내 카드 판단 순수 함수 `onboardingOf`(경로 기준 95% 대상) |
| `src/web/u3-hierarchy-people/slots.tsx` | SLOT_OWNERS에 `'dashboard.onboarding.demo': 'u7-demo'` |
| `src/web/u3-hierarchy-people/messages.ts` | 안내 카드 문구 ko·en |
| `src/web/u8-reports-analytics/{HeroSlot.tsx(새), hero-format.ts(새), api.ts, messages.ts, register.ts}` | 핵심 지표 자리, `slots: { 'dashboard.hero': HeroSlot }` |
| `src/web/u7-demo/{slots/DemoStartButton.tsx(새), register.ts}` | `slots`에 `'dashboard.onboarding.demo'` |
| `src/server/u4-decisions-time/index.ts` | scopeRuns·scopeEvents(C20) |
| `src/server/u5-cost/index.ts` | weekly·hasCostEver(C20) |
| `src/server/u8-reports-analytics/{value-metrics/(새), routes.ts, register.ts}` | ValueMetrics, `/metrics/hero` |
| `src/shared/contracts/` | C19 응답 타입·`HERO_REQUIRED_FIELDS` |

## 7. 바뀌는 기존 시험 (기대값만, 확인 수 유지)

| 시험 | 바뀜 | 이유 |
|---|---|---|
| `tests/u3-hierarchy-people/web/dashboard.test.tsx` 빈 기록 안내 | `dashboard-empty*` testid 대신 안내 카드 testid, 실제 모드 [샘플 모드 켜기] 있음·샘플 모드 없음 확인은 그대로 | Q2 A: 기록 없음 안내를 안내 카드로 바꿈 |
| 대시보드 끝-끝(`tests/e2e/u3-hierarchy-people/*`) 카드 위치 | 지난 카드가 핵심 지표 아래로 — 선택자가 순서에 기대면 값만 고침 | FR2.4 |

정확한 목록은 코드 생성 계획에서 grep으로 확정한다.
