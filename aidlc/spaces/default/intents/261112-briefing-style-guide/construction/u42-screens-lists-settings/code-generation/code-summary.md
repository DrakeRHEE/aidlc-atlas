# 코드 요약 — U42 u42-screens-lists-settings

> 입력: 승인된 `code-generation-plan.md`(Step 1~10), `unit-test-instructions.md`, 기능 설계 `rules.md`(BR421~BR426), NFR 설계(PD-1~PD-6, SD-1~SD-5, LC-1~LC-14), 인프라 설계(`infrastructure-specification.md` 3절, `cicd-pipeline.md` 2절). 시험 방식은 Testing Contract의 test-after다. 층마다 구현한 뒤 같은 단위 안에서 시험을 쓰고 돌렸다.
>
> 요청자 선택(이 단계): 2026-11-18 **문구 줄이기 A**, 이어서 **새 코드 줄이기 A**(아래 3절).

## 1. 만든 것

- **토큰과 FieldWidth(진입)**
  - `tokens.ts`에 크기 묶음 `size: { field: '30rem', explorerTree: '20rem' }`, `sizeVar()`를 더했다. `tokenVariables()`가 `--atlas-size-field`·`--atlas-size-explorer-tree`를 마지막에 내보낸다. `tokens.css`에 같은 두 줄을 더했다.
  - 새 `FieldWidth.tsx`: `<div class="atlas-field-width" data-testid="field-width">`다. class는 `visual-kit.css`에 `width: var(--atlas-size-field); max-width: 100%`로 두었다. `tokens.ts`는 가져오지 않는다. `visual/index.ts`가 다시 내보낸다.
- **플러그인**
  - `AidlcCatalogTab.tsx`: `Cards variant="full-page"`로 바꿨다(stickyHeader 없음). 기여 배지는 `TintedBadge` neutral이고, test id가 배지 자체에 붙는다. 글자는 그대로다.
  - `GovernanceSlots.tsx`: 버전 배지를 `TintedBadge`로 바꿨다. 색 뜻은 2절 편차 1을 보라.
- **조직 탐색**
  - `IntentList.tsx`: `notice` 속성을 받아 `Table`의 `filter` 자리에 그린다.
    - 흐림은 `u1-intent-list--dimmed`가 `tbody`에만 건다.
    - `aria-busy`는 표의 `table` 요소에만 단다. 바깥 div에는 더 이상 없다.
  - `ExplorerPage.tsx`: 표 위에 따로 있던 not-found 줄과 `LazyEmptyState place="explorer.first"`를 `notice`로 넘긴다. 고르지 않았고 인텐트가 0건이면 안내를 넘기지 않는다. 패널과 F6은 그대로다.
  - `u1.css`
    - 트리 칸: `width: var(--atlas-size-explorer-tree)`, `border-inline-end: 1px solid var(--atlas-shell-border)`. 최소 200px·최대 50%·`resize`는 그대로다.
    - 본문: `align-items: stretch`.
- **설정**
  - `SettingsPage.tsx`
    - 읽기 주기 [저장]을 `Form` actions로 옮겼다(primary).
    - 출처 추가의 종류·주소·토큰 입력과 읽기 주기 입력을 `FieldWidth`로 감쌌다.
  - `BaselineSettingsSection.tsx`: 비율·통화·시간 입력을 `FieldWidth`로 감쌌다.
