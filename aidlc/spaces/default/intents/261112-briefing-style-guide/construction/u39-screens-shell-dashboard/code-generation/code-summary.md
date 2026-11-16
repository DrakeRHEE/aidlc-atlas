# 코드 요약 — u39-screens-shell-dashboard

> 계획: `code-generation-plan.md`(요청자 승인, 13단계 모두 완료). 기준: `functional-design/rules.md`(BR391~BR396), `nfr-design/{security,performance}-design.md`(SC-1~SC-6, A-1~A-7), `nfr-design/logical-components.md`(LC1~LC16). 방법론은 test-after(층마다 구현한 뒤 같은 단위 안에서 시험)다.

## 1. 만든 것

| 묶음 | 내용 | 파일 |
|---|---|---|
| 상단 항목 목록(LC1) | `UnitRegistration.topBarItems?` 추가, `ShellNotice`에 `placement?` 추가(SC-6). 순수 `topBarEntriesOf`(순서 → 등록 순서 → 배열 순서)와 `shellItemIndex`(셸의 데이터 모드 글자 15를 같은 순서 앞에 끼움) | `app-shell/registry.ts`, `app-shell/top-bar-items.ts`(새) |
| 폭 훅(LC2) | `useSyncExternalStore` + `matchMedia('(max-width: 1023.98px)')`, 모듈 수준 `subscribe`·`getSnapshot`, 처음 한 번 만든 목록을 다시 씀, 없음·오류·옛 목록이면 넓은 모양, 시험 전용 `resetTopBarNarrowForTests` | `app-shell/use-top-bar-narrow.ts`(새) |
| 셸(LC3) | 상단 항목을 한 목록으로 그림(정렬은 `useMemo`), 데이터 모드 글자를 따로 뺀 `DataModeText`(좁으면 "샘플"·"실제"), `content`를 `div[data-testid=shell-content]`(ref, `tabIndex=-1`)로 감쌈, `info`인 inline 알림만 본문 맨 위 Alert로(역할 없음, 닫기 이름 `dismissLabel` → `u1.shell.error.dismiss`), 닫은 뒤 첫 h1(없으면 감싸개)로 포커스 | `app-shell/ShellLayout.tsx`, `top-bar.css`, `messages.ts` |
| U2 상단 조작(LC4) | 좁으면 스위치·"읽지 못한 기록" 글자를 뺌, 메뉴에 "데이터" 묶음(체크 "실제 데이터", 스위치와 같은 저장)과 "읽지 못한 기록 N개"(설정 화면으로, 클라이언트 이동), [설정] 개수 배지와 이름, 넓은 모양에서 전환 실패 중이면 같은 배지, 결과 글자 4em 줄임표, `.u2-top` 줄바꿈과 `.u2-top__group` 지움, 낡은 주석 고침 | `u2-ingestion/TopBar.tsx`, `u2.css`, `messages.ts` |
| U3 검색(LC5) | 320px 기본, 최소 120px, 먼저 줄어듦 | `u3-hierarchy-people/u3.css` |
| U7(LC6~LC8) | 정보 단추(Popover custom·아래·medium·닫기 단추 없음·포털 없음, `status-info` Icon), `topBarItems` 순서 16, 닫을 수 있는 inline 안내(안내 글 + 다시 보기 문장), 닫은 기록 저장소 함수(키 하나·값 `'1'`), `GuideProvider`의 `sampleNoticeDismissed`, 시연 장면 1을 조직 목록으로, 쓰지 않는 `.u7-top__role` 지움 | `u7-demo/SampleInfoButton.tsx`(새), `sample-notice-storage.ts`(새), `SampleNotice.tsx`, `guide-state.tsx`, `register.ts`, `scenes.ts`, `messages.ts`, `u7.css` |
| U3 대시보드(LC9·LC16) | 새 순서, 요약 줄 지움(`SummaryLine.tsx`와 문구 6쌍 삭제, "조직 탐색 →"은 `u3.dashboard.orgs.explore`로 이름을 바꿔 조직 목록 머리 actions에), 자세한 숫자를 히어로 다음(inline 변형), Grid 두 줄(`DASHBOARD_ROW`), 자리 `dashboard.assurance`·`dashboard.savings`, 첫 실행 안내 닫기 포커스를 히어로 section(`HERO_FOCUS_ID = 'dashboard-hero'`)으로 | `Dashboard.tsx`, `DetailedNumbers.tsx`, `slots.tsx`, `OnboardingCard.tsx`, `messages.ts` |
| U8 히어로(LC10) | h2 시각 숨김·`tabIndex` 없음, section `id=dashboard-hero`·`tabIndex=-1`·포커스 윤곽, 기간 줄을 카드 아래 small로, 그 오른쪽에 `TableViewToggle`, 카드 ↔ 주별 표를 같은 자리(`dashboard-hero-view`)에서 바꿈, 쓰지 않게 된 `u8.hero.table.show` 지움 | `HeroSlot.tsx`, `hero.css`(새), `messages.ts` |
| U4 최근 의사결정(LC11) | 배지(링크 밖) → 사람 → 단계 링크(`Link variant="secondary"`, 이름 "단계 (단위)") + 인텐트(small·보조) → 시각(small·보조, 끝), 좁으면 단계 쪽이 다음 줄로 넘어감 | `slots/NumberSlots.tsx`, `u4.css` |
| U10(LC12) | `slotLists` 대신 NumberSlot 둘, 절감 금액 metric 토큰(인라인 `var()`) + `atlas-number`, "추정" 배지 `TintedBadge`(시험 id 그대로) | `register.ts`, `SavingsCard.tsx`, `GovernanceAssuranceCard.tsx`(머리 주석만) |
| README(LC13) | 샘플 안내 설명(10행), 수동 확인 문구(125행), 시연 장면 표의 장면 1 강조 이름 | `README.md` |
| 설정(LC14) | server·web include 두 줄, PATH_TARGETS 67 → 69 | `vitest.config.ts` |

