# 논리 구성 요소 — U36 u36-briefing-controls

> 입력: 이 단위의 성능·보안·확장성·신뢰성·관측 설계, 기능 설계, 지금 코드 조사(2026-11-17)
>
> 새 파일과 바꾸는 파일을 한곳에 모은다. 경로는 코드 생성 계획의 출발점이다.

## 서버 — 새 파일

| LC | 파일 | 하는 일 | 성질 |
|---|---|---|---|
| LC-1 | `src/server/u11-briefing/briefing/consent-rules.ts` | `parseControls`, `consentStateOf`, `routingOf`(BR363.1), `mergeControlsUpdate`(닫힌 필드, consentFor 대조, 빈 프로필), 기본값 상수 | 순수, PATH 95% |
| LC-2 | `src/server/u11-briefing/briefing/usage-window.ts` | `normalize`(먼 미래 당김), `countInWindow`, `nextAtOf`, `pruneWindow`(창 밖·200개), `wasNotSent`(SD-2 표), 상수(기본 20·1일·최댓값 200) | 순수, PATH 95% |
| LC-3 | `src/server/u11-briefing/briefing/sample-briefings.ts` | `parseSampleFile`(편마다 검사), `sampleKeyOf`, 표지 상수 | 순수, PATH 95% |
| LC-4 | `src/server/u11-briefing/briefing/controls-store.ts` | `BriefingControlsStore.open/current/save` — 섹션 `briefing-controls` | app-settings 섹션 쓰기 |
| LC-5 | `src/server/u11-briefing/briefing/usage-ledger.ts` | `UsageLedger.open/usage(now)/reserve(now)/persist()/release(token)` — 섹션 `briefing-usage`, 기억 배열 | app-settings 섹션 쓰기, PATH 95% |
| LC-6 | `src/server/u11-briefing/briefing/mode.ts` | `briefingModeOf({dataMode, fakeFlag})` → sample·simulated·real(SD-4) | 순수, PATH 95% |
| LC-7 | `src/server/u7-demo/briefing-samples.ts` + `u7-demo/index.ts` 다시 내보내기 | `loadBriefingSamples(appRoot)` — `demo/briefing-samples.json` 원본 읽기, 실패면 null. `main.ts`는 `u7-demo/index.ts`로만 가져온다 | u7-demo(읽기만). ESLint U7 메시지의 'demo/demo-guide.json only'를 'demo/ 파일만'으로 고친다. 그 글자를 단언하는 시험이 있으면 기대값만 고친다(검토 Minor 7) |
| LC-8 | `demo/briefing-samples.json` | 여섯 편(Q3 A), `marker: atlas-briefing-samples-v1` | 데모 데이터 |

## 서버 — 바꾸는 파일

| LC | 파일 | 바꾸는 것 |
|---|---|---|
| LC-9 | `briefing/service.ts` | 정책을 `briefingModeOf`로, `generate` 14단계(PD-1), (13)의 대조와 `abortBeforeSend`(PD-1a), `preview()`, 샘플 POST·GET(BR368), `SendSettings` 한 벌, 나가지 않은 호출이면 장부에서 지움, 새 로그 줄 여덟 |
| LC-10 | `briefing/routes.ts` | GET `/briefings/preview`(닫힌 질의, `no-store`, 샘플 400) |
| LC-11 | `briefing/settings-routes.ts`, `settings-rules.ts`, `settings-store.ts` | 뷰에 enabled·periodLimit·periodDays·consent·recipient, PUT 판정 순서(SD-3), 두 섹션 쓰기 순서, 모드 판정 공유. `LATER_FIELDS` 없앰 |
| LC-12 | `src/server/main.ts` | `BriefingControlsStore`·`UsageLedger` 열기, `loadBriefingSamples` 넘기기, 플래그 넘기기 |
| LC-13 | `src/server/app-settings/index.ts` | `SECTION_OWNERS` 두 줄 |
| LC-14 | `src/shared/contracts/briefings.ts` | `BriefingUsage.nextAt`, outcome 토큰 필드, `BriefingPreview`(running 포함), 설정 뷰·PUT 필드, `consent-stale`, `BRIEFING_SETTINGS_CONFLICTS`, reasons `not-positive`·`empty`. 모두 선택 필드 |

