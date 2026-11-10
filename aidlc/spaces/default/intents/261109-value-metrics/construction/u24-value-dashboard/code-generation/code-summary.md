# 코드 요약 — u24-value-dashboard

> 승인된 14단계 계획대로 구현했다. 다만 Step 13에서 진입 묶음이 U24 몫을 넘어 한 번 멈췄고, 요청자가 **B안(+C 축약)**을 골라 문구 일부를 지연 청크로 옮긴 뒤 이어서 끝냈다. 그 밖에 계획과 다른 점은 "계획과의 편차"에 모았다.
> 아래 측정값은 모두 이 기계에서 실제로 돌려서 얻었다. 시험 데이터는 전부 지어낸 값이다(NFR4.241).

## 바꾼 파일

| 파일 | 성격 | 변경 |
|---|---|---|
| `src/web/u10-value-insights/messages.ts` (신설) | 진입 | 등록 문구(ko·en, `u10.value.` 접두사만): 자리 상태(불러오는 중·실패·다시 시도), 리드 문장 템플릿, 보증 카드, 지렛대 줄, 규모 조각. `bundlesOf()`(쌍 → 두 번들) 공용 |
| `src/web/u10-value-insights/part-messages.ts` (신설) | 지연 | **B안**: 절감 카드·근거(basis)·기준선 설정 섹션 문구. 지연 부품만 가져온다. `usePartT()`는 셸의 현재 언어(`useShell().lang`)로 이 번들을 먼저 고르고 나머지 키는 `useT`로 넘긴다. `hasValueMessage()`는 근거 라벨 판정용으로 **등록·지연 두 번들을 함께** 본다(검토 R-03) |
| `src/web/u10-value-insights/lead-template.ts` (신설) | 순수 | BR221 — 고정 순서(인원→완료→개입률→비용→결정), "최근 8주:" 앞머리, 수치는 strong 조각, 과장 방지(full-trace / partial-trace는 같은 응답 decision-trace pct 정수 half-up / 그 항목이 없으면 추적률 생략), cost-caveat 단서, 조각이 하나도 없으면 빈 결과 |
| `src/web/u10-value-insights/insights-view.ts` (신설) | 순수 | BR221.3 자릿수(half-up: % 소수 1, ×소수 1, pct 정수), BR222 보증 4행(기간·링크), BR223 절감 4상태 + `unavailable`, basis 라벨 `u10.value.basis.<labelKey>`(존재 판정은 주입된 `HasMessage`로 두 번들 모두 — 검토 R-03)·단위별 형식·범위 항목은 이름만·모르는 키·단위·raw는 생략, BR226 지렛대 문장·규모 조각(필드별 생략, testMetrics 덧붙임) |
| `src/web/u10-value-insights/use-value-insights.ts` (신설) | 훅 | 모듈 캐시(키 `org#v` / `intent:<key>#v`, v = dataVersion), 같은 범위는 요청 1회, 구독 0이면 다음 틱 삭제(진행 중이면 끝날 때까지 남김), 실패는 저장하지 않음, `invalidateValueInsights()`(세대 번호 + 마운트된 부품 재요청), `fetchBaseline`·`saveBaseline`. 오류 상태는 **`retry()`**를 함께 낸다(부품별 시도 번호 — 검토 R-05) |
| `src/web/u10-value-insights/boundary.tsx` (신설) | 진입 | 지연 자리 6개(`lazyPlace(load, kind, testId, omit)`) — 자리마다 오류 경계(ExplorerPanelBoundary 선례, 새 lazy로 재시도) + Suspense(카드=카드 스켈레톤, 줄=한 줄 스켈레톤). 리드는 실패 시 아무것도 그리지 않음. 실패 표기는 공용 `FailedInPlace`(문구 + [다시 시도])로, 청크 실패와 요청 실패가 같은 모양·같은 회복 수단을 쓴다(검토 R-05) |
| `src/web/u10-value-insights/register.ts` (신설) | 진입 | `u10-value-insights` 등록: `slots`(dashboard.lead·intent-summary.extra-line·dashboard.detailed.scale-row), `slotLists`(dashboard.right-column: 보증 10·절감 20), messages |
| `LeadSentence`·`GovernanceAssuranceCard`·`SavingsCard`·`LeverageLine`·`ScaleRow`·`BaselineSettingsSection` (신설 6) | 지연 | BR221~226 렌더. 오류는 부품 안 문구(앱 틀 알림 아님), 404는 요약 탭 줄 생략. 새 색 참조 없음(Cloudscape 토큰만) |
| `src/web/app-shell/registry.ts` | 스키마 | C42: `SlotListItem`·`UnitRegistration.slotLists`, `BLOCK_SLOT_IDS`(dashboard.lead — 두 번째 등록은 수집 오류), `slotListItems()`(order 오름차순, 동률은 수집 순서) |
| `src/web/app-shell/ShellLayout.tsx` | 레이아웃 | 선택 속성 `maxContentWidth` — 있을 때만 AppLayout에 넘김 |
| `src/web/u3-hierarchy-people/slots.tsx` | 자리 주인 | SLOT_OWNERS 4개(전부 u10-value-insights), `ListSlot` |
| `src/web/u3-hierarchy-people/Dashboard.tsx` | 자리 주인 | 리드 자리(제목 바로 아래) → 온보딩 → 히어로 → 요약 → 2열(최근 의사결정 \| `dashboard-right-column` = ListSlot + **기존 OrgTable 그대로 이동**) → 자세한 숫자. 최대 폭 1440 |
| `src/web/u3-hierarchy-people/DetailedNumbers.tsx` | 자리 주인 | 카드 아래 `dashboard.detailed.scale-row` 자리. 머리글 count는 카드 수 그대로 |
| `src/web/u4-decisions-time/SummaryTab.tsx` | 자리 주인 | 기존 숫자(`u4-summary`) 바로 아래 `intent-summary.extra-line`(context.intentKey) |
| `src/web/u2-ingestion/SettingsPage.tsx` | 직접 배치 | 기존 섹션 뒤에 `BaselineSettingsPlace` |
| `eslint.config.js` | 품질 | `u10WebWhole`(웹 u10 금지)을 WEB_RESTRICTED_PATTERNS에 추가, u10 자신·web-u2 예외 블록, `u10ScreenBoundary`(u10은 앱 틀·VisualKit·api·contracts·u3 slots.tsx만). 경계 메시지 34 → 36 |
| `vite.config.ts` | 품질 | `value-insights` 그룹(test = 부품 6 .tsx, priority -2) |
| `scripts/check-bundle.mjs`·`check-bundle.d.mts` | 품질 | `VALUE_INSIGHTS_CHUNK`, 경로 한도 30,720B를 CHART_CHUNKS에 |
| `vitest.config.ts` | 품질 | include 2줄, PATH_TARGETS 2곳(95%, 소유 u24) → 41 → **43곳** |

