# 코드 요약 — U36 u36-briefing-controls

> 계획: `code-generation-plan.md`(Testing Contract `d3ee01a3…`, test-after). 단계 1~15를 모두 체크했다.
> 설계 입력:
> - 기능 설계 BR361~BR369
> - NFR 요구 여섯
> - NFR 설계 PD-1~PD-7·SD-1~SD-7·RD-1~RD-6·LC-1~LC-31
> - 인프라 설계 4절·`cicd-pipeline.md` 1·2절
> - 요청자 결정 A(2026-11-17): 라디오와 청크 나눔
>
> 바깥 모델·AWS·네트워크는 부르지 않았다. U36 서버 시험은 첫 두 줄에서 `installNoNetwork()`를 부른다. 새 의존은 없다(`package.json`·`package-lock.json` 차이 0줄). 데이터는 데모와, 시험 안에서 지어낸 값뿐이다.

## 1. 만든 것

| 층 | 파일 | 내용 |
|---|---|---|
| 계약 | `src/shared/contracts/briefings.ts` | 아래 목록. 모두 선택 필드이고 `*_REQUIRED_FIELDS`는 그대로다 |
| 공유 순수 | `src/shared/briefing-routing.ts` | `routingOf`·`routingPrefixOf`(BR363.1). 서버와 동의 모달이 함께 쓴다 |
| 서버 순수 | `briefing/consent-rules.ts` | `parseControls`, `isOn`, `consentStateOf`, `recipientOf`, `mergeControlsUpdate`(SD-3 순서) |
| 서버 순수 | `briefing/usage-window.ts` | `normalize`·`countInWindow`·`nextAtOf`·`pruneWindow`·`usageOf`·`wasNotSent`(허용 목록 셋), 상수 20·1일·200 |
| 서버 순수 | `briefing/sample-briefings.ts` | `parseSampleFile`(편마다 검사, 같은 키 둘째는 뺌), 표지 `atlas-briefing-samples-v1` |
| 서버 순수 | `briefing/mode.ts` | `briefingModeOf` → sample·simulated·real |
| 서버 | `briefing/controls-store.ts` | 섹션 `briefing-controls`. 기억 사본이고, 쓰기에 성공한 뒤에만 바꾼다 |
| 서버 | `briefing/usage-ledger.ts` | 섹션 `briefing-usage`. `reserve`·`persist`·`release`·`usage`, 깨짐 → `briefing-usage-reset`, 당김 → `briefing-usage-clock` |
| 서버 | `briefing/service.ts` | 아래 목록 |
| 서버 | `briefing/routes.ts` | GET `/briefings/preview`(닫힌 질의, `no-store`) |
| 서버 | `briefing/settings-routes.ts` | 아래 목록 |
| 서버 | `settings-rules.ts`·`settings-store.ts` | `LATER_FIELDS`를 없앴다. `check()`, `tokenValues` |
| 서버 | `u7-demo/briefing-samples.ts`·`u7-demo/index.ts` | `loadBriefingSamples`(실패면 null) |
| 서버 | `app-settings/index.ts`, `main.ts`, `u11-briefing/index.ts` | `SECTION_OWNERS` 두 줄. 저장소 둘을 열고 플래그를 넘긴다. `fakeBriefingPolicy`는 없앴다 |
| 데이터 | `demo/briefing-samples.json` | 여섯 편(아래 6절) |
| 웹(briefing 청크) | `BriefingCard.tsx`, `PreviewModal.tsx`(새), `use-briefing.ts`, `BriefingSlot.tsx`, `briefing-messages.ts` | 아래 목록 |
| 웹(anomalies 청크) | `AnomalySlot.tsx`·`part-messages.ts` | 목록 끝 줄 `footer`: 켜는 링크·'샘플 없음'·없음 |
| 웹(briefing-controls 청크, 새) | `settings/BriefingControls.tsx`(새), `settings/ConsentModal.tsx`(새), `settings/consent-messages.ts`(새) | 아래 목록 |
| 웹(briefing-settings 청크) | `settings/BriefingSettingsPart.tsx` | 아래 목록 |
| 웹 진입 | `settings/boundary.tsx` | `loadBriefingControls = () => import('./BriefingControls.tsx')`를 속성 `loadControls`로 넘긴다 |
| 도구 | `vite.config.ts` | `briefing-controls` 그룹. `briefing-settings` 그룹에서 그 세 파일을 뺐다 |
| 도구 | `scripts/check-bundle.mjs`·`.d.mts` | `BRIEFING_CONTROLS_*`, `CHART_CHUNKS` 줄, `SERVER_ONLY_TEXTS`에 샘플 표지 |
| 도구 | `eslint.config.js` | `BRIEFING_PURE_FILES` 열넷(+4), U7 메시지 글자를 'the demo/ files only'로 고침 |
| 도구 | `vitest.config.ts` | include 둘, PATH_TARGETS 84 → 89 |
| 도구 | `playwright.config.ts` | 주석 하나 |
| 문서 | `README.md` | 다섯 곳(50행 파일 목록, 254·257·261행, 계정 확인 안 함 한 줄)과 켜기·보내기·상한 세 줄 |

