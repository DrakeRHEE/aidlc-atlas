# 성능 설계 — U42 u42-screens-lists-settings

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/performance-requirements.md`(NFR1.421·1.422, NFR8.421~8.424, NFR3.421·3.422, 검토 반영판)
> - 기능 설계 `functional-design/{rules,frontend-components}.md`(BR422·BR424·BR425)
> - 지금 코드
>   - `vite.config.ts` 그룹: `briefing-settings`는 `settings/`에서 `boundary.tsx`와 통제 파일을 뺀 것이다. `briefing-controls`는 `BriefingControls.tsx`·`ConsentModal.tsx`·`consent-messages.ts`다. `governance-plugins`, `value-insights`, `explorer-panel`이 있다. `GovernanceSlots`는 진입이다.
>   - `BriefingSettingsPart.tsx` `useControls`(244~259, 실패를 삼킴)
>   - `u1.css` `.u1-explorer-body`(`align-items: flex-start`), `.u1-explorer-tree-pane`(280px)
> - U36 실측(Node 22·24): 진입 705,807B, `briefing-settings` 3,742B, `briefing-controls` 3,610B

## PD-1. 진입 묶음 (NFR8.421)

판정선은 기준 + 500B다. 지금 기준이면 706,307B다.

| 진입에 드는 것 | 자리 | 어림 |
|---|---|---|
| `FieldWidth` 부품과 class | `src/web/app-shell/visual/FieldWidth.tsx`, `visual-kit.css` | +80~140B |
| 토큰 두 줄 | `visual/tokens.css`(진입 CSS). `tokens.ts`는 진입이 아니다(검토 Minor 1). 시험과 빌드만 쓴다 | +40~60B |
| 설정 화면의 읽기 주기 `Form`, 출처 추가·읽기 주기의 `FieldWidth` 감싸기 | `src/web/u2-ingestion/SettingsPage.tsx` | +40~100B |
| 프로젝트 카드 버전 배지 `Badge` → `TintedBadge` | `src/web/u6-governance/slots/GovernanceSlots.tsx` | ±20B |
| 통제 모듈 불러오기의 기억·실패 지우기(PD-3) | `src/web/u11-briefing/settings/boundary.tsx`(진입, 검토 Major 2) | +30~60B |
| **합계** | | **+190~380B** |

`visual/index.ts`가 `FieldWidth`를 다시 내보낸다. 진입 부품이라 괜찮다. `FieldWidth`는 `tokens.ts`를 가져오지 않고 class 이름만 쓴다. 그래야 토큰 표가 진입에 끌려오지 않는다.

## PD-2. 지연 청크 (NFR8.422~8.424)

| 청크 | 바뀌는 것 | 지금 | 어림 | 한도 |
|---|---|---|---|---|
| `briefing-settings` | 폼이 모듈 부품을 순서대로 그림, 폼 상태 끌어올림, 불러오기 상태 셋(PD-3), periodLimit 오류 매핑, `FieldWidth` 넷 | 3,742B | 3,950~4,200B | 4,096B |
| `briefing-controls` | 부품 다섯으로 나눠 내보냄, [상한 저장]과 그 PUT 없앰 | 3,610B | 3,500~3,700B | 4,096B |
| `governance-plugins` | `Cards` variant, `TintedBadge` 사용 | 15,546B | ±100B | 61,440B |
| `value-insights` | 기준선 입력 셋의 `FieldWidth` 감싸기 | 7,596B | +30~60B | 30,720B |
| 탐색(React.lazy) | IntentList의 filter 자리, 안내·찾지 못함 줄 이동 | — | ±50B | (이름 있는 한도 없음) |

**부품이 어디에 그려지나(검토 Minor 3).** `PeriodLimitField`는 상한 입력과 그 오류 문구를 직접 그린다. 문구 키는 통제 청크의 `consent-messages.ts`다. 설정 부분은 오류 이유 코드(`not-positive`·`invalid`)만 넘긴다. `limitOf`·`needsConsent`도 통제 모듈에 있다. 그래서 상한에 관한 글자와 판정은 처음부터 통제 청크 몫이다. 어림이 바뀐다. `briefing-settings`는 3,850~4,050B, `briefing-controls`는 3,650~3,900B다. 둘 다 한도에 가깝다.

**`briefing-settings`가 넘으면(기본 길, 묻지 않음):** PUT 본문 만들기(`saveBodyOf(formValues, settings, consent)`)와 400 필드 오류 매핑을 통제 모듈로 옮긴다. 폼은 불러온 모듈 객체의 이 함수들을 부른다. 옮긴 뒤 둘 가운데 하나라도 4,096B를 넘으면 멈추고 묻는다. 진입·청크 숫자는 코드 생성 첫 빌드에서 바로 잰다(U43 선례: 어림보다 실측이 컸음).

## PD-3. 통제 모듈 불러오기 상태 (NFR1.422, NFR6.421)

- 설정 부분의 `useControls`를 상태 셋으로 바꾼다.
  - loading: 시작값
  - loaded: 모듈 객체를 가짐
  - failed: 실패
- 진입 경계(`settings/boundary.tsx`)가 넘기는 불러오기 함수를 부른다. 지금 이 함수는 `() => import(...)` 한 줄이라 기억도 실패 처리도 없다(검토 Major 2). U42가 바꾼다. 약속 하나를 모듈 수준에 기억하고, 실패하면 기억을 지운다(U43 GlossaryPopover와 같은 방식). 그래서 두 번째 부르기가 새로 불러온다.
- 브라우저가 실패한 모듈 주소를 같은 문서에서 다시 받지 않을 수 있다. 그래서 [다시 시도]가 또 실패하면 안내를 '페이지를 새로 고쳐 다시 시도해 주세요'로 바꾼다. `LazyPlace`는 시도마다 새 `lazy`를 만들지만 같은 한계를 갖는다.
- failed면 브리핑 컨테이너 안에 안내와 [다시 시도]를 보인다. 콘솔에 오류 이름을 남기지 않는다.
- **failed일 때 [저장](검토 Minor 4):** 통제 모듈 없이도 프로필·리전·모델은 저장할 수 있어야 한다(U36에서 되던 일). 그래서 failed면 [저장]을 켠다. 이때 [저장]은 상한을 빼고 프로필·리전·모델만 보낸다. 켜진 채 받는 곳을 바꾸는 저장은 동의 모달이 필요한데, 모달은 통제 모듈 안에 있다. 그래서 그 경우에만 '브리핑 설정 일부를 불러오지 못해 지금은 받는 곳을 바꿀 수 없습니다'를 보이고 저장하지 않는다. 꺼진 채이거나 받는 곳이 그대로면 저장된다.
- loading이면 스위치·상한·동의 줄 자리에 불러오는 중 표시가 있고, [저장]은 꺼져 있다. 그래서 정상 경로의 PUT에는 늘 상한이 실린다.
- change: 2026-11-18 요청자 A, 청크 넘침 — `briefing-settings`가 기본 길로 옮긴 뒤에도 4,200B(한도 4,096B)여서 문구를 줄였다. 첫 실패 안내는 진입의 `u2.lazy.failed`('이 부분을 불러오지 못했습니다' / 'This part could not be loaded')를 다시 쓴다. 두 번째 실패는 '페이지를 새로 고쳐 주세요' / 'Reload the page'이다. failed에서 받는 곳을 바꾸려 할 때는 '지금은 받는 곳을 바꿀 수 없습니다' / 'The recipient cannot change now'이다. 뜻은 위 세 문장과 같다. 이어 요청자 A(새 코드 줄이기)로 설정 부분 코드를 줄여 4,088B가 되었다(Node 22·24).

## PD-4. 화면 크기 (NFR3.421·3.422)

- **토큰(검토 Minor 1)**
  - `tokens.ts`의 `TOKEN_TABLE`에 크기 묶음 `size: { field: '30rem', explorerTree: '20rem' }`를 더한다.
  - `tokenVariables()`가 `--atlas-size-field`·`--atlas-size-explorer-tree` 두 줄을 더 만든다. `tokens.css`는 그 출력과 같아야 한다(지금 U37 시험).
  - U37 `tokens.test.ts`의 개수 단언 15 → 17은 기대값 이동이다. 이유를 코드 요약에 적는다.
  - 이름은 표의 규칙을 따라 `--atlas-size-*`이다. 앞 문서의 `--atlas-field-width`·`--atlas-explorer-tree-width`는 이 이름으로 읽는다.
- **`FieldWidth`(검토 Minor 7)**
  - `<div className="atlas-field-width" data-testid="field-width">{children}</div>`다.
  - class는 `width: var(--atlas-size-field); max-width: 100%`이다.
  - 감싸는 것은 `FormField` 안의 입력 부품 하나다(`FormField` 전체가 아님). 그래서 이름·설명·오류 글자는 컨테이너 폭을 쓰고, 입력 상자만 480px이다. 숫자 옆 보조 글자('기간: 최근 1일')는 `FormField`의 `secondaryControl` 또는 `description`에 둔다.
  - Cloudscape `Input`·`Select`·`Autosuggest`는 부모 폭을 채우므로, 트리거가 감싼 요소의 폭이 된다.
- **트리 칸(검토 Major 3)**
  - `.u1-explorer-tree-pane`의 `width`는 `var(--atlas-size-explorer-tree)`다.
  - `border-inline-end`는 `1px solid var(--atlas-shell-border)`다. 이 토큰은 `semantic-colors.css`의 셸 구조 테두리 색(`#8c8c94`, 두 테마 공통, 상단 표시줄 테두리에 씀)이고, 같은 '구조를 나누는 선'의 뜻이라 다시 쓴다. 새 색 토큰은 만들지 않는다. 장식 선이라 대비 기준(3:1)의 대상은 아니다.
  - `.u1-explorer-body`는 `align-items: stretch`다.
  - **정적 시험(검토 Minor 1):** U37 `static-styles.test.ts`·`style-rules.ts`는 `width`·`border`를 읽지 않는다. 그래서 이 두 값은 그 시험의 대상이 아니다. 대신 U42 시험이 u1.css에 px 너비 글자가 없고 `var(--atlas-size-explorer-tree)`를 쓰는지 단언한다.