- **브리핑 설정**
  - 통제 모듈 `BriefingControls.tsx`(briefing-controls 청크)
    - 한 덩어리 `BriefingControls`와 [상한 저장]을 없앴다.
    - 내보내는 것: `BriefingSwitch`, `PeriodLimitField`(상한 입력·'기간: 최근 1일'·이유 문구), `ConsentLine`, `ConsentModal`, `limitOf`, `needsConsent`(SD-1 표).
    - PD-2 기본 길로 옮긴 것: `planOf`(상한 검사 → 동의 판정 → PUT 본문·consentFor)와 `ConsentAsk`(모달의 받는 곳·상한).
  - 설정 부분 `BriefingSettingsPart.tsx`(briefing-settings 청크)
    - 폼 값 `{프로필, 리전, 모델, 상한}`의 주인이다. [저장] 하나가 이 넷을 저장한다.
    - 그리는 순서는 스위치 → 프로필 → 리전 → 모델 → 상한 → 동의 줄 → 안내 줄 → [저장]이다.
    - 통제 모듈은 불러오는 중·온 뒤·실패 세 상태다(PD-3).
      - 불러오는 중: 그 자리에 불러오는 중 줄을 보이고, [저장]을 끄고, form에 `aria-busy`를 단다.
      - 실패: 안내와 [다시 시도]를 보인다. 두 번째 실패면 새로 고침 안내를 보인다.
      - 실패 중 [저장]은 상한 없이 받는 곳만 보낸다. 켜진 채 받는 곳을 바꾸면 안내만 보이고 보내지 않는다.
    - 400 필드 오류는 넷을 함께 보인다. 상한 이유는 코드로 넘긴다. 409 consent-stale이면 다시 GET해 모달을 다시 연다. 409 consent-required면 모달을 연다.
    - 입력 넷은 `FieldWidth` 안이다.
    - 통제 모듈은 `import type`만 쓴다(SD-3).
  - `boundary.tsx`(진입): `controlsLoader.load`를 약속 하나로 기억하고, 실패하면 지운다(U43 방식, LC-10a).
  - `settings-messages.ts`: `REASONS`에 `empty`·`not-positive`를 더했다. 문구 `reason.empty`, `controls.reload`, `controls.recipient`를 더했다. 첫 실패 문구는 진입의 `u2.lazy.failed`를 다시 쓴다.
  - `consent-messages.ts`: `limit.save`([상한 저장])와 쓰이지 않게 된 `reason.empty`를 없앴다.
- **도구**: `vitest.config.ts` include 두 줄(server·web). PATH_TARGETS는 89 그대로다. `ci.yml`·`playwright.config.ts`·`eslint.config.js`·`vite.config.ts`·README는 바꾸지 않았다.

## 2. 결정과 편차

1. **BR422.3 'info·warning' 뜻은 지금 코드에 없다.** visual-kit `SemanticMeaning`에 `info`·`warning`이 없다. 그래서 같은 Cloudscape 색을 쓰는 기존 뜻을 썼다. 새 색 토큰은 만들지 않았다.
   - 파랑(info)은 `trace.in-progress`(colorChartsStatusInfo)다.
   - severity-medium(warning)은 `trace.unknown`(colorChartsStatusMedium)이다.
   - 둘 다 U38 대비 시험 목록에 있다(5.96/5.98, 5.17/9.21).
2. **PD-2 기본 길을 탔다.** 첫 빌드에서 `briefing-settings`가 4,361B(한도 4,096B)였다.
   - 상한 검사·동의 판정·PUT 본문 만들기(`planOf`)와 모달 연결(`ConsentAsk`)을 통제 모듈로 옮겼다.
   - **400 필드 오류 매핑은 설정 부분에 남겼다.** 통제 모듈이 실패한 상태에서도 받는 곳 필드 오류를 보여야 한다. 불러오기 함수 없이 그리는 U35 시험이 이 상태를 확인한다. 요청자가 이 판단을 받아들였다.
3. **상한 상태(폼 값)는 설정 부분에 두었다.** SD-1의 '폼 상태의 주인은 설정 부분'을 따랐다.
4. **`BriefingSwitch` 속성**은 `on`·`onChoose` 둘이다. 판정은 `planOf`가 한다. 설계 표의 `settings`·`formValues`·`onPut`·`onAsk`와 동작은 같다.
5. **PUT 본문의 '바뀐 폼 값'**은 이렇게 읽었다.
   - 받는 곳(프로필·리전·모델)은 하나라도 바뀌면 셋을 함께 보낸다.
   - 상한은 바뀌었을 때만 보낸다.
   - 그래서 U35·U36의 기존 PUT 기대값이 그대로 맞는다. 서버는 같은 값을 받는 곳 변경으로 보지 않는다(`sameRecipient`).