계약 `briefings.ts`에 더한 것:
- `BriefingUsage`(`nextAt?`)와 `BriefingOutcome`(토큰 수 둘)
- `BriefingState.usage?`
- `BriefingPreview`(`running?`, `blocked?{code, maxInputTokens?}`)
- 설정 뷰의 U36 필드와 PUT 필드
- `consent-stale`, `BRIEFING_SETTINGS_CONFLICTS`, 이유 `not-positive`·`empty`
- 동의 상태·필드·라우팅 목록

`service.ts`에서 바꾼 것:
- 요청마다 정책을 정한다(`policyOf`).
- POST 14단계: (11)에서 동기로 `reserve`와 작업 칸 등록, (12)에서 defer 안에서 `persist`, (13)에서 `recheck`(모드 → 켜짐 → 동의 → 받는 곳), (14)에서 `call`.
- `abortBeforeSend`(reason 여섯)와, 나가지 않은 호출이면 `releaseReservation`.
- `preview()`, 샘플 GET·POST, 새 로그 줄 여덟(`BRIEFING_U36_LOG_FIELDS`).

`settings-routes.ts`에서 바꾼 것:
- 모드를 `briefingModeOf`로 정한다.
- 뷰에 U36 필드를 더했다.
- PUT은 본문 이름을 셋으로 나눈다. 두 섹션을 판정한 뒤 `briefing`, 그다음 `briefing-controls` 순서로 쓴다.
- 동의를 기록하면 `briefing-consent-recorded` 한 줄을 남긴다.

브리핑 화면에서 바꾼 것(briefing 청크):
- 카드 머리: 제목 옆 배지(Header `info`), 오른쪽 actions에 생성 정보와 [다시 만들기].
- 본문 순서를 바꾸고, 판정 배지를 중립으로 하고, 버린 수를 늘 보인다.
- 막힘 경고 넷.
- 미리보기 모달 흐름. pack-changed면 한 번만 다시 연다.
- 완료가 아닌 카드 아래에는 특이점 목록을 둔다.

새 `briefing-controls` 청크:
- 라디오 '꺼짐 / 켜짐 (바깥 모델로 보냄)', 상한 입력, '기간: 최근 1일', 동의 줄, [다시 동의]
- 동의 모달(표 네 줄)

설정 부분(`BriefingSettingsPart.tsx`):
- 실제 모드에서 통제 모듈을 한 번 불러와 통제 부분과 동의 모달을 그린다.
- 켜진 채 받는 곳을 저장하면 먼저 모달을 연다.
- 409 consent-stale이면 설정을 다시 읽고 모달을 다시 연다.

## 2. 결정과 편차