`src/web/u3-hierarchy-people/SummaryLine.tsx`는 지웠다. 대시보드 밖에서 쓰는 곳이 없었다(계획 가정 확인). `boundary.tsx`는 바꿀 필요가 없었다. 자리 래퍼가 이미 `AssurancePlace`·`SavingsPlace`로 나뉘어 있었다. 서버·API·CSP·의존·ESLint 경계(메시지 52)는 바꾸지 않았다.

## 2. 결정과 편차

1. **진입 측정 2의 시점.** 계획은 뼈대(Step 2)만 넣은 뒤 재기로 했다. 실제로는 Step 2·4·5(셸 알림 그리기와 U2 좁은 메뉴까지)를 넣은 뒤에 쟀다. 그때 Node 22로 +1,342B였고 어림 +250B·멈춤 +500B보다 컸다. 매니페스트로 보니 진입에 새 모듈은 없었다(Popover·Alert·Grid·ExpandableSection은 이미 진입). 늘어난 몫은 JS 약 1,120B, CSS 약 190B(Node 26)였고, 이 단계까지 넣은 코드 양과 맞았다.
2. **진입이 목표 +1,400B를 넘음(+1,646B, Node 22).** 규칙대로 히어로 주별 표를 임시로 뺀 빌드를 먼저 쟀다. 표를 통째로 빼도 −252B였다. 지연 청크로 만들면 `import()`·로딩 줄·실패 줄과 [다시 시도]·문구 한 쌍이 진입에 더해지므로, 순효과가 −200B에 못 미친다고 판단해 `hero-table` 청크는 만들지 않았다. 대신 CSS를 줄였다(기본값과 같은 `flex-wrap: nowrap`·`flex-shrink`, 쓰지 않는 래퍼 클래스, 배지 줄 높이·tabular 등, 약 −70B). +1,800B 안이라 진행했다. 뒤 단위 몫은 4절이다.
3. **[설정] 개수 배지의 색(SC-4와 다름).** SC-4는 띠 경고 글자 색 + 띠 테두리를 정했다. 그런데 배지는 띠 위가 아니라 Cloudscape 일반 단추 안에 있다. 라이트에서는 흰 바탕이라 `#ffd180`은 대비가 맞지 않는다. 그래서 단추 글자 색을 따르는 `currentColor` 글자·테두리로 했다. 새 색 값은 없고, 채움 배지가 아니며, axe가 두 테마에서 0건이다.
4. **[설정] 단추 이름(A-5의 방법).** `aria-label`로 이름을 주자 axe가 `label-content-name-mismatch`(serious)를 냈다. 보이는 "12"가 이름에 들어 있지 않기 때문이다. 그래서 `aria-label`을 쓰지 않았다. 보이는 "설정"과 "12"는 `aria-hidden`으로 숨기고, `u2.top.settingsWithUnreadable` 전체를 시각 숨김 글자로 넣었다. 이름은 "설정, 읽지 못한 기록 12개" 그대로다.
5. **[설정]과 슬롯 행의 줄어듦(BR391.4, e2e에서 찾음).** 처음 e2e에서 영어 1024px 높이가 72px였다. [설정] 단추가 두 줄로 접힌 것이다. `.u2-top__settings`에 `flex-shrink: 0; white-space: nowrap`을 다시 넣었다. 또 검색 상자의 `width: 320px` 때문에 슬롯 행이 줄지 않고 오른쪽 창 밖으로 약 48px 넘쳤다(높이 시험으로는 보이지 않았음). 슬롯 행에 `min-width: 0`을 주고, e2e 한 줄 판정에 "마지막 항목의 오른쪽 끝 ≤ 창 폭"을 더했다. 줄이는 순서(검색 먼저)는 검색에 `flex-shrink: 20`을 주어 거의 그 순서가 되게 했다. 글자가 먼저 최소 4em까지 줄어드는 일은 없어졌다.
6. **Grid 경계는 912px가 아니라 "912px보다 넓을 때"(BR393.4와 다름).** e2e로 1px씩 재 보니, Grid 상자(거터 음수 여백 포함) 폭 912px에서는 쌓이고 913px부터 나란했다. Cloudscape의 `s` 경계가 `> 912`다. 시험은 913 나란함 / 912 쌓임으로 적었다. 대시보드 본문(칸 안쪽) 기준으로는 893px부터 나란하다.
7. **대시보드 세로 간격(BR393.6).** 지금 대시보드는 리드부터 자세한 숫자까지가 바깥 `SpaceBetween`의 한 항목(Fragment)이라, 그대로면 두 Grid 줄이 붙는다. 히어로·자세한 숫자·두 줄을 안쪽 `SpaceBetween size="l"`로 묶었다. 리드·특이점·첫 실행 안내는 지금 간격 그대로 두었다. 안내 카드가 없을 때 빈 항목이 간격을 두 번 만들지 않게 하려는 것이다. e2e는 그려진 칸 기준으로 20px 이상을 잰다. Grid 줄의 상자는 거터 여백 때문에 칸보다 위아래로 10px 넓다.
8. **Alert 묶음의 간격.** SC-6은 inline Alert 묶음을 `SpaceBetween`의 첫 자식으로 두라고 했다. 이렇게 하면 알림이 생기거나 사라질 때 화면 본문이 다른 트리 위치로 옮겨져 다시 마운트된다(대시보드 요청을 다시 보냄). 그래서 감싸개 안에 `[알림 묶음(Box margin bottom l), 본문]`을 늘 같은 위치로 두었다. 간격은 같은 20px이다.
9. **닫은 기록의 메모리 값.** BR392.3은 "쓰기에 실패하면 GuideProvider의 값"이었다. 구현은 닫을 때마다 저장을 시도하고, 성공 여부와 상관없이 `GuideProvider` 상태를 true로 둔다. 성공하면 저장소와 메모리가 같은 값이 되므로 결과는 같다. 저장소는 앱을 켤 때 한 번(`GuideProvider` 첫 상태) 읽는다.
10. **"조직 탐색 →" 문구 키와 시험 id.** 요약 줄 문구 6쌍(`u3.dashboard.summary.*`)을 지웠다. 링크 문구는 `u3.dashboard.summary.explore` → `u3.dashboard.orgs.explore`로 이름만 바꿨다(문구 같음). 시험 id는 `dashboard-summary-explore` → `dashboard-org-explore`다(U3 e2e를 함께 고침).
11. **조직 목록 머리 개수.** BR393.2는 "조직 수는 조직 목록(머리 개수)에 보인다"고 했다. 실제 머리 개수는 행 수라서 미분류 행까지 센다. 샘플에서는 "(3)"이고 조직 수 2와 다르다. 조직 수 2는 자세한 숫자 카드에 그대로 있다. U3 시험은 머리 "(3)"과 카드 값으로 옮겼다. 요청자 확인이 필요하면 5절에 적었다.
12. **표로 보기 단추 글자.** 표가 보일 때 단추는 U38 `TableViewToggle` 규칙대로 "차트로 보기"다. 히어로의 다른 쪽은 차트가 아니라 카드 4장이지만, 부품의 고정 문구를 따랐다(FD 4.3 "TableViewToggle의 문구 규칙을 따른다").
13. **새 문구.** 설계대로 7쌍을 더했다(`u2.top.realDataItem`은 `u2.top.mode.switch`와 같은 글이지만 키를 따로 두었다). gzip 중복 압축 때문에 합쳐도 줄어드는 바이트가 거의 없다.
14. **작업 중 실수(영향 없음).** 시험 파일을 고치는 중에 `sed -i … /dev/null` 명령을 한 번 실행했다. "regular file이 아님"으로 실패해 아무것도 쓰지 않았다. 그 뒤 파일 쓰기는 모두 파일 도구로만 했다.
15. **기준선 `npm test` 첫 실행.** 처음 실행은 기기 부하(평균 부하 80~99, 보안 에이전트 CPU) 때문에 Vitest 작업자가 뜨지 못해 26개가 실패했다(80분). 코드를 고치기 전에 `--maxWorkers=6`으로 다시 돌려 463파일 2,908개 통과, 줄 97.2%를 확인했다. 나중의 `npm run verify`는 부하가 내려간 뒤 기본 설정으로 통과했다.

