# 화면 부품 — U39 u39-screens-shell-dashboard

> 입력: `functional-spec.md`(2~5절), `rules.md`(BR391~BR396), `inception/refined-mockups/mockups.md`(0.3·0.4, 1·2절), 지금 코드(functional-spec.md 3절의 표), U38 부품(`TableViewToggle`, `TintedBadge`, `DecisionKindBadge`), U37 토큰(`tokens.css`의 간격·글자 값). 이 판은 자문 검토(NOT-READY) 뒤에 고친 판이다.

## 1. 부품과 바뀜

| 부품 | 위치(소유) | 바뀜 | 규칙 |
|---|---|---|---|
| 등록 표 | `src/web/app-shell/registry.ts` | `UnitRegistration`에 선택 필드 `topBarItems?: readonly { id, component, order }[]`를 더함. 지금 `topBar`·`topBarOrder`는 그대로 | BR391.6 |
| `useTopBarNarrow()` (새 훅) | `src/web/app-shell/`(셸) | `matchMedia('(max-width: 1023.98px)')` 값과 change 구독. 없거나 오류면 false(넓음). 셸과 U2가 쓴다 | BR391.1 |
| 셸 상단 표시줄 | `app-shell/ShellLayout.tsx`, `top-bar.css` | `topBar`와 `topBarItems`를 한 목록으로 정렬. 데이터 모드 글자가 좁으면 "샘플"/"실제"(새 문구 키 둘). 표시줄 줄바꿈 없음, 자르지 않음 | BR391.2·391.4·391.6 |
| 셸 알림 | `app-shell/ShellLayout.tsx` | 알림 항목에 `placement`·`dismissible`·`onDismiss`를 더함. `inline` 항목은 `notifications` 칸이 아니라 `content` 안 맨 위(전환 중 표시와 화면 본문 앞)에 `Alert`로 그림. 닫기 단추 이름은 `u1.shell.error.dismiss`. 닫은 뒤 포커스를 본문의 첫 `h1`(없으면 본문 영역)로 옮김 | BR392.3·392.4 |
| U2 상단 조작 | `u2-ingestion/TopBar.tsx`, `u2.css` | 좁으면 스위치·"읽지 못한 기록"을 숨기고 설정 메뉴에 "데이터" 묶음(체크 "실제 데이터")·"읽지 못한 기록 {count}개" 항목(`u2.top.unreadable`), [설정]에 개수 배지와 이름(`u2.top.settingsWithUnreadable`). 넓은 모양에서 전환 실패 중이면 같은 배지·이름을 쓰고 글자를 숨김. 결과 표시·읽지 못한 기록 글자는 최소 4em 줄임표. `.u2-top` 줄바꿈 없앰, 쓰지 않는 CSS 지움 | BR391.2·391.3·391.4·391.5 |
| U3 검색 | `u3-hierarchy-people/u3.css` | 폭 320px 기본, 120px까지 줄어듦 | BR391.4 |
| U7 정보 아이콘 (새) | `u7-demo/`(`topBarItems` 순서 16) | Cloudscape `Popover`(`triggerType="custom"`, 아래, medium, 포털 없음). 트리거는 다른 상단 조작과 같은 날 단추(`--atlas-shell-text`, 포커스 `--atlas-shell-focus`) 안의 `Icon name="status-info"`(currentColor). 이름 "샘플 안내 보기", 내용 `u7.notice.self` | BR392.2 |
| U7 샘플 안내 | `u7-demo/SampleNotice.tsx`, `guide-state.tsx` | `placement: 'inline'`, `dismissible`, 닫은 기록 localStorage `atlas.sampleNotice.dismissed`(U3 onboarding과 같은 읽기·쓰기 모양). 쓰기 실패면 `GuideProvider` 안의 값으로 앱 실행 동안 닫힘 | BR392.1·392.3 |
| U7 시연 장면 1 | `u7-demo/scenes.ts`, `u7-demo/messages.ts` | 선택자 `dashboard-summary-line` → `dashboard-org-table`. 강조 이름·말 ko·en(functional-spec.md 4.4절) | BR393.2 |
| U3 대시보드 | `u3-hierarchy-people/Dashboard.tsx` | 새 순서, 요약 줄 없앰, 자세한 숫자를 히어로 다음으로, 두 줄 Grid(`{ default: 12, s: 8 }` / `{ default: 12, s: 4 }`), 자리 `dashboard.assurance`·`dashboard.savings`. 칸의 부품을 늘이지 않음 | BR393.1~393.6 |
| U3 조직 목록 | `Dashboard.tsx` `OrgTable` | 머리 actions에 "조직 탐색 →" 링크(지금 요약 줄의 것과 같은 목적지·문구 키) | BR393.2 |
| U3 자세한 숫자 | `u3-hierarchy-people/DetailedNumbers.tsx` | `ExpandableSection variant="inline"`, 접힘 기본, 내용 그대로 | BR393.3 |
| U3 요약 줄 | `u3-hierarchy-people/SummaryLine.tsx` | 대시보드에서 그리지 않음. 다른 곳에서 쓰지 않으면 파일과 그 문구 키를 지운다("조직 탐색" 링크 문구 키는 조직 목록이 계속 씀). 단언은 새 위치로 옮김(functional-spec.md 5절) | BR393.2 |
| U3 자리 주인 표 | `u3-hierarchy-people/slots.tsx` `SLOT_OWNERS` | `dashboard.right-column` 대신 `dashboard.assurance`·`dashboard.savings`(u10) | BR393.4 |
| U8 히어로 | `u8-reports-analytics/HeroSlot.tsx` | `h2` 시각 숨김, 기간 줄을 카드 아래 small로, ExpandableSection → `TableViewToggle`(카드 자리 ↔ 주별 표, 표 제목 h3 그대로) | BR394.1~394.3 |
| U4 최근 의사결정 | `u4-decisions-time/slots/NumberSlots.tsx` | 줄 구조: 배지(링크 밖) → 사람(normal) → 단계 링크(`Link variant="secondary"`, 이름 "단계 (단위)") · 인텐트(보조, small) → 시각(오른쪽, 보조). 1440px에서 한 줄, 좁으면 두 줄까지 넘어감(줄임표 없음) | BR395.1·395.2 |
| U10 자리 등록 | `u10-value-insights/register.ts`·`boundary.tsx` | ListSlot 항목 둘 → NumberSlot 둘(`dashboard.assurance`, `dashboard.savings`) | BR393.4 |
| U10 절감 추정 | `u10-value-insights/SavingsCard.tsx` | 금액 metric 토큰 + `atlas-number`, 배지 `TintedBadge`(중립, 시험 id 그대로) | BR396.1·396.2 |
| README | `README.md` | 샘플 안내 설명과 수동 확인 문구 | BR392.5 |