1. **요청자 결정 A(2026-11-17): 스위치를 Cloudscape `Toggle` 대신 진입에 있는 `RadioGroup`으로 바꿨다.** 첫 빌드에서 `briefing-settings` 경로가 7,248B로 4,096B를 넘어 멈추고 물었다. 원인은 둘이었다. Toggle의 JS 1,246B와 CSS 1,479B는 진입에 없어 그 경로에 잡혔다. 새 통제 부분도 약 +1,470B였다. 바꾼 이름과 결정은 lead가 NFR8.363·PD-4에 변경 줄로 남겼다.
2. **청크 이름: 계획의 `briefing-consent`가 `briefing-controls`가 되었다(요청자 A).**
   - 새 청크에는 통제 부분과 동의 모달이 함께 든다(`BriefingControls.tsx`, `ConsentModal.tsx`, `consent-messages.ts`).
   - 이 파일들은 `settings/`의 다른 파일을 `import type`으로만 가져온다.
   - 설정 부분은 이 모듈을 한 번 불러와 두 가지(통제 부분, BR362.3의 모달)를 모두 쓴다. 불러오기 `import()`는 진입 파일 `settings/boundary.tsx`에 있다.
   - 통제 문구는 `settings-messages.ts`가 아니라 `consent-messages.ts`에 있다. 그래서 `settings-messages.ts`는 결과적으로 바뀌지 않았다.
3. **서비스 옵션 `controls`가 없으면 U33~U35 시험의 예전 동작을 그대로 둔다.** `enabledFor`만 보고, 동의·횟수·샘플은 없다. 기존 U33·U34·U35·U43 시험 십여 파일의 설정(`briefingSetup`·`realSetup`·`demoWorld`)을 바꾸지 않으려는 것이다. `main.ts`는 늘 `controls`를 넘기므로 앱의 정책은 `briefingModeOf` 하나다. 설계 BR361.4의 "정책 인터페이스가 바뀐다"는 `controls`로 이루었다.
4. **`src/shared/briefing-routing.ts`(새 공유 파일).** 리전 표기 판정을 서버(설정 뷰의 recipient)와 동의 모달(아직 저장하지 않은 받는 곳)이 함께 쓴다. U35 소유 경로인 `briefing-models.ts`에 넣으면, U35 단독 실행의 95% 기준이 U35 시험이 덮지 않는 새 줄 때문에 깨질 수 있어 따로 뒀다. `consent-rules.ts`는 이 함수를 다시 내보낸다. PATH_TARGETS에는 넣지 않았고, 시험 커버리지는 100%다(contracts·consent-rules·consent-modal 시험).
5. **특이점 목록 위치.** ready·generating·failed·막힘 경고 카드에서는 특이점 목록이 카드 아래에 남는다(interaction-spec "ready = 특이점 목록 + [만들기]"). done 카드는 목록을 대신한다(U33 그대로). 이렇게 하지 않으면 첫 서버(샘플 모드)에서 orders·checkout의 특이점 목록이 샘플 카드에 가려져 U32 e2e가 목록을 잃는다. 목록이 가는 곳은 카드 안이 아니라 형제 자리다. 그래야 h2 둘이 겹치지 않는다.
6. **미리보기 `blocked`에 선택 필드 `maxInputTokens`를 더했다.** C51의 blocked는 `{code}`뿐이었다. 그런데 카드 경고(BR367.1)가 '상한 {limit}'을 보여야 해서 token-limit일 때만 싣는다.
7. **모르는 PUT 필드 이름.** 뷰의 이름(`consent`·`recipient`·`sampleMode`·`periodDays`·`packSchemaVersion`·`schemaVersion`)이면 그 이름을 돌려주고, 그 밖은 `body`다. BR361.2는 "그 필드"를 돌려준다고 했다. U35 규칙은 보낸 것이 응답으로 돌아가지 않게 한다. 두 규칙을 함께 지키려는 것이다.
8. **`briefing-samples-unreadable`에는 reason만 남긴다.** errorName은 남기지 않는다. U7 읽기가 실패를 null로 넘기므로 서비스에는 오류 이름이 없다. reason은 다섯 가지다: `read-failed`·`not-json`·`bad-shape`·`version`·`marker`. 편 하나가 빠지면 `bad-sample`이다.
9. **`BriefingClientLoadError`도 '나가지 않은 호출'로 지운다(SD-2 표 셋째 줄).** FD 표에는 없던 경우다. 클라이언트 모듈을 불러오지 못하면 서명 전에 끝나므로 같은 규칙을 따른다. counting 시험이 확인한다.
10. **미리보기가 시험 흉내에서 쓰는 모델 설정.** 흉내는 `FAKE_MODEL_CONFIG`(입력 상한 20,000)로 토큰을 판정한다. BR367.1이 "그 모델 설정의 maxInputTokens"라 했기 때문이다. 실제 모드는 40,000이다.
    - 흉내는 가짜 포트의 입력 상한 20,000을 쓰고, 이 값은 실제(40,000)보다 낮다. 그래서 흉내에서는 `token-limit`이 실제 모드보다 먼저 나올 수 있다(검토 R-07). 시험이 token-limit 경고를 직접 만들 때는 이 낮은 상한을 일부러 쓴다.