## 3. 진입 묶음 (판정 Node 22, 한도 709,610B)

| 지점 | Node 26 | Node 22 | Node 22 증가 |
|---|---|---|---|
| 측정 1(고치기 전) | 704,729B | 705,405B | — |
| 측정 2(Step 2·4·5 뒤, 편차 1) | 706,036B | 706,747B | +1,342B |
| 측정 3(다 넣은 뒤, verify 빌드) | 706,357B | 707,051B | **+1,646B** |

- 목표 +1,400B보다 246B 크고, 멈춤 +1,800B 안이다. 남은 여유는 Node 22로 **2,559B**다.
- 주별 표 임시 제거 빌드는 706,752B(−252B)였다. 청크로 만들지 않은 이유는 편차 2다.
- 지연 청크(Node 22): `value-insights` 7,406B / 30,720B(기준선 7,354B, 금액 스타일·TintedBadge 사용 +52B), `anomalies` 3,444B, `briefing` 8,132B, `delta-chip` 1,021B. 모두 한도 안이고 정적 도달이 없다(`ok - not reached statically`). 진입 금지 문자열은 0건이다.
- Popover·Grid·Alert·ExpandableSection은 이미 진입에 있었다(빌드에서 `u3-evidence`·`grid-column` 확인). `TableViewToggle`은 이번에 처음 진입에 들어왔다.