서버·API·계약 파일 변경 없음(NFR2.241). 새 의존 없음(`package.json`·`package-lock.json` 그대로). 기록에서 온 글자는 React 글자 자식으로만 그린다.

## 구현 결정

1. **C42 대응**: registration-item `render(ctx)` ↔ 기존 `SlotComponent`(`SlotProps.context`). line·block은 기존 `slots` 맵을 그대로 쓰고, card-list만 `slotLists`로 최소 추가했다. block 중복 등록은 `collectRegistrations`에서 던진다.
2. **오류 경로(BR227.1)**: u10 훅은 `reportError`를 부르지 않는다. 리드는 실패하면 블록을 생략하고, 보증·절감·규모 행·지렛대 줄은 부품 안 "이 부분을 불러오지 못했습니다." + [다시 시도](C로 문구 하나로 합치고, 검토 R-05로 버튼을 더함), 요약 탭 404는 줄 생략. 기존 화면 시험 fake가 `/value/insights`를 모르는 경우에도 부품 안 문구로 떨어질 뿐 나머지 화면은 그대로다(전체 web 시험 녹색이 근거).
3. **캐시 무효화**: 기준선 PUT 성공 때만 `invalidateValueInsights()` — 세대 번호를 올리고 캐시를 비우며, `useSyncExternalStore` 구독으로 **마운트된 부품도 즉시 재요청**한다. 세대가 지난 응답은 캐시에 쓰지 않는다.
4. **보증 링크의 접근 이름**: e2e axe가 `label-content-name-mismatch`(serious)를 찾았다. 그래서 aria-label을 "보이는 링크 글자: 행 라벨"(예: "추적: 요구 사슬 연결률")로 바꿨다 — 보이는 글자를 담고, 세 "찾기" 링크도 서로 구별된다.
5. **최대 폭 확인**: Cloudscape AppLayout의 기본 본문 폭은 1280px이다. 그래서 대시보드만 1440으로 넓어지고 다른 화면(`/intents`)은 1280 이하로 남는 것을 e2e로 확인했다(1920×1080, 내비게이션 오른쪽에서 좌우 여백 차 60px 미만).