- 모든 글자는 React 글자 자식이다. 새 색·간격 값은 없고 U37 토큰과 Cloudscape 부품만 쓴다(NFR12).
- 새 라이브러리·아이콘 팩은 없다. 아이콘은 Cloudscape `Icon`뿐이다(SG-12).
- 셸은 어느 단위도 가져오지 않는다. U3은 U8·U10·U11을 가져오지 않고 자리로 받는다(지금 경계 그대로).

## 2. 상태와 데이터

- 폭 상태: `useTopBarNarrow()` 하나다. 같은 렌더에서 셸과 U2가 같은 값을 본다.
- 데이터 모드·읽지 못한 기록 수·전환 상태: 지금 `/status`와 셸·U2 상태 그대로다(새 요청 없음).
- 닫은 기록: localStorage 한 키다. 읽기는 그릴 때 한 번, 쓰기는 닫을 때 한 번이다. 쓰기에 실패하면 U7 `GuideProvider`의 값으로 앱 실행 동안 기억한다(화면을 옮겨도 남음).
- 히어로 보기 상태: 카드·표 가운데 지금 보이는 쪽을 HeroSlot 안의 상태 하나로 든다(화면을 떠나면 카드로 돌아감, 지금 펼침과 같음).
- 대시보드 데이터: 지금 요청 그대로다. 요약 줄이 쓰던 `/dashboard` 값은 조직 목록과 자세한 숫자가 계속 쓴다.

## 3. 상호작용