6. **0건 숨김 판정은 `ExplorerPage`에 두었다.** `IntentList`가 숨기면 표가 빈 not-found 경우(`orgKey=github.com/nobody`, U19 시험)에 not-found 줄까지 사라진다.
7. **안내 부품은 지금 빈 상태 부품 그대로다.** '작은 모양' 속성은 없어서 새로 만들지 않았다. 진입 증가를 피했다.
8. **불러오는 중 표시는 스위치 자리 한 줄이다.** form 전체에 `aria-busy`를 단다.
9. **불러오기 함수가 없을 때(시험 전용 경로)**는 '실패' 상태로 본다. U35 단위 시험이 이 경로로 돈다.
10. 이 밖에 설계·계획과 다른 점은 없다. PD-6의 `filter` 자리는 가정대로 표 머리 아래, 줄 위에 그려진다. axe와 키보드 순서에도 문제가 없었다(e2e).

## 3. 묶음 전/후 (gzip, B)

| 경로 | 기준 Node 22·24 | 첫 빌드 | 기본 길 뒤 | 문구 줄이기 A 뒤 | **코드 줄이기 A 뒤(최종) Node 22·24** | 최종 Node 26(참고) | 한도 |
|---|---|---|---|---|---|---|---|
| 진입 | 705,807 | 704,938 | 704,932 | 704,932 | **704,943** | 704,115 | 판정선 706,307 / 도구 709,610 |
| `briefing-settings` | 3,742 | 4,361 | 4,200 | 4,155 | **4,088** | 4,049 | 4,096 |
| `briefing-controls` | 3,610 | 3,517 | 3,891 | 3,889 | **3,895** | 3,829 | 4,096 |
| `governance-plugins` | 15,500 | 15,509 | 15,507 | — | **15,509** | 15,556 | 61,440 |
| `value-insights` | 7,625 | 7,635 | 7,634 | — | **7,637** | 7,609 | 30,720 |
| `explorer-panel` | 2,820 | 2,990 | 2,991 | — | **2,991** | 3,010 | 30,720 |
| 탐색 화면(`ExplorerPage` js + css) | 5,693 + 1,202(Node 26) | — | — | — | **5,692 + 1,199**(Node 22) | — | 이름 있는 한도 없음 |

- **진입은 판정선 아래다.** 기준보다 864B 작아졌고, 판정선 706,307B까지 1,364B가 남는다. 줄어든 주된 까닭은 진입의 `GovernanceSlots`에서 Cloudscape `Badge` 사용이 빠진 것이다.
- `explorer-panel` +171B: `u1` 공유 청크(`u1.css`, `IntentList`의 `notice` 처리)가 이 경로에 함께 세어진다.
- 진입 금지 글자 0건(5개 검사), 서버 전용 글자 0건(42 파일).
- `briefing-settings` 경로 파일은 `briefing-models`·`briefing-settings` 둘뿐이고 통제 청크가 없다(NFR11.421).
- 첫 모달 연결이 `modelLabel`을 통제 모듈로 가져와 `briefing-models`가 통제 경로에도 세어졌다(4,282B). 그래서 모델 이름을 설정 부분이 넘기도록 바꿨다(3,891B).

**요청자 선택 1 — 문구 줄이기 A (2026-11-18, df82bc0a).** 4,200 → 4,155B.