## PD-5. ADR-U42-1 — 정한 것과 버린 대안

| 정한 것 | 버린 대안 | 까닭 |
|---|---|---|
| 통제 모듈이 부품 다섯을 내보내고, 폼이 순서대로 그림 | 통제 부분을 설정 청크로 합침 | 설정 청크에 354B만 남는다 |
| 넘치면 상한 상태·검사·본문 만들기를 통제 청크로 | 설정 청크 한도를 올림 | 팀 관행(넘치면 지연 청크로, 한도는 올리지 않음) |
| `FieldWidth` 부품 하나 | 화면마다 class | 대상이 네 파일이라 한 곳에서 같은 폭을 보장 |
| 탐색 본문 `stretch` | 트리 칸에 고정 높이 | 내용 길이와 상관없이 선이 칸 높이 전체가 됨 |
| 구분선 색은 `--atlas-shell-border` 다시 쓰기 | 새 구분선 색 토큰 | 같은 '구조 선'의 뜻이고, 새 색은 겹침 조건(U28)을 다시 재야 함 |
| 동의 필요 판정은 GET의 `consent.state` + 받는 곳 바뀜 | 서버 `consentStateOf`를 웹으로 옮김 | 묶음 판은 서버만 안다. 웹이 다시 재면 어긋난다 |

## PD-6. 탐색 표의 filter 자리 (BR424.1, 검토 Minor 5)

- **`IntentList` 새 속성:** `notice?: ReactNode`를 받아 `Table`의 `filter`로 넘긴다. Cloudscape 3.0.1407은 필터 UI가 없어도 `filter`가 있으면 그린다. DOM 순서는 표 머리 → 안내 → 줄이다.
- **불러오는 중:** 표를 흐리게 하는 `atlas-dimmed`·`aria-busy`는 줄 영역에만 걸고, 안내에는 걸지 않는다. 안내가 함께 흐려지지 않게 한다.
- **0건:** 아무것도 고르지 않았는데 인텐트가 0건이면 안내와 표의 `empty` 상태가 겹친다. 이때는 `empty`(지금 U46 문구)만 보이고 filter 안내는 숨긴다.