11. **모드가 바뀌면 409.** POST·미리보기·샘플 POST의 await 동안 모드가 바뀌면(샘플 ↔ 흉내 ↔ 실제) 409 `READ_IN_PROGRESS`로 다시 묻게 했다. 바뀐 뒤가 꺼짐이면 off다. 드문 경우라 다시 시도하게 하는 쪽이 가장 단순하다.
12. **초점 이동.** 미리보기 [취소]·Esc 뒤에는 [만들기]로, [보내기]가 받아들여지면 카드 머리(`briefing-head`, tabIndex -1)로 보낸다. 슬롯이 DOM에서 그 요소를 찾아 옮긴다. ref를 속성으로 넘기면 React 컴파일러 린트(`react-hooks/refs`)가 막기 때문이다. 동의 모달은 Cloudscape Modal이 여는 단추로 초점을 돌려준다(e2e에서 확인).
13. **U33 화면 시험의 POST 흐름 셋은 샘플 모드 ready 카드로 바꿨다.** 실제·흉내의 [만들기]는 이제 미리보기를 거친다(BR369.7). 이 흐름은 U36 `preview-modal.test.tsx`가 본다. 폴링·pack-changed·실패 줄의 단언은 그대로다.
14. **e2e의 흔들림.** Cloudscape의 페이드 중간 색 때문에 axe 대비 오류가 났다. 그래서 U36 명세는 U34처럼 `reducedMotion: 'reduce'`로 돈다.
15. **샘플 문장.** 데모 묶음의 사실 id와 값을 시험 출력으로 읽었다(파일 쓰기 없음). 숫자는 사실 값 그대로 쓰거나 cents/100 꼴이다. 영어 수 단어(one, two 등)와 한국어 고유어 수(두, 세)는 쓰지 않았다. 여섯 편 모두 검증기에서 버린 문장이 0개다.

## 3. 묶음 전/후

| 항목 | 기준(Node 22·24) | 뒤(Node 22·24) | 기준(Node 26, 참고) | 뒤(Node 26) | 판정 |
|---|---|---|---|---|---|
| 진입 | 705,738B | **705,813B** (+75) | 704,864B | 704,932B (+68) | 판정선 706,138B 안(여유 325B). 도구 한도 709,610B |
| `briefing` 경로 | 9,811B | **12,432B** | 9,736B | 12,322B | ≤ 16,384B, 남는 몫 3,952B ≥ 2,048B → `briefing-preview`로 떼지 않음 |
| `briefing-settings` 경로 | 3,135B | **3,741B** | 3,119B | 3,712B | ≤ 4,096B |
| `briefing-controls` 경로(새) | - | **3,609B** | - | 3,538B | ≤ 4,096B |
| `anomalies` 경로 | 4,152B | 4,273B | 4,120B | 4,237B | ≤ 16,384B |
| 진입 금지 문자열 | 0건 | 0건(5개) | | | 통과 |
| 서버 전용 문자열 | 0건 | 0건(41 JS 파일 × 3개, 샘플 표지 포함) | | | 통과 |

- 중간 측정(Toggle을 쓴 첫 빌드, Node 22·24): `briefing-settings`가 7,248B로 초과였고, 그래서 요청자 결정 A가 나왔다.
- 로컬 Node 26 진입에 600B를 더해도 705,532B다. 판정선까지의 여유는 1,000B보다 작지만, Node 22·24로 직접 다시 쟀다(위 표).

## 4. 시험

| 항목 | 기준(Step 1) | 뒤 |
|---|---|---|
| `npm test` | 541파일 3,382개, 줄 97.29% | 564파일 **3,497개**, 줄 **97.30%** |
| U36 단독 | - | 23파일 112개(server 17·web 5, perf 항목은 U33 파일) |
| `npm run test:e2e` | 237개 | **243개**(새 명세 5개, U32 명세의 4782 시험 1개) |
| `npm run verify` | - | **종료 코드 0** |
| 경계 메시지 | 56 | **56**(같은 메시지에 순수 파일 넷이 더해짐) |
| PATH_TARGETS | 84 | **89** |
| perf 파일 | 10 | 10(U33 파일에 항목 셋) |

