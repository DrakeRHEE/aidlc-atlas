# 단위 시험 안내 — u39-screens-shell-dashboard

## 러너·설정

지금 쓰는 Vitest(server·web)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다. 이 단위에는 perf 시험이 없다(화면 시간 한도는 기존 시험이 본다).

- 순수 파일 시험(`top-bar-items.ts`, `sample-notice-storage.ts`), 띠 대비 시험, 문구 쌍 시험은 **server 프로젝트**(node)의 `.test.ts`다.
- 화면 시험은 **web 프로젝트**(jsdom + Testing Library)의 `.test.tsx`다. web include는 `*.test.tsx`만 찾는다.
- 새 시험은 `tests/u39-screens-shell-dashboard/{server,web}/`에 둔다. e2e는 `tests/e2e/u39-screens-shell-dashboard/`에 둔다. `vitest.config.ts`에 include 두 줄을 더한다(계획 Step 1).
- 폭 훅 시험은 가짜 `matchMedia`(`{ matches, addEventListener('change'), removeEventListener }`)를 쓰고, 시험마다 훅의 모듈 변수를 시험 전용 초기화 함수로 비운다. 선례는 `tests/u21-polish-spread/web/shell-width.test.tsx`, `tests/u1-walking-skeleton/web/setup.ts`다.
- 저장소 시험은 가짜 저장소(`getItem`·`setItem`이 던지는 것 포함)를 주입한다. 실제 localStorage는 쓰지 않는다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u39-screens-shell-dashboard
npx vitest run --project web tests/u39-screens-shell-dashboard
npx playwright test tests/e2e/u39-screens-shell-dashboard
```

첫 시험을 쓰기 전에 앞의 두 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다(include 등록 확인). e2e는 `playwright.config.ts`의 첫 서버(4781)가 `npm run build`를 한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS 두 곳은 `src/web/app-shell/top-bar-items.ts`, `src/web/u7-demo/sample-notice-storage.ts`다.

```bash
npx vitest run --coverage tests/u39-screens-shell-dashboard
```

이 단위가 고치지만 다른 단위가 소유하는 경로(예: U3 `onboarding.ts`는 U12 소유)는 그 소유 단위 시험만으로 잰다.

```bash
npx vitest run --coverage tests/u12-dashboard-hero
```

각 경로가 95% 이상이어야 한다. 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u1-walking-skeleton tests/u3-hierarchy-people tests/u4-decisions-time tests/u5-cost tests/u7-demo tests/u12-dashboard-hero tests/u14-polish-fixes tests/u18-metric-cards-dashboard tests/u19-explorer-master-detail tests/u21-polish-spread tests/u24-value-dashboard tests/u37-style-foundation tests/u38-shared-components tests/u10-visual-kit
npx playwright test tests/e2e/u3-hierarchy-people tests/e2e/u7-demo tests/e2e/u12-dashboard-hero tests/e2e/u14-polish-fixes tests/e2e/u18-metric-cards-dashboard tests/e2e/u21-polish-spread tests/e2e/u24-value-dashboard tests/e2e/u39-screens-shell-dashboard
```

## 예상 시험 (약 75 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/top-bar-items.test.ts | 두 필드 섞임, 같은 순서의 등록·배열 순서, 기본 50, 빈 목록, 기존 순서 그대로 | ~8 |
| server/sample-notice-storage.test.ts | 처음 false, 쓴 뒤 true, 다른 값, 읽기·쓰기 예외, 저장소 없음 | ~6 |
| server/shell-contrast.test.ts | 포커스 윤곽 대 띠 바탕 ≥ 3:1(`contrastRatio`) | ~2 |
| server/messages.test.ts | 새 7쌍 ko·en, 자리 채움 `{count}`만 | ~3 |
| web/top-bar-narrow.test.tsx | 넓음·좁음·바뀜·matchMedia 없음·addEventListener 없음·다시 그리기 횟수 | ~6 |
| web/shell-notices.test.tsx | inline Alert 위치·Flashbar 없음·info만·역할 없음·닫기 이름 우선순위·h1 포커스·다른 알림 그대로·감싸개 | ~8 |
| web/top-bar-u2.test.tsx | 좁은 모양 빠짐, 메뉴 항목·체크·저장·href, [설정] 이름·배지, 넓은 모양 전환 실패 배지, 줄임표 접근 이름 | ~10 |
| web/sample-info.test.tsx | 정보 단추 이름·색·Icon, Popover 열기·Escape·닫기 단추 없음, 안내 세 조건·처음·닫음·저장된 값·실패·화면 이동 | ~10 |
| web/dashboard-layout.test.tsx | DOM 순서, 요약 줄 없음, 조직 탐색 링크, 자세한 숫자 위치·접힘·9장, 자리 둘, Grid 칸 | ~10 |
| web/hero.test.tsx | h2 시각 숨김·이름, 기간 줄 위치, 전환·포커스·알림, 표 열·값, 첫 실행 안내 → section 포커스 | ~5 |
| web/recent-decisions.test.tsx | 요소 순서, 배지 무게, 링크 이름·목적지, 굵기 없음 | ~4 |
| web/savings.test.tsx | metric 클래스, 배지 tinted, 시험 id | ~3 |
| e2e: shell-dashboard.spec.ts | 폭 행렬 6 불러오기 × 4폭, 키보드, axe 5묶음 × 두 테마, 배치(순서·8:4·912·높이·간격), 샘플 안내 닫기·이동·새로 고침, 시연 장면 1 | ~14 |

## 커버리지 목표

- 새 순수 파일 둘: PATH_TARGETS 95%, 소유 `u39-screens-shell-dashboard`. 이 단위 시험만으로 95% 이상이고, 실측을 코드 요약에 적는다.
- 공유 경로(이미 PATH_TARGETS에 있는 것): 소유 단위 시험만으로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 시험 데이터는 데모 데이터와 지어낸 응답뿐이다. 실제 사내 데이터를 쓰지 않는다.
- e2e는 `page.route`로 `/status`(모드·`unreadableLines`·`state: 'failed'`와 서로 다른 두 모드 값), `/demo/featured`(`targets.mode: 'demo'`, `selfIncluded: true`), `GET /settings`(언어·테마)를 가짜 응답한다. `PUT /settings`는 가로채 받은 값을 그대로 200으로 돌려준다. 그래서 4781 서버의 설정은 바뀌지 않는다. 가짜 응답 모양은 U31 e2e의 `status()` 도우미를 따른다.
- 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`)를 쓴다. `chooseSetting`은 이 명세에서 쓰지 않는다(서버 설정을 바꾸기 때문).
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델·네트워크를 부르지 않는다.