## 설계 변경 기록 — 문구 지연 이동(요청자 B안, NFR10.241 갱신분)

- 절감 카드·근거 라벨·기준선 섹션 문구 30개 쌍(ko·en)은 `register.ts` 등록(registry의 메시지 수집)에서 빠지고 `part-messages.ts`에 있다. 이 파일은 지연 부품만 가져오므로 `value-insights` 지연 경로로 내려받는다.
- 언어 전환: 부품은 `usePartT()`로 셸의 현재 언어(`useShell().lang`)에 맞는 ko·en 문구를 고른다. 등록 문구와 똑같이 언어를 바꾸면 다시 그려진다(`baseline-form.test.tsx` en 시험).
- 이 문구들은 registry의 키 겹침·접두사 검사 **밖**이다. 그래서 같은 규율을 시험으로 따로 확인한다(`insights-view.test.ts` "lazy part messages": 모든 키가 `u10.value.`로 시작, `u10.visual.` 없음, ko·en 키 같음, 등록 키와 겹침 0).
- 근거 라벨 판정(BR223.2 "모르는 labelKey는 생략")은 `hasPartMessage()`로 지연 번들을 본다.
- 실패 카드에서는 제목을 뺐다(C: 실패한 카드 자리는 테두리 안에 실패 문구 + [다시 시도]만). 그래야 카드 제목 문구가 진입에 남지 않는다.

## 실측값

아래 값은 검토 반영(R-03·R-05) 뒤 다시 잰 것이다.

| 항목 | 값 |
|---|---|
| `npm run verify` | **exit 0** (린트·형식, 타입, 샘플 감사, 시험+커버리지, e2e, 묶음) — 검토 반영 전 완주. 반영 뒤에는 지시대로 재완주하지 않고 아래 실행들로 확인했다 |
| 검토 반영 뒤 재실행 | `npm run lint` 통과, `npm run typecheck` 통과, server 프로젝트 229파일 / **1,440개 통과**, web 프로젝트 93파일 / **582개 통과**, U24 e2e **7개 통과**, `npm run build` + `npm run check:bundle` 통과 |
| 단위·통합 시험 전체 | 반영 전 완주 337파일 / 2,067개 → 반영으로 server +2(1,438→1,440)·web +8(574→582), 합 **2,077개**(다른 프로젝트 git·memory·perf는 이번 변경과 무관해 재실행하지 않음) |
| e2e 전체 | **151개**(U24 명세 7, 반영 뒤에도 7 그대로) |
| U24 시험 | server 33(lead-template 12·insights-view 15·lint-boundaries 3·check-bundle-value 3) + web 33(use-value-insights 9·cards 12·baseline-form 6·dashboard-layout 6) = **66**, e2e 7 |
| 순수 2파일 줄 커버리지 | `lead-template.ts` **100%**, `insights-view.ts` **100%** (U24 범위 실행, 반영 뒤 재측정) |
| 전체 줄 커버리지 | 96.95% (바닥 80%, 반영 전 완주 값) |
| 진입 묶음 (gzip) | **707,450B** / 한도 709,610B — 직전 704,965B 대비 **+2,485B** (몫 +2,500B 이하, 남은 여유 2,160B) |
| 반영 전 측정 | 707,423B (+2,458B) — 검토 반영으로 +27B |
| 멈춤 전 첫 측정 | 708,984B (+4,019B: 문구 2,236B · 경계 코드 약 503B · 등록·자리 변경 약 1,280B) |
| `value-insights` 경로 (gzip) | **7,310B** / 4파일 / 한도 30,720B |
| ESLint 경계 메시지 | 34 → 36 |