| 키 | 전 (ko / en) | 후 (ko / en) |
|---|---|---|
| `controls.failed` | 브리핑 설정 일부를 불러오지 못했습니다 / Part of the briefing settings could not be loaded | 키를 없애고 진입의 `u2.lazy.failed`를 다시 씀: 이 부분을 불러오지 못했습니다 / This part could not be loaded |
| `controls.reload` | 페이지를 새로 고쳐 다시 시도해 주세요 / Reload the page and try again | 페이지를 새로 고쳐 주세요 / Reload the page |
| `controls.recipient` | 브리핑 설정 일부를 불러오지 못해 지금은 받는 곳을 바꿀 수 없습니다 / Part of the briefing settings could not be loaded, so the recipient cannot be changed now | 지금은 받는 곳을 바꿀 수 없습니다 / The recipient cannot change now |

**요청자 선택 2 — 새 코드 줄이기 A (2026-11-18, 890d04f7).** 4,155 → 4,114 → 4,088B.
- 바꾼 것: `REASONS`를 배열로, `consentConflict`를 그 자리에 접어 넣음, 실패 상태 PUT 본문을 구조 분해로, `adopt` 병합을 반복문으로, `fieldErrorsOf`를 내보내지 않음, `isField`를 없앰, `useControls`의 실패 표시를 시도 횟수로 바꿈.
- 화면·동작·문구·한도는 그대로다.
- 여유는 8B다. 다음 단위가 이 청크를 키우면 바로 넘친다. 그래서 deferred-backlog에 남길 것을 권한다.
- 설계 문서에는 change 줄을 더했다: `performance-design.md` PD-3, `security-design.md` SD-4(2026-11-18, 요청자 A, 청크 넘침).

## 4. 시험

| | 기준 | 지금 |
|---|---|---|
| 단위·통합 | 564파일 3,499개, 줄 97.31% | **573파일 3,545개, 줄 97.36%** |
| e2e | 243개 | **251개** |
| PATH_TARGETS | 89 | 89 |
| 경계 메시지 | 56 | 56 |
| perf 파일 | 10 | 10 |

- **U42 새 시험(단위·통합): 9파일 46개.** 모두 `npm test`에서 돌았다(3,499 + 46 = 3,545, 564 + 9 = 573).
  - server: `tokens-size` 3, `static-widths` 3
  - web: `field-width` 1, `needs-consent` 5, `plugins` 4, `explorer` 6, `settings-containers` 4, `briefing-save` 18, `boundary` 2
- **U42 e2e: 1명세 8개.** 플러그인 탭 axe 2테마, 탐색 첫 화면 axe 2테마, 1440px 트리 칸, 추적 '—', 설정(샘플) 폭, 설정(흉내) 폭과 [저장] 하나, 꺼짐·상한 0·켜짐 axe 2테마, 청크 차단 → 안내·axe 2테마·Tab+Enter [다시 시도].
  - 막기를 푼 뒤 [다시 시도]로 청크를 다시 받는 것이 Chromium에서 된다는 것을 확인했다.
- `package.json`·`package-lock.json` 차이 0줄(NFR7.421).
- `npm run lint` 녹색, 메시지 56 그대로. `npm run typecheck`·`npm run demo:audit:check` 녹색.
- 첫 전체 `npm run verify`에서 U8 `reports.spec.ts` 'CSV … within 300 ms'가 309ms로 한 번 실패했다. 이 단위가 건드리지 않은 보고서 화면의 시간 시험이다. 따로 돌리면 9/9 통과한다. 제한 값은 바꾸지 않았다. 측정을 안정시키는 일(팀 관행)은 이 단위 밖이라 deferred-backlog에 남길 것을 권한다. 다시 돌린 `npm run verify`의 결과는 6절에 적는다.

## 5. 기대값을 옮긴 기존 시험 (단언 수는 줄이지 않았다)