**뒤 단위 몫(NFR8.394).** 목표를 넘은 246B만큼 기본 순서(U45 → U44)로 줄였다.

| 단위 | 원래 몫 | 조정 뒤 |
|---|---|---|
| U36 | +400 | +400 |
| U40 | +500 | +500 |
| U41 | +400 | +400 |
| U42 | +500 | +500 |
| U43 | +400 | +400 |
| U44 | +300 | +254 |
| U45 | +200 | 0 |
| 합 | 2,700 | 2,454 (여유 2,559에서 105 남음) |

## 4. 폭 어림과 실측 (functional-spec 4.1절, 영어, px)

실측은 e2e 4781 서버, Chromium, 영어, 가짜 `/status`(읽지 못한 기록 12)다.

| 항목 | 어림 1024 넓음 | 실측 1024 넓음 | 실측 1024 넓음 + 전환 실패 | 어림 900 좁음 | 실측 900 좁음 + 전환 실패 |
|---|---|---|---|---|---|
| 제목 "AIDLC Atlas" | 95 | 79 | 79 | 95 | 79 |
| 검색(줄어든 뒤) | 120 | 202.1 | 132.5 | 120 | 146.9 |
| 모드 글자 + (i) | 105 + 24 | 93.8 + 24 | 93.8 + 24 | 55 + 24 | 60 + 24 |
| 스위치 "Real data" | 95 | 100.5 | 100.5 | — | — |
| [Settings] (+ 배지) | 95 | 140.8 | 168.6(배지) | 115 | 168.6 |
| "12 unreadable records" | 64 | 99.3 | 숨김(배지로) | — | — |
| "Switch failed" + [Try again] | 64 + 80 | — | 61.4 + 71.5 | 64 + 80 | 65.3 + 71.5 |
| [▶ Start walkthrough] | 150 | 156.6 | 156.6 | 150 | 156.6 |
| 합 | 1,040(16 넘침) | 1,024(넘침 0) | 1,024(넘침 0) | 827 | 900(넘침 0) |

- [Settings]는 어림보다 약 45px(배지 포함 약 55px) 넓다(아이콘과 Cloudscape 단추 안쪽 여백). 제목·모드 글자는 어림보다 좁다.
- 검색이 먼저 줄어 세 경우 모두 한 줄 안에 들어간다. 검색은 최소 120px까지 가지 않았다. 넓은 모양 전환 실패 중 "읽지 못한 기록" 글자를 숨기는 규칙(BR391.4 (3))은 그대로 둔다. 숨기지 않으면 1024px에서 검색이 120px 밑으로 내려가야 한다(어림 약 −30px).
- 한 줄 판정(e2e): 900·1023·1024·1440 × (ko·en × 샘플+self·실제 × 읽지 못한 기록 12) 그리고 en × 전환 실패 × (샘플·실제)에서 표시줄 높이 ≤ 56px, 항목 위쪽 끝 차이 ≤ 8px, 마지막 항목 오른쪽 끝 ≤ 창 폭. 모두 통과했다.

## 5. 경로 커버리지

| 경로 | 목표 | 실측(단위 한정 실행) |
|---|---|---|
| `src/web/app-shell/top-bar-items.ts`(새, PATH_TARGETS, 소유 U39) | 95% | 줄 100%, 분기 100% |
| `src/web/u7-demo/sample-notice-storage.ts`(새, PATH_TARGETS, 소유 U39) | 95% | 줄 100%, 분기 100% |
| `src/web/app-shell/use-top-bar-narrow.ts`(경로 목표 밖) | — | 줄 100% |
| `src/web/u7-demo/SampleInfoButton.tsx`, `SampleNotice.tsx` | — | 줄 100% |
| 공유 경로 `u3-hierarchy-people/onboarding.ts`·`u8-reports-analytics/hero-format.ts`(소유 U12, 이번에 고치지 않음) | 95% | U12 한정 실행 100% |

