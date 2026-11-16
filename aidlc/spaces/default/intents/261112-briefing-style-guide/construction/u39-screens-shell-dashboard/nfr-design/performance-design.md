# 성능 설계 — U39 u39-screens-shell-dashboard

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.391, NFR8.391~8.394), `tech-stack-decisions.md`(NFR9.392), `functional-design/{functional-spec,rules,frontend-components}.md`(고친 판). 대조한 코드: `src/web/app-shell/{registry.ts,ShellLayout.tsx}`(eager 등록, `initialNavigationOpen`), `vite.config.ts`(지연 청크 그룹), `scripts/check-bundle.mjs`(`CHART_CHUNKS`, `ENTRY_GZIP_LIMIT`), `src/web/u8-reports-analytics/HeroSlot.tsx`(`WeeksTable`), NFR 요구 검토가 확인한 진입 구성(Popover·Grid·Alert·ExpandableSection·ButtonDropdown은 이미 진입, `TableViewToggle`은 아직 쓰지 않음).

## 1. 진입 묶음 (NFR8.391~8.394)

**진입에 새로 드는 것과 어림(gzip, Node 22):**

| 항목 | 어림 | 파일 |
|---|---|---|
| `TableViewToggle` 첫 사용(부품 + 알림 문구 둘) | +400B | `app-shell/visual/TableViewToggle.tsx` |
| 좁은 메뉴 항목·개수 배지·단추 이름 | +350B | `u2-ingestion/TopBar.tsx` |
| inline Alert 그리기·닫은 기록·포커스 옮기기 | +250B | `ShellLayout.tsx`, `u7-demo/SampleNotice.tsx` |
| 새 문구 7쌍 | +250B | 각 단위 `messages.ts` |
| 폭 훅·`top-bar-items.ts`·U7 정보 단추 | +200B | `app-shell/`, `u7-demo/` |
| 최근 의사결정 줄 구조·Grid 칸 | +150B | `u4-decisions-time/slots/NumberSlots.tsx`, `u3-hierarchy-people/Dashboard.tsx` |
| 요약 줄과 그 문구·쓰지 않는 CSS 삭제 | −250B | `SummaryLine.tsx`, `u3/messages.ts`, `u2.css`, `u7.css` |
| 합 | **+1,100~1,450B** (목표 +1,400B) | |

**측정 세 지점(판정 Node 22, `npm run build` 뒤 `npx -y node@22 scripts/check-bundle.mjs`):**

1. 기준선: 고치기 전 705,405B와 같은지 본다.
2. 뼈대 뒤: 폭 훅, `top-bar-items.ts`와 `topBarItems` 정렬, 빈 inline 알림 자리만 넣고 잰다. 어림 약 +250B다. +500B를 넘으면 그 자리에서 원인(매니페스트로 새 진입 모듈)을 찾는다.
3. 다 넣은 뒤: 목표 +1,400B 이하면 진행한다.

**넘칠 때(NFR8.392):**

- 유일한 실질 수단은 히어로 주별 표 본문을 지연 청크 `hero-table`로 빼는 것이다. 대상은 `WeeksTable`과 그 열 정의, 표 제목이다. 기대 효과는 실측이 아니다. Cloudscape `Table`은 조직 목록 때문에 진입에 남고, `import()`·로딩·실패 줄·문구 한 쌍이 진입에 더해진다. 그래서 순효과가 −100B 안팎일 수 있다(검토 지적). **먼저 임시로 빼 본 빌드로 순효과를 잰다.** 순효과가 −200B보다 작으면(덜 줄면) 이 갈래를 쓰지 않는다. 그때는 새 문구를 짧게 줄이고, 겹치는 좁은 모양 CSS를 하나로 모으는 수단을 먼저 쓴다.
- 방법은 U32 `anomalies`·U31 `read-settings`와 같다.
  - `vite.config.ts`에 `isHeroTableModule(id)` 그룹을 둔다. 표를 별도 파일 `u8-reports-analytics/hero-table/WeeksTable.tsx`로 옮기고 그 폴더로 그룹을 짓는다.
  - `check-bundle.mjs`에 `HERO_TABLE_CHUNK`·`HERO_TABLE_LIMIT_BYTES = 4_096`(시작값)과 `CHART_CHUNKS` 줄을 더한다.
  - `HeroSlot`은 표로 보기를 처음 누를 때 `import()`로 받는다. 받는 동안 그 자리에 Cloudscape `Spinner`와 U8 문구 "표를 불러오는 중"을 보인다. 실패하면 그 자리에만 실패 줄과 [다시 시도]가 보인다(U30 `LazyPlace` 방식). 단추는 그대로다.
  - 이 갈래를 쓰면 문구 한 쌍이 늘고 화면 시험(늦은 청크·실패)을 더한다.
- 그 뒤에도 +1,800B를 넘으면 멈추고 묻는다. +1,400B와 +1,800B 사이에서 진행하면, 목표를 넘은 바이트만큼 뒤 단위 몫 표에서 어느 단위가 덜 쓰는지 코드 요약에 적는다(기본은 U45 → U44 순서로 줄임, Could 단위부터).
- 쓰지 않으면 표는 지금처럼 진입에 남는다. 측정 3에서 판단하고 코드 요약에 적는다.

**뒤 단위 몫(NFR8.394):** U39가 +1,400B를 쓰면 여유는 약 2,800B다. 코드 요약에 실측 증가와 남은 여유를 적고, 몫 표(U36 +400, U40 +500, U41 +400, U42 +500, U43 +400, U44 +300, U45 +200)를 그대로 옮겨 적는다.