## 기존 시험 기대값 갱신과 이유 (단언 수는 줄이지 않음)

| 시험 | 바뀐 것 | 이유 |
|---|---|---|
| `tests/u1-walking-skeleton/web/app-shell.test.tsx` | 등록 목록에 `u10-value-insights` 추가(u1 바로 뒤) | 등록 파일이 하나 늘었다. 경로 정렬상 'u1-' < 'u10' |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 경로 수 41 → 43, U24 범위 시험 1개 추가 | PATH_TARGETS 2곳 추가 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 공용 fixture에 `value-insights` 청크, 단언 `lines[5]` 추가, `unreached` 목록에 포함 | CHART_CHUNKS에 청크 추가(U19·U16·U21 때와 같은 방식) |
| `tests/u18-metric-cards-dashboard/web/dashboard.test.tsx` | 접힘 머리글 선택자를 `getByRole('button')` → `getByRole('button', { name: /자세한 숫자/ })` | 검토 반영 R-05로 규모 행의 요청 실패 표기에 [다시 시도] 버튼이 생겨, 이 시험들의 fake(`/value/insights` 미응답)에서는 접힘 영역 안 버튼이 둘이 된다. 머리글을 이름으로 특정만 했고 단언 수·확인 내용은 그대로다 |

기존 대시보드(U18 배치·접힘·요청 1회), 설정, 요약 탭 시험은 기대값을 바꾸지 않아도 그대로 통과했다. 새 배치의 순서·오른쪽 열·규모 행·요약 탭 줄 위치는 `dashboard-layout.test.tsx`와 e2e가 새로 확인한다. 기존 e2e 144개(U18 1600×1000 첫 화면 기준 포함)도 모두 녹색이다.

## 계획과의 편차

1. **`boundary.tsx`·`part-messages.ts` 신설**(계획의 10파일 + 2). 앞의 것은 지연 자리·오류 경계·스켈레톤을 한 곳에 모은 것이다. web-u2는 이 파일의 `BaselineSettingsPlace`를 가져오고, 부품 코드 자체는 지연 로드된다. 뒤의 것은 B안 결정의 결과다.
2. **문구 축약(C)**: 실패 문구 4개를 하나로 합쳤고, 숫자 기호(`h`, `×`, 비용 `{value}`)는 메시지에서 뺐다(두 언어가 같은 글자). 일부 문구도 짧게 줄였다(예: "상위 FR당 기준 소요 시간", "Show the calculation"). 그에 따라 U24 자신의 시험 기대 문자열을 갱신했다.
3. **인텐트 캐시 키**는 `intent:<key>#v`로 썼다(설계는 `<intentKey>#v`). 조직 키 `org`와 겹치지 않게 하려는 것이다.
4. **DeltaChip 미사용**: U24 부품에는 델타가 없다(히어로 칩은 U25 몫).
5. **요약 탭 줄에 하위 FR 포함**: AC1.3.2("상위/하위 FR 수")를 따랐다. 목업 5절 예시에는 하위 FR이 빠져 있다.
6. **시험 파일 2개 추가**: `lint-boundaries.test.ts`(NFR11.241), `check-bundle-value.test.ts`(NFR10.241).
7. **e2e axe 측정 안정화 (U24 명세 안에서만)**: 첫 verify에서 설정 화면 axe가 오류 문구의 색을 페이드인 도중에 재서 대비 4.11로 잡았다(1회, 단독 실행에서는 통과). 그래서 **이 단위 명세 전용 지역 래퍼**(`tests/e2e/u24-value-dashboard/value-dashboard.spec.ts`의 `settledAxe` — 실행 중인 애니메이션이 끝날 때까지 기다린 뒤 공용 `axeViolations`를 부른다)를 만들고, **U24 명세의 axe 검사 4곳**이 그것을 쓴다. 공용 헬퍼 `tests/e2e/helpers/axe.ts`는 **바꾸지 않았다** — 다른 명세는 기존 그대로 돌고, 같은 페이드인 흔들림에 노출된 상태로 남는다(검토 R-04). 기준(등급 무관 0건, 라이트·다크)은 그대로이고 측정 시점만 안정시켰다. 이후 단독 3회와 verify 1회 모두 녹색이었다.
8. **기준선 저장 e2e**는 샘플 모드에서 저장한 뒤 명세 끝에서 샘플 기준선 값(150 USD · 40h)으로 되돌린다(임시 작업 공간 대신 "명세 끝 원복" 쪽). 빈 띠 검사만 임시 실제 작업 공간(조직 2·프로젝트 2)을 쓴다.