- 명령은 `npx vitest run --coverage tests/u39-screens-shell-dashboard`, `npx vitest run --coverage tests/u12-dashboard-hero`다. 단위 한정 실행에서 전체 80% 임계값만 실패하는 것은 안내대로 시험 실패가 아니다.
- 이번에 고친 다른 파일은 PATH_TARGETS에 없다. PATH_TARGETS는 67 → 69다(`tests/u10-visual-kit/server/vitest-config.test.ts`에 69개 단언과 U39 한정 실행 단언을 더함).

## 6. 기존 시험의 단언 수 전/후와 바뀐 기대값

단언 수는 `grep -o 'expect(' <파일> | wc -l`로 셌다. 줄어든 파일은 없다.

| 파일 | 전 | 후 | 바뀐 기대값과 이유 |
|---|---|---|---|
| e2e `u3-hierarchy-people/hierarchy.spec.ts` | 57 | 57 | 조직 탐색 링크 id `dashboard-summary-explore` → `dashboard-org-explore`(요약 줄 삭제, 링크가 조직 목록 머리로 옮김) |
| e2e `u5-cost/cost.spec.ts` | 44 | 44 | 준비 신호 `dashboard-summary-line` → `dashboard-org-table` |
| e2e `u6-governance/governance.spec.ts` | 52 | 52 | 준비 신호 |
| e2e `u8-reports-analytics/reports.spec.ts` | 59 | 59 | 준비 신호 |
| e2e `u13-cost-report-charts/charts.spec.ts` | 47 | 47 | 준비 신호(2곳) |
| e2e `u14-polish-fixes/polish.spec.ts` | 42 | 42 | 준비 신호(4곳). 넓은 모양 설정 메뉴 단언은 그대로 |
| e2e `u21-polish-spread/spread-polish.spec.ts` | 24 | 24 | 준비 신호(목록 1·두 곳). 900px 시연 단추 한 줄 단언 그대로 녹색 |
| e2e `u37-style-foundation/spacing.spec.ts` | 10 | 10 | 준비 신호(2곳). 대시보드 컨테이너 간격 20px 판정 그대로 녹색 |
| e2e `u46-empty-states/empty-states.spec.ts` | 18 | 18 | 준비 신호 |
| `u5-cost/web/slots.test.tsx` | 31 | 31 | 준비 신호 |
| `u19-explorer-master-detail/web/guide-running.test.tsx` | 37 | 37 | 준비 신호 |
| `u3-hierarchy-people/web/dashboard.test.tsx` | 19 | 19 | 요약 줄 글자 단언 → 조직 목록 머리 "조직 목록 (3)"(편차 11), 카드 값 단언 그대로 |
| `u18-metric-cards-dashboard/web/dashboard.test.tsx` | 35 | 35 | 순서(요약 줄 대신 자세한 숫자가 히어로 다음, 감사 가능성 칸 더함), 준비 신호 2곳, 요약 줄 숫자 → 자세한 숫자 카드 값 "2 · 3 · 5 · 6 · 4 · 1", 링크 → 조직 목록 머리 링크(글자·href·이동 그대로) |
| e2e `u18-metric-cards-dashboard/dashboard.spec.ts` | 44 | 44 | 준비 신호, "1600×1000 히어로 + 요약 줄 스크롤 없이" → 히어로 기간 줄(`hero-period`), 시연 장면 1 → 조직 목록 |
| `u12-dashboard-hero/web/dashboard-layout.test.tsx` | 17 | 17 | 새 순서(제목 → 안내 → 히어로 → 자세한 숫자 → 의사결정 줄 → 조직 목록) |
| `u24-value-dashboard/web/dashboard-layout.test.tsx` | 18 | 18 | 새 순서, "오른쪽 열에 감사 가능성 → 절감 → 표" → "감사 가능성은 의사결정 줄, 절감은 조직 목록 줄의 오른쪽 칸"(자리 둘로 나눔) |
| e2e `u24-value-dashboard/value-dashboard.spec.ts` | 53 | 53 | 순서 목록, "1280px 오른쪽 열이 옆" → 감사 가능성 칸이 최근 의사결정 옆, 절감과 표 위쪽 끝이 같음. 1440px 폭 시험 그대로 녹색 |
| `u12-dashboard-hero/web/hero-slot.test.tsx` | 40 | 42 | "펼치면 포커스가 표 제목으로" → `aria-controls`, 카드가 사라짐, 포커스가 단추에 남음, 알림 줄 "표로 바뀜", 표 제목(BR394.2). 열·값 단언 그대로 |
| e2e `u12-dashboard-hero/dashboard-hero.spec.ts` | 39 | 41 | 키보드 전환: 표 제목 보임 + 단추에 포커스. 안내 닫기: `hero-heading` 포커스 → `hero` section 포커스 + 상자 높이 > 0(A-4). axe 묶음의 표 열기 확인을 "표 제목 보임"으로 |
| `u4-decisions-time/web/search-slots.test.tsx` | 18 | 18 | 바뀌지 않음(최근 의사결정 5줄 단언 그대로 녹색) |
| `u14-polish-fixes/web/kind-badge.test.tsx` | 14 | 14 | 바뀌지 않음(대시보드 최근 의사결정 단언이 없었음, 배지 무게는 새 시험이 봄) |
| `u14-polish-fixes/web/app-shell.test.tsx` | 13 | 13 | 등록 순서 시험에 `topBarItems` 단위를 더해 기대 배열이 늘어남(같은 순서 5의 등록 순서, 15의 데이터 모드 뒤) |
| `u14-polish-fixes/web/settings-menu.test.tsx` | 21 | 21 | 바뀌지 않음(넓은 모양 그대로) |
| `u21-polish-spread/web/settings-last-read.test.tsx` | 6 | 6 | 바뀌지 않음 |
| `u7-demo/web/sample-notice.test.tsx` | 15 | 15 | 바뀌지 않음(안내 글 `u7-sample-notice` 글자는 그대로이고 둘째 문장은 별도 요소) |
| `u7-demo/web/highlight.test.tsx` | 18 | 18 | 장면 1: `dashboard-summary-line` → `dashboard-org-table`, "강조됨: 조직 수 카드" → "강조됨: 조직 목록" |
| `u7-demo/web/role.test.tsx` | 22 | 22 | 준비 신호(3곳) |
| e2e `u7-demo/demo.spec.ts` | 37 | 38 | 장면 표 1의 선택자, 준비 신호 2곳, self 꺼짐에서 정보 단추도 없음 단언을 더함 |
| `u10-visual-kit/server/vitest-config.test.ts` | 84 | 89 | PATH_TARGETS 67 → 69, U39 한정 실행 시험 더함 |
| `u21-polish-spread/web/shell-width.test.tsx`(표 밖) | 8 | 8 | "리스너 없음" 단언을 질의별로 셈. 셸 폭 훅이 자기 목록(`max-width: 1023.98px`)을 구독하므로, 탐색 목록(`min-width: 1600px`)에 리스너가 0인지로 같은 뜻을 본다 |
| `u12-dashboard-hero/web/onboarding-card.test.tsx`(표 밖) | 16 | 16 | 포커스 대상 대역을 h2 → section `dashboard-hero`로 바꾸고, 포커스 id 기대값을 바꿈(A-4) |

