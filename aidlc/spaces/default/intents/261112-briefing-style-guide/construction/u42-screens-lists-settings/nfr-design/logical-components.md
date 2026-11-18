# 논리 구성 요소 — U42 u42-screens-lists-settings

> 입력: 이 단위 성능·보안 설계, 기능 설계(`frontend-components.md`), 지금 코드 조사(2026-11-18)

## 화면 — 바꾸는 파일

| LC | 파일 | 청크 | 바꾸는 것 | 규칙 |
|---|---|---|---|---|
| LC-1 | `src/web/app-shell/visual/FieldWidth.tsx`(새), `visual-kit.css`, `visual/index.ts` | 진입 | 감싸는 부품과 class | BR425.1 |
| LC-2 | `src/web/app-shell/visual/tokens.css`(진입), `tokens.ts`(시험·빌드) | 진입 | `TOKEN_TABLE.size` → `--atlas-size-field: 30rem`, `--atlas-size-explorer-tree: 20rem` | BR424.2·425.1 |
| LC-3 | `src/web/u6-governance/plugins-tabs/AidlcCatalogTab.tsx` | governance-plugins | `Cards variant="full-page"`, 기여 `TintedBadge` | BR422.1·422.2 |
| LC-4 | `src/web/u6-governance/slots/GovernanceSlots.tsx` | 진입 | 버전 배지 `TintedBadge`(info·warning) | BR422.3 |
| LC-5 | `src/web/u1-walking-skeleton/ExplorerPage.tsx`, `IntentList.tsx` | 탐색(lazy) | 안내·찾지 못함 줄을 IntentList의 `notice` 속성 → `Table` `filter` 자리로, 0건이면 숨김, 흐림은 줄에만(PD-6) | BR424.1 |
| LC-6 | `src/web/u1-walking-skeleton/u1.css` | 탐색 | 트리 칸 폭 `var(--atlas-size-explorer-tree)`, 구분선 `var(--atlas-shell-border)`, 본문 `align-items: stretch` | BR424.2 |
| LC-7 | `src/web/u2-ingestion/SettingsPage.tsx` | 진입 | 읽기 주기 `Form` actions [저장], 출처 추가·읽기 주기 입력 `FieldWidth` | BR425.1·425.2 |
| LC-8 | `src/web/u10-value-insights/BaselineSettingsSection.tsx` | value-insights | 입력 셋 `FieldWidth` | BR425.1 |
| LC-9 | `src/web/u11-briefing/settings/BriefingSettingsPart.tsx`, `api.ts`, `settings-messages.ts` | briefing-settings | 폼 상태 주인, 모듈 부품 순서 그리기, 불러오기 상태 셋(failed면 받는 곳 그대로인 저장만), [저장] 하나, 400·409 처리(SD-1 표), `REASONS`에 `empty`·`not-positive`, `FieldWidth` | BR425.1·425.3 |
| LC-10 | `src/web/u11-briefing/settings/BriefingControls.tsx`, `consent-messages.ts` | briefing-controls | 내보내는 것: `BriefingSwitch`, `PeriodLimitField`(오류 문구 직접), `ConsentLine`, `ConsentModal`, `limitOf`, `needsConsent`(SD-1 표). [상한 저장] 없앰. 넘치면 `saveBodyOf`·오류 매핑도 여기로 옮김(PD-2) | BR425.3 |
| LC-10a | `src/web/u11-briefing/settings/boundary.tsx` | 진입 | 통제 모듈 불러오기: 약속 기억, 실패하면 지움(PD-3) | NFR6.421 |

## 시험

| LC | 자리 | 내용 |
|---|---|---|
| LC-11 | `tests/u42-screens-lists-settings/web/` | 플러그인(variant, 배지 둘), 탐색(안내 자리, 고름 → 없음, not-found 자리, 0건이면 empty만), 설정(저장 단추 수와 자리, 브리핑 저장 일곱 갈래 SD-1, `needsConsent` 표 여섯 칸, needs-renewal에서 상한만 저장 → 모달 없음, 불러오기 실패·다시 시도·두 번째 실패 안내, failed에서 받는 곳 그대로 저장 가능, 400 두 필드·empty), FieldWidth, 토큰 대조(17), u1.css에 px 너비 없음 |
| LC-12 | `tests/e2e/u42-screens-lists-settings/screens-lists-settings.spec.ts` | 설정 폭(1440·600, 샘플 + 흉내), 트리 320px·선·높이, 탐색 첫 화면 axe, 플러그인 탭 axe, 분모 0 게이지 '—', 설정 axe(켜짐·꺼짐·오류) |
| LC-13 | `tests/e2e/helpers/briefing.ts` | `resetFakeBriefing`이 프로필·리전·모델도 되돌림 |
| LC-14 | 기존 시험의 기대값 이동 | U19·U28(안내 자리), U6·U16(Cards variant·배지), U2(읽기 주기 [저장] 자리), U35·U36 설정 화면·e2e([상한 저장] 없음), U37 `tokens.test.ts`(토큰 수 15 → 17) |

## 실패 영역

| 영역 | 넘어가지 않게 하는 것 |
|---|---|
| 통제 모듈 불러오기 | 실패 상태와 [다시 시도]. 다른 설정 컨테이너는 그대로 쓴다 |
| 동의 | 화면은 본 값으로만 동의한다. 서버의 409·400이 마지막 방어선이다 |
| 청크 크기 | 넘치면 통제 청크로 옮긴다. 그래도 넘치면 멈추고 묻는다 |