## 2. 지연 청크 (NFR8.393)

| 청크 | 바뀜 | 한도 |
|---|---|---|
| `value-insights` | 절감 카드 금액 클래스·배지(수십 B) | 30,720B |
| `anomalies`, `briefing`, `delta-chip` | 바뀌지 않음 | 16,384 / 16,384 / 4,096B |
| `hero-table`(필요할 때만 새로) | 주별 표 | 4,096B(시작값) |

## 3. 화면 시간 (NFR1.391)

- **폭 훅:** `useTopBarNarrow()`는 `useSyncExternalStore`로 `matchMedia('(max-width: 1023.98px)')`를 구독한다(React 19.3, 클라이언트 전용).
  - `subscribe`·`getSnapshot`은 모듈 수준 상수 함수다(컴포넌트 안에서 만들지 않아 렌더마다 다시 구독하지 않음).
  - `MediaQueryList`는 첫 호출 때 한 번만 만들어 모듈 변수에 두고 다시 쓴다.
  - 구독은 `change` 이벤트만 듣는다. 그래서 창 크기를 바꾸는 동안에는 경계를 넘을 때만 값이 바뀐다. 스냅샷은 boolean이라 같으면 다시 그리지 않는다.
  - matchMedia가 없거나 던지면 구독하지 않고 false(넓은 모양)다. `addEventListener`가 없는 옛 모양이면 구독하지 않는다(값은 처음 한 번 읽은 것).
  - 좁은 모양은 이 훅(JS)으로만 가른다. `top-bar.css`·`u2.css`에 같은 경계의 `@media`를 두지 않는다(지금도 없음).
  - 시험의 가짜 matchMedia 최소 모양은 `{ matches, addEventListener('change'), removeEventListener }`다. 선례는 `tests/u21-polish-spread/web/shell-width.test.tsx`와 `tests/u1-walking-skeleton/web/setup.ts`다. 모듈 변수를 시험마다 비우는 내보내기(시험 전용 `resetTopBarNarrowForTests`)를 둔다.
- **다시 그리기 범위:** 훅을 쓰는 곳은 셸의 데이터 모드 글자와 U2 상단 조작뿐이다. 값이 바뀌면 그 둘만 다시 그린다. 상단 표시줄 목록 전체를 다시 정렬하지 않는다. 정렬은 등록 목록이 바뀔 때만 한다(`useMemo`).
- **대시보드:** 요청 수와 데이터는 그대로다. 요약 줄이 빠지고 Grid 칸 둘이 생길 뿐이라, 3초 첫 표시 시험(`hierarchy.spec.ts`)의 재는 구간(조직 목록 링크가 보일 때까지)은 바뀌지 않는다.
- 시험: 화면 시험 하나가 가짜 matchMedia로 경계 안에서 폭을 세 번 바꾸고, 다시 그리기 횟수가 0인지 센다(그리기 횟수를 세는 감싸개). 경계를 넘으면 1인지 본다.

## 4. e2e 시간 (NFR9.392)

- 새 명세는 `tests/e2e/u39-screens-shell-dashboard/shell-dashboard.spec.ts` 하나다. 4781 서버(브리핑 꺼짐)를 쓴다.
- **서버 상태를 바꾸지 않는다(검토 지적).** 언어·테마도 `page.route`로 다룬다. `GET /settings`는 바라는 언어·테마로 가짜 응답한다. `PUT /settings`(테마 전환, 데이터 모드 체크)는 가로채 받은 값을 그대로 200으로 돌려준다. 그래서 4781 서버의 설정이 바뀌지 않는다. `afterAll` 복원이 필요 없고, 실패해도 뒤 명세로 새지 않는다. 다른 명세처럼 `chooseSetting`을 쓰는 곳은 이 명세에 없다. `beforeEach`는 가로채기가 걸렸는지 확인한다.
- **폭 행렬 불러오기 6회:** 가장 긴 조합만 잰다. ko·en × (샘플 + self, 실제) × 읽지 못한 기록 12로 4회, 전환 실패 2회(en, 샘플·실제)다. 읽지 못한 기록 0은 더 짧아 따로 재지 않는다(대신 axe 묶음 1이 0으로 그림). 각 회는 `/status`·`/demo/featured`·`/settings`를 바꾼 뒤 `/`를 연다. 그다음 `setViewportSize`로 900·1023·1024·1440을 차례로 재고, 표시줄 높이와 항목 위쪽 끝만 읽는다.
- **axe 10회:** 5묶음이고, 묶음마다 한 번 불러온 뒤 라이트에서 잰다. 이어서 같은 화면에서 테마를 다크로 바꿔(가로챈 PUT) 한 번 더 잰다(security-design.md A-1).
- **어림:** 불러오기 11회 × 2초 + 폭 재기 24회 × 0.2초 + 테마 바꾸기 5회 × 0.5초 + axe 10회 × 2.5초 ≈ 54초다. 대시보드 배치(순서·8:4·쌓임·높이 차이·간격)와 키보드 시험은 같은 명세의 묶음 1·5 화면을 다시 쓴다(약 +4초). 그래서 e2e 작업 증가 어림은 약 58초다.
- **verify 작업:** 새 화면 시험 약 12파일, 어림 로컬 Vitest +8초 × 1.6(Node 24 비) ≈ 13초다.
- 푸시 전 어림(cicd-pipeline 규칙)에 이 값을 쓰고, 실측이 1분을 넘으면 명세를 둘로 나눈다(기준은 고치지 않음).