## 7. 새 시험

| 파일 | 시험 수 | 시간(로컬) |
|---|---|---|
| `server/top-bar-items.test.ts` | 8 | 2ms |
| `server/sample-notice-storage.test.ts` | 6 | 2ms |
| `server/shell-contrast.test.ts` | 2 | 3ms |
| `server/messages.test.ts` | 3 | 2ms |
| `web/top-bar-narrow.test.tsx` | 6 | 17ms |
| `web/shell-notices.test.tsx` | 8 | 242ms |
| `web/top-bar-u2.test.tsx` | 10 | 1,059ms |
| `web/sample-info.test.tsx` | 9 | 1,144ms |
| `web/dashboard-layout.test.tsx` | 8 | 978ms |
| `web/hero.test.tsx` | 5 | 259ms |
| `web/recent-decisions.test.tsx` | 4 | 430ms |
| `web/savings.test.tsx` | 3 | 351ms |
| 단위·화면 합 | **72** | **약 4.5초** |
| e2e `shell-dashboard.spec.ts`(Chromium channel, 4781) | **13** | **12.8초**(항목별 합) |

- e2e 명세의 항목: 한 줄 3(불러오기 6회 × 4폭), 키보드 1, axe 5묶음 × 라이트·다크 5, 1440px 배치 1, Grid 경계 1, 샘플 안내 닫기·이동·새로 고침 1, 시연 장면 1 1. `beforeEach`는 PUT 가로채기 응답 머리와 서버 설정이 바뀌지 않았음을 매번 확인한다. 서버 설정에 쓰는 곳(`chooseSetting`, `request.put`)은 없다.
- 시험 데이터는 데모 기록과 지어낸 응답(`page.route`, 화면 시험 가짜)뿐이다. 바깥 모델·네트워크 호출은 없다.

## 8. 확인 결과