| 파일 | 전 → 후 단언 수 | 바뀐 것 | 까닭 |
|---|---|---|---|
| `tests/u37-style-foundation/server/tokens.test.ts` | 20 → 20 | `toHaveLength(15)` → `17` | 크기 변수 둘이 더해짐(PD-4) |
| `tests/u36-briefing-controls/web/settings-part.test.tsx` | 23 → 23 | 94·99행 `briefing-settings-limit-save` → `briefing-settings-save` | [상한 저장]이 없어지고 [저장] 하나가 상한을 저장함(BR425.3). 확인하는 이유 글자와 PUT `{periodLimit: 5}`는 그대로 |
| `tests/e2e/u36-briefing-controls/briefing-controls.spec.ts` | 48 → 48 | 81행 같은 test id 교체. `renewal()`의 PUT에 `profileName: E2E_PROFILE` 추가(준비 줄, 단언 아님) | 바뀐 `resetFakeBriefing`이 프로필을 `''`로 되돌리므로, 동의의 프로필을 다시 넣어야 '모델만 다름'(86행 '다시 동의 필요 — 모델')이 유지됨 |
| `tests/e2e/u35-bedrock-client/briefing-settings.spec.ts` | 23 → 23 | form 안 input 수 3 → 6 | 스위치 라디오 둘과 상한이 폼 안으로 들어옴(BR425.3). 키 입력란 없음은 그대로 확인 |
| `tests/e2e/helpers/briefing.ts` | (도우미) | `resetFakeBriefing`이 프로필 `''`·리전 `us-east-1`·모델 기본값도 되돌림 | SD-5 |

계획 표의 나머지 기존 시험은 기대값을 바꾸지 않고 그대로 녹색이다. test id를 유지했기 때문이다.
- U6 `catalog`(33)·`slots`(21)
- U16 `plugins-tabs`(45)·`tabs-boundary`(8)
- U19 `explorer-master-detail`(71)
- U1 `intent-list`(20), U3 `intent-filters`(20), U38 `tables`(18)
- U28 `empty-places`(18)·`lazy-empty-state`(37)·`empty-state-places`(21)
- U2 `settings`(17), U35 `settings-part`(27), U36 `consent-modal`(13)
- U13·U35·U31 청크·경계 시험
- e2e U19·U28·U16·U6·U38

`resetFakeBriefing`을 고친 직후 U32·U33·U35·U36 명세를 먼저 따로 돌렸고 25/25 통과했다.

## 6. 추적·사람 대조 (BR421·BR423, 코드 변경 없음)

| AC | 덮는 기존 시험 |
|---|---|
| AC9.9.1 | 캡처 전/후 표 — Build and Test(BR426.1) |
| AC9.9.2 | U38 `tables.test.tsx` '추적 정보 없음·아직 추적 전을 이름 옆에 한 번씩', '빈 칸 —'; e2e `shared-components.spec.ts` 'says a trace row reason once' |
| AC9.9.3 | U38 `gauge-cell.test.tsx` '분모 0이면 빈 표시'; **새** U42 e2e '분모 없는 줄은 —이고 막대 없음' |
| AC9.9.4 | e2e U20 `trace.spec.ts` 펼침·키보드 두 시험 |
| AC9.11.1 | e2e U37 `spacing.spec.ts`(사람 화면 20px 이상) + 캡처 표 |
| AC9.11.2 | U38 `badges.test.tsx` 'gives the two people-screen source badges the same look' |
| AC9.11.3 | U3 `people.test.tsx`(사람 수·이름 해석) |

**마지막 `npm run verify`(재실행, 2026-11-19): exit 0.**
- 단위·통합: 573파일 3,545개 통과, 줄 97.37%
- e2e: 251개 통과(U8 시간 시험 포함)
- 묶음(로컬 Node 26): 진입 704,115B, `briefing-settings` 4,049B, `briefing-controls` 3,829B

## 7. 검토 반영 (review-01, READY, Minor 4 — R-01·R-02 반영, R-03·R-04는 deferred-backlog)

