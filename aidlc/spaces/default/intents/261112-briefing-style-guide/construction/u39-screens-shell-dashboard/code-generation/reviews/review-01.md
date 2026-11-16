## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u2-ingestion/TopBar.tsx:177 (`unreadable={narrow ? unreadable : 0}`), :311 (`onItemFollow`) | 넓은 모양에서 전환 실패 중이면 "읽지 못한 기록" 글자를 숨기고 [설정]에 개수 배지만 단다. 그런데 이 상태에서는 메뉴에 "읽지 못한 기록 N개" 항목이 없다. 개수는 보이지만 설정 화면으로 가는 길이 없다. 좁은 모양과 넓은 모양이 같은 상태에서 다르게 동작한다. | 메뉴 항목의 조건을 `narrow`가 아니라 `badge > 0`(배지를 달 때)로 바꾼다. 또는 넓은 모양에서는 이동 경로가 없다는 것을 BR391.3에 적는다. | New |
| R-02 | Minor | src/web/u2-ingestion/TopBar.tsx:316-330 | [설정] 단추의 보이는 글자는 "설정 12"이고 접근 가능한 이름은 "설정, 읽지 못한 기록 12개"다. 보이는 글자 "설정 12"가 이름 안에 이어진 문자열로 들어 있지 않다. axe는 보이는 글자를 `aria-hidden`으로 가려 통과하지만, 음성 조작 사용자가 "설정 12"라고 말하면 이름과 맞지 않는다(label-in-name의 취지). `aria-label`을 쓰지 않은 판단(편차 4)은 맞다. | 이름을 "설정 12, 읽지 못한 기록 N개" 꼴로 바꿔 보이는 글자가 이름 앞부분에 이어서 들어가게 한다. 또는 이 한계를 요청자에게 알린 채 받아들인다. | New |
| R-03 | Minor | src/web/u8-reports-analytics/HeroSlot.tsx:292 (`TableViewToggle`), 편차 12 | 히어로의 다른 쪽 보기는 차트가 아니라 카드 4장인데 단추와 안내 글이 "차트로 보기"와 "차트로 바뀜"이다. 화면 낭독기 사용자에게 없는 차트를 안내한다. 부품의 고정 문구를 그대로 따른 결과다. | 요청자가 알고 받아들이거나, `TableViewToggle`에 보기 이름을 넘기는 속성을 더해 히어로에서는 "카드로 보기"를 쓰게 한다(U38 부품 수정이라 U38 소유자 확인이 필요하다). | New |
| R-04 | Minor | src/web/u3-hierarchy-people/Dashboard.tsx:66, 편차 11, tests/u3-hierarchy-people/web/dashboard.test.tsx | 조직 목록 머리 개수는 행 수라서 미분류 행을 세어 "(3)"이다. 같은 화면의 자세한 숫자 카드(접힘)는 "조직 2"다. 첫 화면에서는 조직 수가 사라지고, 같은 화면의 두 숫자가 다르다. 기술적으로는 "표 머리 개수 = 행 수"가 표준 규칙이라 개수를 바꾸는 것보다 문구를 고치는 쪽이 낫다. 옛 요약 줄의 여섯 값 단언은 U3 시험에서 머리 "(3)" 하나로 바뀌었다. 다만 카드 값 단언이 바로 뒤에 같은 시험에 있어 의미는 유지된다. | BR393.2의 "조직 수가 조직 목록 머리 개수에 보인다"를 "조직 목록 머리 개수는 미분류 행을 포함한 행 수"로 고친다. 요청자 확인(코드 요약 10절 3번)을 받는다. 미분류가 있다는 점을 머리에서 알리고 싶으면 그것은 FD 판단이다. | New |
| R-05 | Minor | src/web/app-shell/ShellLayout.tsx:129-141, :401 | 알림을 닫은 뒤 첫 h1이 없으면 감싸개 `div[tabIndex=-1]`로 포커스가 간다. 키보드로 닫으면 본문 전체에 브라우저 기본 포커스 윤곽이 생길 수 있다. h1이 있는 정상 경로(모든 화면)에서는 문제가 없다. 감싸개에 쓰는 포커스 윤곽 규칙(`.u8-hero:focus`처럼)도 없다. 마우스로 본문 빈 곳을 눌러도 감싸개가 포커스를 받는다. | 감싸개에 `outline: none`을 주거나(대상이 화면 전체라 윤곽이 의미가 없다), 폴백이 일어나는 경우를 시험으로 고정한다. | New |
| R-06 | Minor | src/web/u7-demo/SampleInfoButton.tsx:19-29 | `Popover triggerType="custom"` 안의 단추에 `aria-expanded`와 `aria-haspopup`이 없다. 열렸는지 낭독기가 알 수 없다. 포커스 복귀와 Esc는 Cloudscape가 처리한다. | 단추에 `aria-haspopup="dialog"`를 더하고, Popover의 열림 상태를 읽을 수 있으면 `aria-expanded`도 맞춘다. 어렵다면 한계로 기록한다. | New |
| R-07 | Minor | tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts (1600x1000 인수 기준 시험), code-summary.md 6절 | "히어로 + 요약 줄이 스크롤 없이"가 "히어로 + 기간 줄이 스크롤 없이"로 바뀌었다. 단언 수는 같지만 첫 화면 기준이 약해졌다. 자세한 숫자 머리(접힘)가 첫 화면에 보이는지는 어디서도 보지 않는다. BR393.3의 핵심은 자세한 숫자가 히어로 바로 아래라는 점이다. | 같은 시험에 자세한 숫자 머리가 1600x1000 첫 화면에 보인다는 단언을 하나 더한다. 줄이는 것이 아니라 더하는 것이라 규칙에 어긋나지 않는다. | New |
| R-08 | Minor | code-summary.md 3절 (진입 +1,646B, 뒤 단위 몫) | 진입 증가가 목표를 246B 넘었다. 뒤 단위 몫 합 2,454B 대비 여유가 105B(Node 22 기준)뿐이고, U45 몫을 0으로 줄였다. 판정 Node 중 24는 재지 않았다. 코드는 맞고 기록도 정직하다. 위험은 뒤 단위 하나가 몫을 조금만 넘겨도 지연 청크 작업이 생긴다는 점이다. | 받아들이되, 푸시 전에 Node 24에서도 `node scripts/check-bundle.mjs`를 한 번 돌려 기록한다. U36 이후 단위가 몫을 넘기면 U39의 주별 표(−252B)나 U7 정보 단추를 청크로 옮길지 먼저 검토한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u39-screens-shell-dashboard` | PASS: 12 파일, 72개 | 요약의 새 시험 수와 같다. |
| `npx vitest run --project web tests/u12-dashboard-hero tests/u24-value-dashboard tests/u18-metric-cards-dashboard` | PASS: 11 파일, 84개 | 바뀐 기존 시험이 새 배치에서 통과한다. |
| `npm run lint` (ESLint + Prettier) | PASS | 경계 규칙(셸은 단위를 가져오지 않음, U3는 U8·U10·U11을 가져오지 않음)이 린트와 grep 둘 다에서 깨지지 않았다. |
| `npm run typecheck` | PASS | server, web, 루트 세 설정 모두 통과. |
| 직접 확인 | 통과 | `top-bar-items.ts`는 `registry.ts` 타입만 가져온다. U3에 `../u8-`, `../u10-`, `../u11-` 가져오기가 없다. 새 파일에 hex 색이 없다. `vitest.config.ts`는 PATH_TARGETS 두 줄과 include 두 줄이 더해졌다. |
| e2e, `npm run verify`, 진입 묶음 | 실행하지 않음 | 지시대로 단위·웹 시험, 린트, 타입 검사만 돌렸다. e2e 212개, 진입 707,051B(Node 22)는 코드 요약 8절의 기록을 읽기만 했다. |

### 중점 확인 결과

- **폭 훅(LC2).** `subscribe`와 `getSnapshot`이 모듈 수준이라 함수 모양이 안정적이다. 구독 해제가 맞고, `matchMedia`가 없거나 던지거나 `addEventListener`가 없으면 넓은 모양으로 둔다. 목록을 한 번 만들어 재사용하고 `change`로만 다시 그린다. 결함은 없다.
- **상단 항목 순서.** 정렬은 `useMemo([registrations])`이고 폭이 바뀌어도 다시 정렬하지 않는다. 같은 order에서는 셸의 데이터 모드 글자가 먼저다(`shellItemIndex`). U3 검색(10), 셸 모드(15), U7 정보(16), U2(20), U7 시연(30) 순서가 맞다.
- **인라인 알림 분리와 Alert 매핑.** `placement: 'inline'`이고 `type: 'info'`인 것만 분리하고, 분리는 알림 역할(`ariaRole`)을 붙이기 전에 일어나 인라인 쪽에는 역할이 없다(A-6). 매핑은 id, header, content, dismissible, onDismiss뿐이다. 단추 문구와 버튼 핸들러가 조용히 버려지지만 주석에 적혀 있다.
- **감싸개의 다시 마운트.** 감싸개 `div`는 항상 같은 위치이고, 알림 묶음이 생겨도 본문 자리는 바뀌지 않는다. 대시보드 요청이 다시 나가지 않는다(편차 8의 판단이 맞다). 대시보드의 안쪽 `SpaceBetween`도 항상 같은 자리라 히어로가 다시 마운트되지 않는다. 온보딩 카드가 닫혀도 컴포넌트 요소는 남는다.
- **닫기 흐름.** 닫을 때마다 저장을 시도하고, 성공 여부와 상관없이 메모리 상태를 true로 둔다. 저장소는 `useState(readSampleNoticeDismissed)`로 앱을 켤 때 한 번만 읽어(guide-state.tsx:155) 새로 고침 뒤에도 닫힌 채로 남고, 읽지 못하는 저장소는 "안 닫음"으로 처리해 안전한 쪽이다. 편차 9는 BR392.3과 결과가 같다. 포커스는 `requestAnimationFrame` 뒤에 h1로 가서 Alert 제거 뒤에 적용된다.
- **데이터 모드 체크 항목.** 옛 스위치와 같은 `setU2State`와 `save({dataMode})`를 쓴다(`toggleMode` 공용). "전환 중"과 "전환 실패 [다시 시도]" 글자는 `!narrow` 밖에 있어 좁은 모양에서도 그대로 보인다. 좁아질 때 스위치에 있던 포커스가 사라질 수 있으나 폭이 바뀌는 순간이라 받아들일 만하다.
- **"읽지 못한 기록" 이동.** `onItemFollow`가 `followHandler`로 클라이언트 이동을 하고 기본 동작을 막는다. Cloudscape는 수정 키를 누른 클릭에서는 follow를 내지 않으므로 새 탭 열기는 방해받지 않는다.
- **TableViewToggle 연결.** `aria-controls`가 항상 존재하는 `dashboard-hero-view`를 가리키고, 포커스는 단추에 남으며, 안내 글은 처음 그릴 때 말하지 않는다. 데이터가 없으면(`hasData` 거짓) 표 상태가 `showTable`로 막힌다. 올바르다.
- **색·크기 토큰.** 새 CSS에 hex나 새 색이 없다. `currentColor` 배지(편차 3)는 새 색 값이 아니고, 단추 글자색의 대비를 Cloudscape가 지켜 SC-4보다 안전하다. 받아들일 만하다. 절감 금액은 `var(--atlas-font-metric-*)`를 쓴다.
- **e2e와 4781 서버 설정.** `page.route`가 `/settings`의 PUT을 가로채 응답하고 서버로 보내지 않는다. `beforeEach`가 가로채기를 증명하고 서버 설정이 그대로임을 확인한다. 서버 설정에 쓰는 호출이 없다. 샘플 안내를 닫는 `localStorage`는 브라우저 안에서만 쓴다.
- **기존 시험 약화 여부.** 코드 요약 6절의 단언 수는 줄지 않았다. `shell-width`는 질의별로 세어 같은 뜻을 지킨다. 요약 줄의 숫자는 자세한 숫자 카드 값 단언으로 옮겨졌다. 위 Minor 두 건(조직 수, 1600x1000 기준)이 남는 틈이다.

### 요청자 결정 네 건에 대한 기술 판단

1. **진입 +1,646B와 몫 조정.** 받아들일 만하다. 주별 표를 지연 청크로 옮기면 순효과가 −200B 미만이라는 판단은 `import()`와 로딩·실패 줄 비용을 고려하면 타당하다. 다만 여유가 105B라 이후 단위의 위험이 크다(Minor 8).
2. **Grid 경계는 "912px보다 넓을 때".** 받아들일 만하다. Cloudscape의 `s` 경계가 그렇게 정의돼 있고 e2e가 1px 단위로 확인했다. BR393.4 문구만 고치면 된다.
3. **조직 목록 머리 개수.** 개수는 행 수로 두고 BR393.2의 문구를 고치는 쪽을 권한다(Minor 4).
4. **[설정] 배지 색과 이름.** 색은 받아들일 만하다. 이름은 `aria-label`을 피한 판단이 맞지만 label-in-name 틈이 남는다(Minor 2).

### Summary

Critical과 Major는 없다. 폭 훅, 상단 항목 순서, 인라인 알림과 닫기 포커스, 닫은 기록의 저장과 메모리 상태, 데이터 모드 체크 항목, TableViewToggle 연결이 모두 설계대로이고, 다시 마운트나 재요청도 생기지 않는다. 시험·린트·타입 검사는 모두 통과했다. 남은 것은 접근성 이름과 문구의 모서리(위 Minor 일곱 건)와 진입 묶음 여유(105B)다. 그래서 READY로 본다.