| 동작 | 결과 |
|---|---|
| 창을 1024px 미만으로 줄임 | 표시줄이 좁은 모양으로 다시 그려짐. 열려 있던 설정 메뉴는 닫힘(ButtonDropdown 기본) |
| 좁은 메뉴의 "실제 데이터" | 지금 스위치와 같은 저장·전환. 전환 중·실패 표시는 표시줄에 |
| 좁은 메뉴의 "읽지 못한 기록 N개" | 설정 화면으로 이동 |
| (i) | 안내 Popover 열림·닫힘(Escape, 바깥 누름) |
| Alert [x] | 사라지고 닫은 기록 저장. 포커스는 본문 첫 `h1`로 |
| 히어로 [표로 보기] | 카드 자리가 주별 표로 바뀜. 포커스는 단추에 남고 알림 한 줄(U38) |
| ▸ 자세한 숫자 | 카드 9장 펼침·접힘 |
| 조직 목록 "조직 탐색 →" | 조직 탐색 화면(지금 요약 줄 링크와 같음) |

## 4. 접근성

- [설정] 단추 이름에 읽지 못한 기록 수가 들어간다("설정, 읽지 못한 기록 2개"). 배지 숫자는 이름과 겹쳐 읽히지 않게 화면 읽기에서 숨긴다.
- (i) 단추 이름은 "샘플 안내 보기"다. 포커스 윤곽은 다른 상단 조작과 같은 `--atlas-shell-focus`다. 아이콘은 단추 글자 색을 따라 라이트·다크 모두 어두운 띠 위에서 보인다. Popover는 포털 없이 상단 표시줄(header 랜드마크) 안에 그린다(U21 선례). 내용은 글자다.
- Alert는 Cloudscape `Alert`(info)이고 닫기 단추 이름은 `u1.shell.error.dismiss`("닫기" 문구)다. 이름 없는 단추가 없다.
- 줄임표로 줄어든 상단 표시줄 글자(결과 표시, 읽지 못한 기록)는 전체 글자를 그 요소의 접근 이름으로 남긴다.
- 히어로 `h2`는 시각 숨김으로 남아 section 이름이 된다. 랜드마크·제목 순서(h1 → h2)가 지금과 같다.
- 최근 의사결정 줄의 단계 링크 이름은 "단계 (단위)" 전체이고, 좁으면 글자가 다음 줄로 넘어가 눈으로도 전체를 읽는다.
- 대시보드 두 줄은 DOM 순서와 보이는 순서가 같다(왼쪽 → 오른쪽, 위 → 아래).
- axe는 등급과 상관없이 0건이다(라이트·다크, 넓은·좁은 표시줄, 메뉴 열림, Popover 열림, Alert 보임, 대시보드).

## 5. 문구 (ko / en, 새 것과 바뀐 것)

| 자리 | 키 | ko | en |
|---|---|---|---|
| 좁은 데이터 모드 글자(샘플) | `u1.shell.dataModeShort.demo` | 샘플 | Sample |
| 좁은 데이터 모드 글자(실제) | `u1.shell.dataModeShort.real` | 실제 | Real |
| 메뉴 "데이터" 묶음 제목 | `u2.top.dataGroup` | 데이터 | Data |
| 메뉴 데이터 모드 항목 | `u2.top.realDataItem` | 실제 데이터 | Real data |
| [설정] 단추 이름(N > 0) | `u2.top.settingsWithUnreadable` | 설정, 읽지 못한 기록 {count}개 | Settings, {count} unreadable records |
| (i) 단추 이름 | `u7.notice.open` | 샘플 안내 보기 | Show the sample notice |
| Alert 둘째 문장 | `u7.notice.reopenHint` | 상단 표시줄의 정보 아이콘으로 다시 볼 수 있습니다. | You can open it again from the info icon in the top bar. |
| 시연 장면 1 강조 이름·말 | `u7.scene.1.highlight`·`notes` | functional-spec.md 4.4절 | 같은 곳 |

- 그대로 쓰는 문구: `u1.shell.dataMode.*`, `u2.top.unreadable`("읽지 못한 기록 {count}개" / "{count} unreadable records", 메뉴 항목에도 씀), `u7.notice.self`, `u1.shell.error.dismiss`(Alert 닫기), 요약 줄의 "조직 탐색" 링크 문구(조직 목록 머리에서 씀).
- 대시보드에서 쓰지 않게 되는 요약 줄 문구 키는 다른 곳에서 쓰지 않으면 지운다(ko·en 쌍 시험도 같이 맞춤). 키 이름은 코드 생성에서 지금 이름 규칙에 맞춰 확정한다.
