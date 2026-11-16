# 보안·접근성 설계 — U39 u39-screens-shell-dashboard

> 입력: `nfr-requirements/security-requirements.md`(NFR2.391~2.395, NFR3.391~3.396), `tech-stack-decisions.md`(NFR6.391, NFR11.391), `functional-design/{rules,frontend-components}.md`(고친 판), 팀 관행(React 글자 자식만, 색·간격은 토큰 파일에서만, axe 등급 상관없이 0건·라이트·다크). 대조한 코드: `src/web/app-shell/visual/{semantic-colors.css,theme-values.ts}`(띠 토큰 `--atlas-shell-bg` #0f141a, `-text` #ffffff, `-border` #8c8c94, `-focus` #7fc4ff, `-warn-text` #ffd180, 두 모드 같은 값), `visual-kit.css`(`.atlas-visually-hidden`), `src/web/app-shell/registry.ts`(`ShellNotice = FlashbarProps.MessageDefinition`), `src/web/u3-hierarchy-people/onboarding.ts`, `src/web/u7-demo/{SampleNotice.tsx,guide-state.tsx}`, `src/web/u3-hierarchy-people/Evidence.tsx`(Popover `dismissButton={false}`), `tests/u37-style-foundation/server/{static-styles,new-colors}.test.ts`, `tests/e2e/helpers/{axe,settings,problems}.ts`.

## 1. 통제

| ID | 통제 | 어디서 | 요구 |
|---|---|---|---|
| SC-1 | **글자.** 새 문구 7쌍은 고정 문구이고, 자리 채움은 `{count}`뿐이다. 기록에서 온 글자(인텐트·단계·사람 이름)는 지금처럼 React 글자 자식이다. 최근 의사결정의 단계 링크 이름은 `stageText` 결과 그대로다. | 각 단위 `messages.ts`, `NumberSlots.tsx` | NFR2.391 |
| SC-2 | **브라우저 저장소.** `u7-demo/sample-notice-storage.ts`(새)에 U3 `onboarding.ts`와 같은 모양의 `readSampleNoticeDismissed(storage?)`·`writeSampleNoticeDismissed(storage?)`를 둔다. 키는 `atlas.sampleNotice.dismissed`, 값은 `'1'`뿐이다. 두 함수 모두 예외를 삼킨다. 읽기 실패는 false(Alert 보임), 쓰기 실패는 false를 돌려준다. 그때 U7 `GuideProvider`의 상태 `sampleNoticeDismissed`(앱 실행 동안)를 true로 둔다. 그래서 같은 탭의 다른 화면에서도 닫힌 채다. 다른 키는 만들지 않는다(U19 `atlas.role` 금지 그대로). | `u7-demo/` | NFR2.392, NFR6.391 |
| SC-3 | **서버 무변경.** 경로, 설정 부분, CSP, 127.0.0.1, Host·Origin 검사를 바꾸지 않는다. 새 실행 의존이 없다. | — | NFR2.393 |
| SC-4 | **색·크기 토큰.** 새 값은 없다. 상단 표시줄 새 요소(정보 단추, [설정] 개수 배지, 줄임표 글자)는 띠 토큰만 쓴다. 정보 단추의 글자·아이콘은 `--atlas-shell-text`(아이콘은 `currentColor`), 포커스 윤곽은 `--atlas-shell-focus`, 개수 배지는 `--atlas-shell-warn-text` 글자 + `--atlas-shell-border` 1px 테두리 + 투명 바탕이다. **[설정] 개수 배지는 `TintedBadge`를 쓰지 않는다.** 엷은 판 색은 본문 바탕(라이트·다크)에 맞춘 값이라 늘 어두운 띠 위에서는 대비가 맞지 않는다. 그래서 지금 "읽지 못한 기록" 글자(`--warn`)와 같은 띠 경고 글자 색을 쓴다. 절감 금액은 `--atlas-font-metric-*` 토큰이다. U37 정적 스타일 시험 0건, 허용 목록 빈 배열 그대로다. | `top-bar.css`, `u2.css`, `u7.css`, `SavingsCard.tsx` | NFR2.394 |
| SC-5 | **경계.** 셸은 어느 단위도 가져오지 않는다. U7의 정보 단추는 `topBarItems`로, 샘플 안내는 `useNotices`로만 셸에 닿는다. U3은 U8·U10·U11을 자리로만 받는다. 새 ESLint 경계는 없다(메시지 52 그대로). | `registry.ts`, `ShellLayout.tsx` | NFR11.391 |
| SC-6 | **알림 형식.** `ShellNotice`를 `FlashbarProps.MessageDefinition & { readonly placement?: 'flashbar' \| 'inline' }`로 넓힌다. 기존 호출자(U2 `notices.tsx`, U8 `export-notices.tsx`, U7)는 그대로 컴파일되고, Flashbar는 모르는 `placement`를 무시한다(검토 확인). `inline` 항목은 `type`이 `info`일 때만 받는다. 다른 값이면 Flashbar로 보낸다(시끄러운 inline 경고를 막음). **나누는 자리**는 `ShellLayout`의 `useNotices` 안, 단위 알림을 모은 직후이고 `ariaRole: 'status'`를 덧붙이기 전이다. 그래서 inline 항목에는 알림 역할이 붙지 않는다(A-6). **Alert로 옮기는 필드**는 `id`(React key·`data-testid` 접미), `type`(`info`), `header`(있으면 Alert `header`), `content`(Alert 본문), `dismissible`, `onDismiss`, `dismissLabel`이다. `action`·`buttonText`·`onButtonClick`·`loading`·`statusIconAriaLabel`은 옮기지 않는다(무시). **닫기 이름의 우선순위**: 항목의 `dismissLabel`이 있으면 그것이고, 없으면 셸 문구 `u1.shell.error.dismiss`다. **감싸개**: 지금 `content`는 `children`(또는 전환 중 상자)을 바로 넘긴다. 여기에 스타일 없는 블록 `div`(`data-testid="shell-content"`, ref, `tabIndex={-1}`)를 하나 둔다. 그 안에 inline Alert 묶음(`SpaceBetween size="l"`의 첫 자식)과 지금의 내용을 넣는다. 블록 `div` 하나는 배치를 바꾸지 않는다. 기존 e2e(U24 1440px 폭·가운데 정렬, U37 간격)가 그대로 녹색인지로 확인한다. | `registry.ts`, `ShellLayout.tsx` | NFR3.396 |

## 2. 접근성 통제

| ID | 통제 | 시험 |
|---|---|---|
| A-1 | **axe 5묶음 × 두 테마**(NFR3.391). (1) 1440px 넓은 표시줄 + 대시보드 + inline Alert(샘플 + self). (2) 1000px 좁은 표시줄 + 설정 메뉴 열림 + 개수 배지 12 + 전환 실패. (3) 정보 Popover 열림. (4) 히어로 표 보기 + 자세한 숫자 펼침. (5) 창 900px(탐색 접힘, 대시보드 본문 약 810px < Grid `s` 912px)의 쌓인 대시보드. 이 폭은 좁은 표시줄과 겹친다. axe 전에 두 줄의 칸이 한 열로 쌓였는지(두 칸의 x 시작이 같고 위아래로 놓임) 먼저 단언한다. 모든 묶음은 부품이 다 그려진 뒤 잰다(자리 부품의 test id를 기다림). 가짜 응답은 `/status`(모드·`unreadableLines`·`state: 'failed'`와 서로 다른 두 모드 값)와 `/demo/featured`(`targets.mode: 'demo'`, `selfIncluded: true`)다. | e2e `axe.ts` 도우미 |
| A-2 | **키보드**(NFR3.392). 좁은 메뉴를 Enter로 열고 화살표로 "실제 데이터"·"읽지 못한 기록 12개"에 닿는다. 정보 단추를 Tab으로 닿아 Enter로 열고 Escape로 닫는다. 닫으면 포커스가 단추로 돌아온다(Popover 기본). Alert 닫기를 Enter로 누르면 포커스가 본문 `h1`로 간다. 히어로 [표로 보기]를 Enter로 누르면 포커스가 단추에 남는다. | e2e, 화면 시험 |
| A-3 | **띠 대비**(NFR3.393). 글자·경고 글자·테두리 대 띠 바탕은 이미 U37 `tests/u37-style-foundation/server/new-colors.test.ts`(89~92행 근처)가 `src/web/u5-cost/format.ts`의 `contrastRatio`로 단언한다. 그 단언은 그대로 두고 참조한다. 검토 계산값은 글자 약 18.9:1, 경고 글자 약 12.9:1, 테두리 약 4.56:1이다. 새 시험은 둘만 더한다. (1) 포커스 윤곽 `--atlas-shell-focus` 대 `--atlas-shell-bg` ≥ 3:1(약 9:1)이고, 같은 함수로 `theme-values.ts`의 고정 hex에서 계산한다. (2) 정보 단추가 띠 글자 색 클래스를 쓰고, 그 안 Icon이 variant normal(`currentColor`)이라는 연결이다(화면 시험). 띠 값은 두 모드가 같아 한 번만 잰다. | `tests/u39-screens-shell-dashboard/server/shell-contrast.test.ts`(새, 포커스 한 쌍), 화면 시험 |
| A-4 | **제목과 포커스 대상**(NFR3.394). 히어로 `h2`에 `.atlas-visually-hidden` 클래스를 단다(U37 clip-path 방식). section `aria-labelledby` 그대로다. 대시보드 h1은 하나다. **숨긴 `h2`는 더 이상 포커스 대상이 아니다.** 지금 첫 실행 안내 카드(U3 `OnboardingCard.tsx:38`)는 닫을 때 `h2#dashboard-hero-heading`(`tabIndex={-1}`)로 포커스를 보낸다. 숨긴 뒤에는 보이지 않는 곳에 포커스가 간다. 그래서 `h2`에서 `tabIndex`를 빼고, 포커스 대상을 보이는 히어로 section(`section#dashboard-hero`, `tabIndex={-1}`)으로 옮긴다. 두 파일의 같은 이름 상수(`OnboardingCard.tsx:18`, `HeroSlot.tsx:128`)를 `HERO_FOCUS_ID = 'dashboard-hero'`로 함께 바꾼다. U3은 U8을 가져오지 못해 상수가 두 곳인 지금 방식 그대로다. section에는 다른 포커스 대상과 같은 포커스 윤곽 토큰을 준다. U12 e2e(`dashboard-hero.spec.ts:195` 근처의 `hero-heading` `toBeFocused`)는 `hero` section `toBeFocused` + 그 요소의 상자 크기가 0이 아님(보임)으로 옮긴다(단언 수 유지). | 화면 시험, axe, e2e |
| A-5 | **이름**(NFR3.395). 정보 단추 `aria-label` = `u7.notice.open`. Popover `dismissButton={false}`다. Alert `i18nStrings.dismissAriaLabel` = `u1.shell.error.dismiss`. [설정]의 이름은 개수가 있으면 `u2.top.settingsWithUnreadable`이고, 개수 배지는 `aria-hidden`이다. 줄임표 글자는 요소 글자 전체가 DOM에 그대로 있다(CSS `text-overflow`만). 그래서 접근 이름이 잘리지 않는다. | 화면 시험, axe |
| A-6 | **알림 역할**(NFR3.396). inline Alert에는 `role="status"`·`aria-live`를 주지 않는다. Flashbar의 다른 알림은 지금처럼 `status` 역할이다. | 화면 시험 |
| A-7 | **포커스 옮기기 구현.** Alert의 `onDismiss`가 부른 뒤 셸이 `requestAnimationFrame`에서 본문 감싸개(`shell-content`, SC-6) ref 안의 첫 `h1`을 찾아 `focus()`한다. `h1`에 `tabIndex`가 없으면 `-1`을 단다(대시보드 `PageHeader`의 h1). `h1`이 없으면 감싸개(`tabIndex={-1}`)로 간다. | 화면 시험 |

## 3. 위협과 대응

| 위협 | 대응 |
|---|---|
| 저장소에 기록 값이 남음 | 키 하나·값 `'1'`만(SC-2) |
| 띠 위에서 보이지 않는 조작(라이트 테마 투명 아이콘) | 띠 토큰 색의 날 단추 + `currentColor` 아이콘, 대비 시험(SC-4, A-3) |
| 이름 없는 닫기 단추(Popover·Alert) | `dismissButton={false}`, `dismissAriaLabel`(A-5) |
| 시끄러운 inline 알림의 남용 | `inline`은 `info`만(SC-6) |
| 셸이 단위 코드에 묶임 | `topBarItems`·`useNotices` 등록만(SC-5) |

## 4. 기능 설계와 다른 점

- [설정] 개수 배지는 `TintedBadge`(엷은 배지, 경고 의미)가 아니라 띠 경고 글자 색 + 띠 테두리다(SC-4). FD BR391.3과 functional-spec 가정의 "엷은 배지"를 이렇게 좁힌다. 무게(채움이 아님)와 뜻(경고)은 같다.
- 쓰기 실패 때의 메모리 닫힘은 `GuideProvider` 상태다(FD BR392.3 그대로, 위치만 확정).
- 첫 실행 안내 카드의 포커스 대상은 숨긴 히어로 `h2`가 아니라 보이는 히어로 section이다(A-4). FD BR394.1은 `h2`를 "그대로 둔다"고 했는데, `tabIndex`만 뺀다.

> 이 판은 자문 검토(READY, Major 2·Minor 5) 뒤에 고친 판이다. 고친 곳은 SC-6(나누는 자리, 필드 표, 닫기 이름 우선순위, 감싸개), A-1(쌓이는 창 폭과 먼저 하는 단언), A-3(기존 U37 단언 참조, 새 시험은 포커스 윤곽만), A-4(포커스 대상 옮김), A-7, 이 절이다. performance-design.md 1·3·4절과 logical-components.md 2절도 함께 고쳤다.