**경로 커버리지(전체 실행, 줄)**

| 파일 | 줄 |
|---|---|
| `consent-rules.ts` | 98.92% |
| `usage-window.ts` | 100% |
| `sample-briefings.ts` | 100% |
| `mode.ts` | 100% |
| `usage-ledger.ts` | 100% |

- U36 단독 실행과 U35 단독 실행에서 경로 목표 오류는 없다. 단독 실행의 전역 80% 경고는 범위를 좁힌 실행이라 늘 나는 것이다.
- `service.ts` 줄 96.88%(전체 실행).

**perf 중앙값(로컬, 5회 중앙값, 예열 1회)**

| 항목 | cold | warm | 한도 |
|---|---|---|---|
| 미리보기 | 34.6ms | 0.9ms | 1,000 / 300 |
| 막힘 POST | - | 0.8ms | 300 |
| 샘플 POST(GET + POST) | 35.4ms | 0.4ms | 1,000 / 300 |

## 5. 기대값을 옮긴 기존 시험 (단언 수는 줄이지 않았다)

| 파일 | 전 | 뒤 | 바뀐 것과 이유 |
|---|---|---|---|
| U33 `server/fake-flag.test.ts` | 9 | 9 | 플래그 없음: off → ready(고정 샘플). 플래그: ready → off(흉내는 동의 전 꺼짐). 실제 모드에서 플래그 무시는 그대로이고, `controlledSetup`으로 만든다(`fakeBriefingPolicy`는 없어짐) |
| U33 `server/logs.test.ts` | 21 | 21 | 경고 한 줄은 서비스가 쓰고(controls.fakeFlag), 판정은 `briefingModeOf` |
| U33 `server/service-review.test.ts` | 14 | 14 | `fakeBriefingPolicy(true)`를 같은 뜻의 함수(`demo`만 켜짐)로 바꿈 |
| U33 `server/check-bundle-briefing.test.ts` | 8 | 8 | 거르는 오류에 `briefing-controls`(지어낸 빌드에 없음)를 더함 |
| U33 `server/perf/briefing.perf.test.ts` | 22 | 30 | 단언은 그대로이고 U36 항목 셋(+8)을 더함 |
| U33 `web/briefing-card.test.tsx` | 32 | 32 | 판정 배지 의미 → neutral(BR369.4). 버린 수 문구 → '검증에서 버린 문장 N개'이고 0개도 보임(BR369.3). 데이터 바뀜 줄의 [브리핑 만들기] → 머리의 [다시 만들기](BR369.2) |
| U33 `web/briefing-slot.test.tsx` | 18 | 18 | ready 카드 옆에 특이점 목록이 남음(편차 5). POST 흐름 셋은 샘플 ready 카드(편차 13) |
| U35 `server/settings-rules.test.ts` | 34 | 34 | `LATER_FIELDS`가 없어져 U36 이름은 `body` 거절(SD-3) |
| U35 `server/settings-routes.test.ts` | 23 | 23 | 라우트에 통제 저장소를 넘김. GET·PUT 응답이 U36 필드를 포함함. `enabled: true` 대신 `enabled: false`(켜려면 동의 필요) |
| U35 `server/startup.test.ts` | 11 | 11 | '실제 모드는 늘 꺼짐' → '기본 설정이면 꺼짐'(toMatchObject + enabled false). 흉내는 ready → off |
| U35 `server/check-bundle-u35.test.ts` | 10 | 10 | `SERVER_ONLY_TEXTS`에 샘플 표지 하나 |
| U13 `server/check-bundle-charts.test.ts` | 17 | 17 | 고정 빌드에 `briefing-controls` 청크, unreached 목록에도 더함 |
| U10 `server/vitest-config.test.ts` | 122 | 122 | 경로 목표 84 → 89 |
| e2e U32 `anomalies.spec.ts` | 31 | 35 | 첫 서버의 켜는 링크 단언 셋 → 샘플 상태 단언(카드 data-sample, [브리핑 만들기] 보임·영어 글자). 옮긴 셋은 4782(resetFakeBriefing 뒤)의 새 시험 하나로 감(+3 링크, +1 문제 0건) |
| e2e U33 `briefing.spec.ts` | 29 | 29 | beforeEach·afterEach에서 `enableFakeBriefing`·`resetFakeBriefing`. [브리핑 만들기] 뒤 미리보기 [보내기]를 누르는 도우미 |
| e2e U35 `briefing-settings.spec.ts` | 23 | 23 | 카드 묶음에 켜기·끄기 도우미와 [보내기]. 입력 셋 단언은 폼 안으로 좁힘(통제 부분의 라디오·상한 입력이 폼 위에 생김) |