## 화면

| LC | 파일 | 청크 | 하는 일 |
|---|---|---|---|
| LC-15 | `src/web/u11-briefing/briefing/BriefingCard.tsx` | briefing | 머리(배지는 제목 옆, actions에 생성 정보와 [다시 만들기]), 본문 순서, 판정 중립, 버린 수 늘 보임, 막힘 경고 |
| LC-16 | `briefing/PreviewModal.tsx`(새) | briefing | 미리보기 모달(BR364.3) |
| LC-17 | `briefing/use-briefing.ts` | briefing | 미리보기 요청, 막힘 답 들고 있기, running이면 조회, pack-changed면 한 번 다시 |
| LC-18 | `briefing/briefing-messages.ts` | briefing | 새 문구 ko·en |
| LC-19 | `BriefingSlot.tsx`·`AnomalySlot.tsx` | anomalies | off + sample이면 '샘플 없음' 문구, 링크 없음 |
| LC-20 | `settings/BriefingSettingsPart.tsx`, `settings/api.ts`, `settings/settings-messages.ts` | briefing-settings | 스위치·상한·동의 상태 줄·[다시 동의], 켤 때와 켜진 채 받는 곳 저장 때 동의 모달, consent-stale이면 다시 열기 |
| LC-21 | `settings/ConsentModal.tsx`(새), `settings/consent-messages.ts`(새) | briefing-consent(새) | 동의 모달(BR363.3). `settings/`의 다른 파일을 정적으로 가져오지 않는다(`import type`만, PD-3) |
| LC-22 | `settings/boundary.tsx` | 진입 | `loadConsentModal = () => import('./ConsentModal.tsx')`를 설정 부분에 속성으로 넘김(PD-3) |

## 도구·설정

| LC | 파일 | 바꾸는 것 |
|---|---|---|
| LC-23 | `vite.config.ts` | `briefing-consent` 그룹, `briefing-settings` 그룹에서 두 파일 뺌 |
| LC-24 | `scripts/check-bundle.mjs`·`.d.mts` | `BRIEFING_CONSENT_*`, `CHART_CHUNKS` 줄, `SERVER_ONLY_TEXTS`에 샘플 표지 |
| LC-25 | `eslint.config.js` | `BRIEFING_PURE_FILES`에 LC-1·2·3·6(메시지 56 그대로). U7 메시지 글자 고침(LC-7) |
| LC-26 | `vitest.config.ts` | PATH_TARGETS +5(89), 새 시험 폴더 `tests/u36-briefing-controls/{server,web}` |
| LC-27 | `README.md` | 브리핑 절: 켜기·동의·횟수 상한, 계정 확인 안 함 한 줄 |

## 시험

| LC | 자리 | 내용 |
|---|---|---|
| LC-28 | `tests/u36-briefing-controls/server/` | 순수 셋, 저장소 둘, 설정 라우트, 미리보기 라우트, POST 14단계·동시성·셈, 샘플, 흉내·실제 모드, 되돌리기 고정 사본, 로그 훑기. 첫 두 줄 `installNoNetwork()` |
| LC-29 | `tests/u36-briefing-controls/web/` | 카드 머리·순서·판정·버린 수·마크업 글자, 미리보기 모달, 동의 모달, 설정 부분, 막힘 경고 넷, 샘플 없음 |
| LC-30 | `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` | 항목 셋(PD-2) |
| LC-31 | `tests/e2e/u36-briefing-controls/briefing-controls.spec.ts` | RD-5의 e2e |

## 실패 영역

| 영역 | 넘어가지 않게 하는 것 |
|---|---|
| 바깥 호출 | 동의·켜짐·장부를 다 지나야만 부르고, 한 벌 값으로만 부른다(SD-1) |
| 장부 | 쓰기 실패면 보내지 않는다. 깨지면 다시 센다(RD-1) |
| 설정 두 섹션 | 쓰는 순서와 보내기 전 검사로 동의 없는 전송을 막는다 |
| 샘플 파일 | 문제가 있으면 샘플 없음으로 보고, 앱은 그대로 돈다 |
| 화면 | 경고와 실패는 카드 안에만 둔다. 특이점 목록은 그대로다 |