## 검토 반영 (자문 검토 READY 뒤 — Major 1건은 요청자 몫으로 그대로, Minor 3건 반영)

| 지적 | 반영 |
|---|---|
| R-03 (Minor, `insights-view.ts`) | basis 라벨 판정이 지연 문구 표 하나만 보던 것을 **두 출처(등록 `messages.ts` + 지연 `part-messages.ts`)를 함께 보는 판정**으로 바꿨다. 순수 계층은 유지한다 — 판정은 `HasMessage` 매개변수로 주입하고(기본값은 두 번들을 합쳐 답하는 `hasValueMessage`), `hasPartMessage`는 그 이름으로 대체했다. 그래서 basis 라벨을 등록 문구로 옮겨도 항목이 조용히 사라지지 않는다. 죽은 매개변수도 지웠다: `basisValue(item, currency, lang)`, `basisLines(basis, currency, lang, hasMessage?)`, `savingsView(savings, lang, hasMessage?)` — `t`를 쓰지 않으므로 서명에서 빼고 호출부(`SavingsCard`, 시험)를 맞췄다. 시험 1개 추가(등록 번들에만 있는 라벨도 그려지고, 어느 쪽에도 없는 키만 생략) |
| R-05 (Minor, 요청 실패 경로) | 요청 실패에도 **[다시 시도]**를 준다. 훅이 `InsightsState.error.retry`를 내보내고(부품마다 자기 시도 번호 — 실패는 캐시에 남지 않으니 누르면 새 요청), 실패 표기는 경계와 **같은 공용 조각 `FailedInPlace`**(문구 + 버튼, 카드 자리는 Container 안)로 통일했다. 적용: 절감 카드·보증 카드·규모 행·요약 탭 줄(요약 탭의 404는 규칙대로 줄 생략 그대로). 재시도는 **부품별**이다 — 한 부품의 재시도는 그 부품만 되살리고, 같은 응답을 쓰는 다른 부품은 자기 재시도로 캐시된 답을 읽는다(새 요청 없음). 시험 2개 추가 |
| R-04 (Minor, 기록) | "계획과의 편차 7"을 사실대로 고쳤다 — 공용 `helpers/axe.ts`는 바꾸지 않았고 U24 명세 전용 지역 래퍼(`settledAxe`)에서 측정 시점만 기다리며, 기준(등급 무관 0건)은 그대로라는 점을 명시 |
| R-02 (Minor, 남은 단위 묶음 몫) | 요청자 측에서 NFR 문서에 반영했다 — 이 단계에서는 건드리지 않았다 |
| R-01 (Major, 서버–규칙 불일치) | 요청자 판단 몫이라 **고치지 않았다**. 아래 절에 그대로 남긴다 |

## 서버–규칙 불일치 (고치지 않음 — 게이트에서 요청자가 결정)

- BR223.1은 non-positive 상태에서 "[추정] 배지 + **근거 펼침 유지**"를 요구한다. 그런데 U23 `savingsOf`(`src/server/u10-value-insights/savings.ts`)는 non-positive일 때 `basis`를 주지 않는다(`{ state, currency }`만). 화면은 basis가 오면 펼침을 그리도록 만들었지만(단위·e2e는 basis를 넣은 치환 응답으로 확인), **실제 서버 응답에서는 non-positive 카드에 근거 펼침이 보이지 않는다.** 서버에서 basis를 보내도록 고칠지, BR223.1을 고칠지는 요청자가 정한다.

## Assumptions & Open Questions

- 위 서버–규칙 불일치 1건(요청자 결정 대기).
- 실제 모드 빈 띠 검사는 지어낸 작은 작업 공간(조직 2·프로젝트 2, 인텐트 각 1)에서 쟀다. 실제 사내 데이터로는 재지 않았다(저장소 반입 금지 규칙).