- **R-01 (받는 곳 값 trim):** 통제 모듈 `BriefingControls.tsx`에서만 고쳤다(briefing-controls 청크).
  - `recipientOf`가 프로필·리전·모델을 한 번 trim한다.
  - `planOf`는 그 trim한 값으로 `recipientChanged`를 비교하고, 같은 값을 본문에 싣는다.
  - 그래서 모달, `consentFor`, 본문이 서버가 저장하는 글자와 같다. 끝 공백 때문에 409 consent-stale이 되풀이되는 일이 없다.
  - 모달의 모델 이름도 trim한 id로 찾는다. 설정 부분은 `modelLabel` 함수만 넘기고, 이름 찾기는 `ConsentAsk`가 trim한 id로 한다. 덕분에 `briefing-settings`가 오히려 줄었다.
- **R-02 (끄기 busy 검사): 남겼다.** 끄기 분기를 `busy || send({ enabled: false }, null)`로 바꿨다. 저장 PUT이 진행 중이면 끄기가 두 번째 PUT을 보내지 않는다.
- **새 시험 3개**(`briefing-save.test.tsx`)
  - 끝 공백이 붙은 모델로 켜면 모달·본문 `modelId`·`consentFor.modelId`가 모두 trim한 값이다.
  - 공백만 붙은 그대로의 받는 곳은 '바뀜'이 아니다. 켜진 채 [저장]해도 모달이 뜨지 않고 PUT `{}`이 나간다.
  - 저장 중에 '꺼짐'을 눌러도 두 번째 PUT이 없다.

| 경로 (Node 22·24) | 검토 전 | 검토 반영 뒤 | 한도 |
|---|---|---|---|
| 진입 | 704,943 | **704,938** | 판정선 706,307 |
| `briefing-settings` | 4,088 | **4,079** | 4,096 |
| `briefing-controls` | 3,895 | **3,909** | 4,096 |

시험 수: 단위·통합 3,548개(U42 9파일 49개), e2e 251개.

**검토 반영 뒤 `npm run verify`(2026-11-19): exit 0.**
- 단위·통합: 573파일 3,548개, 줄 97.37%
- e2e: 251개 통과
- 묶음(로컬 Node 26): 진입 704,109B, `briefing-settings` 4,041B, `briefing-controls` 3,847B

## 8. CI 어림

새 시험은 web 7파일, 평문 2파일, e2e 8개다. verify는 +20초쯤, e2e는 +15초쯤 늘어난다(로컬 실측: U42 명세 13.7초). CI 설정은 바뀌지 않는다.

## 9. 규칙 점검과 실수

- 시험·CI는 바깥 모델·AWS·네트워크를 부르지 않는다. 데이터는 데모와 시험 안의 지어낸 값뿐이다.
- 색·크기·간격·너비는 토큰에서만 온다. 정적 시험이 30rem·20rem이 토큰 파일 밖에 없음을 확인한다.
- 모델·기록 글자는 React 글자 자식이다. 태그 시험이 플러그인·탐색·모달에서 이를 확인한다.
- 새 의존·새 ESLint 규칙은 없다. PATH_TARGETS는 그대로다.
- **실수 1:** `npx prettier --write`를 한 번 돌렸다(`BriefingSettingsPart.tsx`, 이 단위가 쓴 파일). 금지된 명령이다. 그 뒤로는 `--check`와 손 고침만 썼다.
- **실수 2:** 빈 `python3` heredoc을 한 번 실수로 돌렸다. 파일은 쓰지 않았다.

## 10. Build and Test Loop-back 1 (2026-11-20, 계획 Step 11)

근거는 `construction/build-and-test/test-results.md`의 "실패 진단"과 "Loop-Back Log" 1이다. 앱 코드, 기준 값, `PATH_TARGETS`(소유 목록 포함), 의존은 바꾸지 않았다. 바꾼 것은 시험 둘뿐이다.