- U34·U43의 화면·e2e 시험은 바꾸지 않았다.
- U35의 web 시험(`settings-part`·`card-meta`·`failure-guides`)도 그대로 통과한다.

## 6. 샘플 브리핑 여섯 편(`demo/briefing-samples.json`)

| 범위 | 언어 | 문장 수(요약+안건+특이점+다음 결정) | packHash |
|---|---|---|---|
| 스페이스 orders/default | ko | 9 (1+4+2+2) | `7160ddcd3767ddb9416a38e0141c1e301355df1e378c2e9732fc344bffa3aeb1` |
| 스페이스 orders/default | en | 9 (1+4+2+2) | 위와 같음 |
| 스페이스 orders/payments | ko | 9 (1+4+2+2) | `e158fd79a03cd6116899bcf93f7ce334969987a162b4aeb2f5bca2f96765410b` |
| 스페이스 orders/payments | en | 9 (1+4+2+2) | 위와 같음 |
| 인텐트 checkout-redesign | ko | 8 (1+4+1+2) | `5ff36ac8305a1b185fa5f014afbb60a78921acc4579048accccf8cffe88e78ff` |
| 인텐트 checkout-redesign | en | 8 (1+4+1+2) | 위와 같음 |

- 여섯 편 모두 판정은 at-risk다(묶음에 높음 특이점이 있음).
- 시험(`samples.test.ts`)이 지금 데모 묶음 해시와 파일의 packHash가 같은지, 버린 수 0, 안건 3~5, 데모 사람 이름·이메일 0건, 크기 ≤ 32KB를 본다.

## 7. CI 어림

- 새 시험은 server 17파일·web 5파일이고 대부분 순수·서비스·화면 시험이다. 데모 서버를 띄우는 파일 넷은 몇 초씩 걸린다. verify 작업은 약 +45초로 어림한다.
- e2e는 새 명세 5개(로컬 약 12초)와 U32의 4782 시험 하나(약 1초)가 더해진다. CI(Node 22)에서는 약 +40~60초다. 작업 제한 45분 안이다.
- CI 상태: U34·U35·U43 푸시는 GitHub 계정 결제 문제로 작업이 시작하지 못했다. 결제가 고쳐진 뒤 처음 도는 실행이 U36까지 한꺼번에 시험한다(`cicd-pipeline.md` 1절 4단계).

## 8. 규칙 점검

- 셸 쓰기·리다이렉션·/tmp 쓰기는 하지 않았다. 형식은 `npx prettier <파일>`의 출력을 diff로 보고 손으로 맞췄다.
- verify와 e2e가 도는 동안 파일을 고치지 않았다.
- 바깥 호출, AWS 자격 증명, `~/.aws` 읽기는 하지 않았다. 실제 SDK 시험은 지어낸 AWS 파일과 주입한 요청 처리기만 쓴다.
- 데모 기록(`demo/workspaces/`)은 바꾸지 않았다. `demo/briefing-samples.json`만 새로 만들었다.
- `traceability.json`의 target은 모두 있는 파일 경로 하나다. NFR12.361은 Deferred(Build and Test의 수동 1회)다.
- 커밋·푸시는 하지 않았다(lead 몫).

## 9. 코드 검토 반영 (review-01, READY, Minor 7)