- `npm run verify` 끝까지 통과(종료 코드 0):
  - lint·형식·타입·샘플 감사 기록 검사 통과
  - Vitest 475파일 2,981개 통과(건너뜀 0), 줄 커버리지 97.17%(기준선 97.2%)
  - e2e 212개 통과(기준선 199 + 새 13)
  - check-bundle 통과(진입 706,357B Node 26)
- Node 22 check-bundle: 진입 707,051B, 청크 한도 안.
- `grep -c "message:" eslint.config.js` = 52(그대로), PATH_TARGETS 69.

## 9. CI 어림 (기준 U33 푸시 실행 43687248812)

- e2e 작업: 새 명세 항목별 시간 합 12.8초(로컬)다. 설계 어림 58초보다 짧고, 60초 선 안이라 명세를 나누지 않았다. 바꾼 기존 e2e는 기다리는 선택자만 바뀌어 시간 변화가 거의 없다.
- verify 작업: 새 Vitest 파일 시간 합 약 4.5초(로컬)다. 판정은 푸시 뒤 CI 로그(두 Node 가운데 긴 쪽)로 한다(cicd-pipeline.md 2절).

## 10. 요청자 확인이 필요한 것

1. 진입 +1,646B(목표 +1,400B 초과, 멈춤선 안). 뒤 단위 몫 조정(U45 0, U44 +254)을 받아들일지.
2. Grid 경계가 "912px보다 넓을 때"인 것(편차 6)을 BR393.4의 뜻으로 받아들일지.
3. 조직 목록 머리 개수가 미분류 행을 포함해 조직 수와 다른 것(편차 11). 첫 화면에서 조직 수 2를 보이게 할지는 FD 판단이다.
4. [설정] 배지 색을 `currentColor`로 바꾼 것(편차 3)과 이름을 시각 숨김 글자로 준 것(편차 4).

이 절의 1·3은 아래 "검토 반영"에서 요청자가 정했다. 위 3·4절의 진입 숫자와 몫 표는 검토 반영 전 값이다. 지금 값은 아래 표다.

## 검토 반영

자문 코드 검토는 READY에 Minor 7건이었다.

### 요청자 결정

1. 진입 +1,646B와 뒤 단위 몫 조정(U45 0, U44 +254)을 받아들인다.
2. 조직 목록 머리 개수는 행 수(미분류 포함) 그대로 둔다(편차 11 유지).
3. 히어로 전환 단추는 표가 보일 때 "카드로 보기"라고 한다.
4. 검토 반영 뒤 진입이 +1,828B로 멈춤선 +1,800B를 넘었다. 요청자가 A를 골랐다: 기능을 바꾸지 않는 두 가지를 줄이고 다시 잰다.
   - 본문 감싸개를 정적 `tabIndex={-1}`로 되돌린다(`outline: none`은 유지).
   - 메뉴의 데이터 항목은 새 키 `u2.top.realDataItem` 대신 같은 글인 `u2.top.mode.switch`를 쓴다.

### 지적별 반영

| 지적 | 바꾼 것 | 시험 |
|---|---|---|
| Minor 1 | [설정]에 개수 배지가 붙을 때마다 메뉴에 "읽지 못한 기록 N개"(설정 화면으로)가 있다. 넓은 모양의 전환 실패 중에도 있다. `TopBar.tsx`에서 `unreadable={badge}`로 바꿨다. 넓은 모양에 글자가 있을 때는 항목이 없다 | `top-bar-u2.test.tsx`: 넓은 모양 전환 실패 시험의 메뉴 기대값에 항목과 href를 더하고, "글자가 있으면 항목 없음" 시험을 새로 더했다 |
| Minor 2 | 이름이 보이는 글자로 시작한다: `u2.top.settingsWithUnreadable` = "설정 {count}, 읽지 못한 기록 {count}개" / "Settings {count}, {count} unreadable records". `aria-label`은 계속 쓰지 않는다 | 화면 시험의 이름 기대값, `messages.test.ts`의 쌍과 "보이는 글자로 시작" 시험(새), e2e 키보드 시험의 이름 |
| Minor 3 | `TableViewToggle`에 선택 prop `otherView?: 'chart' \| 'cards'`(기본 `chart`, 기존 호출 그대로)를 더했다. 새 문구는 `u10.visual.tableView.showCards`("카드로 보기" / "View as cards")와 `nowCards`("카드로 바뀜" / "Now showing cards")다. `HeroSlot`은 `cards`를 넘긴다 | `table-view-toggle-cards.test.tsx`(새, 3개: 기본 chart 그대로, ko cards, en cards), `hero.test.tsx` 기대값 "카드로 보기"·"카드로 바뀜", `messages.test.ts` 새 키 시험. U38 `table-view-toggle.test.tsx`는 고치지 않고 녹색이다 |
| Minor 4 | 문구로만 다루는 지적이라 코드 변경 없음 | — |
| Minor 5 | 감싸개에 클래스 `atlas-shell-content`를 달고 `top-bar.css`에 `.atlas-shell-content:focus { outline: none; }`를 더했다. `tabIndex={-1}`는 정적이다(trim A). 탭 순서에는 들어가지 않는다. 브라우저는 `tabindex=-1` 요소를 마우스로 누르면 포커스를 주지만, 링이 없어 눈에 보이는 변화는 없다 | `shell-notices.test.tsx`: h1이 없는 화면의 대체 포커스 시험에 단언 셋을 더했다(정적 `tabindex=-1`, 포커스 뒤에도 `-1`, 클래스). 감싸개 시험의 클래스 기대값은 `atlas-shell-content`다. `shell-contrast.test.ts`에 `outline: none` 규칙 시험을 더했다 |
| Minor 6 | 정보 단추에 `aria-haspopup="dialog"`와 `aria-expanded`를 붙였다. Cloudscape Popover는 열림 상태를 알려 주는 값이나 콜백이 없다. 그래서 Popover가 열린 동안만 그리는 내용 부품(`InfoText`)이 그려지고 사라질 때 상태를 바꿔 맞춘다 | `sample-info.test.tsx`: haspopup, 열기 전 false, 연 뒤 true, Escape 뒤 false |
| Minor 7 | U18 e2e의 1600×1000 첫 화면 시험에 "자세한 숫자 머리가 화면 안에 보인다"(`toBeInViewport`)를 더했다(단언 44 → 45) | 같은 파일 |