**바꾼 시험 둘**
- `tests/e2e/u42-screens-lists-settings/screens-lists-settings.spec.ts`의 `checkWidths`
  - 600px의 두 단언을 같은 조건의 `expect.poll(...)`로 바꿨다. 창 크기를 바꾼 뒤 배치가 끝날 때까지 기다린다. 기다림 상한은 Playwright 기본값(5초)이다.
    - 칸마다 `right ≤ limit + 1`: 이 조건을 어기는 칸 목록이 `[]`이 될 때까지 기다린다. 어기는 칸이 있으면 실패 메시지에 그 칸의 값이 나온다.
    - `document.documentElement.scrollWidth <= window.innerWidth`가 `true`가 될 때까지 기다린다.
  - 1440px 단언은 그대로다.
- `tests/u35-bedrock-client/web/controls-load.test.tsx`(새 파일, 시험 1개)
  - 새로 가져온 문 모듈에서 `controlsLoader.load`가 한 번 거부하게 한다. 첫 `loadBriefingControls()`는 거부되고, 둘째 호출은 다시 불러 통제 모듈을 받는다. 불러오기 호출은 2회다.
  - 시험이 끝나면 `finally`의 `mockRestore()`와 `afterEach`의 `vi.restoreAllMocks()`로 `controlsLoader.load`를 되돌린다.
  - `boundary.tsx`의 소유 단위는 U35다(`vitest.config.ts` PATH_TARGETS). 그래서 U35 시험만 돌려도 실패-잊기 줄(35~36줄)이 덮이게 U35 폴더에 두었다. U42 `boundary.test.tsx`는 그대로다.

**단언 수 전/후**

| 파일 | 전 | 후 |
|---|---|---|
| `screens-lists-settings.spec.ts` | `expect(` 49 | `expect(` 47 + `expect.poll` 2 = 49 |
| `controls-load.test.tsx` | (없음) | `expect(` 3 |

- `grep -o 'expect('`는 `expect.poll(...)`을 세지 못한다. 그래서 47이 나오지만, 바뀐 두 단언은 같은 조건을 확인하는 단언 둘로 남았다. Prettier가 `expect`와 `.poll(` 사이에서 줄을 바꾼다.
- 칸마다 돌던 단언은 실행할 때 칸 수만큼 나왔다. 이제는 모든 칸을 한 번에 보는 단언 하나다. 확인하는 내용(모든 칸이 컨테이너 안)은 같다.

**확인**
- `npx playwright test tests/e2e/u42-screens-lists-settings` 세 번 연달아 실행: 1회 8 passed(13.1s), 2회 8 passed(12.6s), 3회 8 passed(12.9s)
- `npx vitest run --coverage tests/u35-bedrock-client`: 23파일 118개 통과
  - `src/web/u11-briefing/settings/boundary.tsx`: 줄 100%(11/11), 문장 100%(12/12), 함수 100%(6/6). 전에는 줄 81.81%였고 35~36줄이 빠졌다.
  - 경로 기준 오류는 없다. 남은 오류는 전체 80% 기준 하나다(U35만 돌린 실행이라 생기는 것).
- `npm run lint` exit 0, `npm run typecheck` exit 0
- `npm run verify` exit 0
  - 단위·통합: 600파일 3,694개, 줄 97.41%
  - e2e: 264개 통과
  - 묶음(로컬 Node 26): 진입 704,461B(한도 709,610B), `briefing-settings` 4,039B, `briefing-controls` 3,845B, 진입 금지 문자열 0건

**실수:** verify 출력을 프로젝트 안의 임시 로그 파일로 한 번 보냈다. 명령 출력은 파일로 보내지 않는다는 지시를 어긴 것이다. 숫자를 읽은 뒤 그 파일을 지웠다. 또 커버리지 숫자를 확인하려고 만든 임시 폴더(`coverage-u35-check/`) 때문에 첫 `npm run lint`가 Prettier 검사에서 실패했다(exit 1). 그 폴더를 지우고 다시 돌려 exit 0을 받았다.