| ID | 처리 | 바꾼 곳 |
|---|---|---|
| R-01 | 고침. 미리보기 요청마다 세대 번호를 잡는다(`useRef`). 응답이 오면 세대가 같을 때만 `setPreview`·`setNote`·`reload`를 부른다. `cancel()`은 세대를 올린다. 그래서 로딩 중 [취소]·Esc 뒤에 늦게 온 응답은 모달을 다시 열지 않는다 | `src/web/u11-briefing/briefing/use-briefing.ts`. 시험 하나: `tests/u36-briefing-controls/web/preview-modal.test.tsx` "keeps the modal closed when the preview answers after [취소] during loading" |
| R-02 | 고침. 모드 비교에 `policyKey(p)`(`controlled:<mode>` 또는 kind)를 쓴다. POST와 `preview()` 두 곳이다. 이제 await 동안 simulated ↔ real로 바뀌어도 409 `READ_IN_PROGRESS`다. TS 좁히기 때문에 `kind` 비교도 그대로 둔다 | `src/server/u11-briefing/briefing/service.ts`. 시험 하나: `generate-order.test.ts` "answers 409 when the simulation turns into real mode, for the POST and the preview"(포트 0회, 장부 0) |
| R-03 | 받아들인 위험이고 코드는 바꾸지 않았다. 앱에서 `controls` 없는 경로를 만드는 곳은 `main.ts`뿐이고, 늘 `controls`를 넘긴다. `controls` 없이 `enabledFor`와 `real`을 함께 주면 실제 포트를 여는 시험 전용 모양이 타입상 남는다. 그런 U33~U35 시험을 `controlledSetup`으로 옮기는 일은 deferred-backlog 몫이다(항목은 lead가 쓴다) | - |
| R-04 | 고침. 네 번의 PUT마다 `briefing.json`을 얼린 U35 규칙으로 읽는다(`[true, true, true, true]`). 마지막 상태 단언도 그대로 둔다 | `tests/u36-briefing-controls/server/rollback.test.ts` |
| R-05 | 고침. 머리 주석을 `briefing-controls` 청크와 `loadBriefingControls = () => import('./BriefingControls.tsx')`로 바꿨다. 문구 키 접두어 `u11.briefing-consent.`를 남긴 이유도 한 줄 적었다(처음 계획의 이름이고, 청크 이름만 나중에 바뀌어 키를 옮길 필요가 없었다) | `settings/ConsentModal.tsx`, `settings/BriefingControls.tsx` |
| R-06 | 고침. **고정 높이 스크롤을 모달 자체의 스크롤로 바꿨다.** 인라인 `style`(`maxHeight`·`overflow`·`whiteSpace`)을 없앴다. 팩 JSON은 Cloudscape `Box variant="pre"`로 그린다. Cloudscape의 pre는 긴 줄을 감싸지 않는다(Box CSS에 `white-space` 규칙이 없다). 그래도 모달 본문의 스크롤 안에 머물러 밖으로 나가지 않는다. e2e 장면 3에서 400자 라벨 줄을 넣어 확인했다: 페이지 가로 넘침 없음, 넘치는 스크롤 칸의 오른쪽 끝이 대화 상자 안. 다른 부품이나 새 CSS 값은 쓰지 않았다 | `src/web/u11-briefing/briefing/PreviewModal.tsx`, `tests/e2e/u36-briefing-controls/briefing-controls.spec.ts`(긴 줄 확인과, 팩을 연 상태의 axe) |
| R-07 | 기록. 2절 편차 10에 한 줄을 더했다 | 이 문서 |

**반영 뒤 숫자**
- `npm run verify` 종료 코드 0
- `npm test` 564파일 **3,499개**(+2), 줄 **97.31%**
- e2e **243개**(개수는 같다. 장면 3에 단언이 더해졌다)
- U36 단독 시험 114개
- `npm run lint`·`npm run typecheck` 통과, 경계 메시지 56
- 경로 줄 커버리지: `consent-rules.ts` 98.92%, 나머지 넷 100%. `service.ts` 96.90%

| 경로 | Node 22·24 | Node 26(참고) | 3절 대비 |
|---|---|---|---|
| 진입 | **705,807B** | 704,925B | -6B, 판정선 706,138B 안 |
| `briefing` | **12,420B** | 12,307B | -12B(인라인 style 없앰), 남는 몫 3,964B |
| `briefing-settings` | **3,742B** | 3,712B | +1B |
| `briefing-controls` | **3,610B** | 3,538B | +1B |