### 단언 수(검토 반영 뒤)

| 파일 | 단언 수 |
|---|---|
| `web/top-bar-u2.test.tsx` | 31(11개 시험) |
| `web/shell-notices.test.tsx` | 22 |
| `web/sample-info.test.tsx` | 31 |
| `web/hero.test.tsx` | 21 |
| `web/table-view-toggle-cards.test.tsx`(새) | 11 |
| `server/messages.test.ts` | 17 |
| `server/shell-contrast.test.ts` | 9 |
| e2e `u39-screens-shell-dashboard/shell-dashboard.spec.ts` | 62 |
| e2e `u18-metric-cards-dashboard/dashboard.spec.ts` | 45(기준선 44) |

- trim A에서는 감싸개 시험의 "tabindex 붙였다 지우기" 단언 둘을 정적 속성과 클래스 단언으로 바꿨다. 파일의 단언 수는 그대로다.
- `messages.test.ts`의 데이터 항목 행은 재사용 키 `u2.top.mode.switch`를 보고, 옛 키가 없다는 단언을 하나 더했다.
- 기존 시험에서 단언을 지운 곳은 없다.

### 확인 결과

- `npm run lint`·`npm run typecheck` 통과.
- `npm run verify` 끝까지 통과(종료 코드 0):
  - Vitest 476파일 2,988개 통과, 건너뜀 0, 줄 커버리지 97.17%
  - e2e 212개 통과
  - check-bundle 통과
- U39 단위·화면 시험은 79개, 시간 합 약 4.5초다.
- `TableViewToggle.tsx`·`SampleInfoButton.tsx`·새 순수 파일 둘은 커버리지 100%다.

### 진입 묶음(검토 반영 뒤, `npm run build` 뒤)

| 지점 | Node 26 | Node 22 | Node 24 | Node 22 증가 |
|---|---|---|---|---|
| 검토 반영 전(측정 3) | 706,357B | 707,051B | — | +1,646B |
| 검토 반영 직후 | 706,548B | 707,233B | 707,233B | +1,828B(멈춤선 초과) |
| trim A 뒤(최종) | 706,496B | 707,177B | 707,177B | **+1,772B** |

- 최종 남은 여유는 Node 22·24 모두 **2,433B**다(한도 709,610B).
- 목표 +1,400B를 넘은 372B만큼 뒤 단위 몫을 기본 순서(U45 → U44)로 줄였다.
- trim A의 효과는 −56B였다. 감싸개 코드와 키 하나를 줄인 몫이다.

| 단위 | 원래 몫 | 검토 반영 전 조정 | 최종 조정 |
|---|---|---|---|
| U36 | +400 | +400 | +400 |
| U40 | +500 | +500 | +500 |
| U41 | +400 | +400 | +400 |
| U42 | +500 | +500 | +500 |
| U43 | +400 | +400 | +400 |
| U44 | +300 | +254 | +128 |
| U45 | +200 | 0 | 0 |
| 합 | 2,700 | 2,454 | 2,328(여유 2,433에서 105 남음) |

- 진입 여유가 줄어 U44(조직 브리핑 요약)는 +128B 안에서 해야 한다. 넘치면 지연 청크로 빼야 한다. U45는 진입을 쓰지 않는다(Could 단위).
