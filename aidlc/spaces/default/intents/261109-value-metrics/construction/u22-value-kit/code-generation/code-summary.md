# 코드 요약 — u22-value-kit (Code Generation)

## 만든 파일

| 파일 | 내용 |
|---|---|
| `src/web/app-shell/visual/delta-format.ts` | 순수 — 칩 표기 계산 전부(NFR6.221 입력→표기 표 전 분기): pct 절댓값·half-up 정수 반올림·state 부호 접두, 상태 문구 키, state×goodDirection→색 의미(없으면 중립). PATH_TARGETS 등재(소유 u22-value-kit) |
| `src/web/app-shell/visual/value-format.ts` | 순수 — `moneyWhole`(통화 소수 자릿수 표 USD2·KRW0, 0 쪽 절단, 비유한·잘못된 통화 코드 → 빈 문자열)·`hoursWithDays`(÷24, half-up 1자리, `.0` 제거, 0/음수/NaN 병기 생략). PATH_TARGETS 등재(소유 u22-value-kit) |
| `src/web/app-shell/visual/DeltaChip.tsx` | 부품 — delta-format 결과만 그림. 기호 aria-hidden + 상태 글자 상시 포함(백분율 옆은 SR 전용), 색은 delta 변수 참조만, noteText는 Cloudscape Popover(정보 아이콘 Button, 내장 포커스 관리) |
| `src/web/app-shell/visual/EmptyStateKit.tsx` | 부품 — 제목+한 줄 설명+행동(있을 때만), positive ✓ 톤(아이콘 장식 + SR용 "좋은 소식" 문구) |
| `tests/u22-value-kit/web/delta-format.test.ts` | 14개 — 입력→표기 표 전 행 + 색 매핑 전 조합 |
| `tests/u22-value-kit/web/value-format.test.ts` | 12개 — moneyWhole·hoursWithDays 표 전 행, ko·en |
| `tests/u22-value-kit/web/DeltaChip.test.tsx` | 9개 — 상태 4종 렌더·색 변수·aria·Popover 키보드(Enter 열기/Esc 닫기/포커스 유지)·바깥 클릭 닫기·위험 문자·ko/en |
| `tests/u22-value-kit/web/EmptyStateKit.test.tsx` | 5개 — 규격 구성·행동 유무·✓ 톤·위험 문자·ko/en |

## 바꾼 파일

| 파일 | 변경 |
|---|---|
| `src/web/app-shell/visual/colors.ts` | `SEMANTIC_MEANINGS`·`SEMANTIC_COLORS`에 `delta.good`·`delta.bad`·`delta.neutral` 3행 추가(변수 `--atlas-g/t-delta-*`) — status 범위의 기존 토큰 재사용(good=`colorChartsStatusPositive`, bad=`colorChartsStatusHigh`, neutral=`colorChartsStatusNeutral`) |
| `src/web/app-shell/visual/semantic-colors.css` | 같은 3종의 라이트(`:root`)·다크(`body.awsui-dark-mode`) 값 쌍 추가 — 기존 동등성(BR80.3)·대비(BR80.4) 시험이 자동 검사(통과) |
| `src/web/app-shell/visual/messages.ts` | 의미 이름 3종 + 상태 문구 4종(`delta.up/down/none/new`)·단서 라벨(`delta.noteLabel`)·좋은 소식(`empty.positive`)·시간 템플릿(`format.hours`/`hoursDay`/`hoursDays`) ko·en |
| `src/web/app-shell/visual/visual-kit.css` | 레이아웃 클래스 `.atlas-delta`·`.atlas-delta__chip`·`.atlas-empty` 추가(색 없음 — 관례 유지) |
| `src/web/app-shell/visual/index.ts` | 신설 부품·함수 export 추가 — 기존 export 불변 |
| `vitest.config.ts` | ① server/web 프로젝트 include에 `tests/u22-value-kit/web/**/*.test.ts(.tsx)` 추가(러너 준비, Step 1), ② PATH_TARGETS에 `delta-format.ts`·`value-format.ts` 2곳(소유 `u22-value-kit`) |
| `tests/u10-visual-kit/server/semantic-colors.test.ts` | 기대값만 갱신: 의미 수 28→31(목록 확장 — U17 선례 주석 방식, 단언 수 불변) |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 기대값만 갱신: 전체 PATH_TARGETS 32→34(단언 수 불변, 사유 주석) |

## 핵심 결정

- **모순 입력 안전(NFR6.221)**: pct를 절댓값으로 받아 half-up 반올림하고 부호는 state에서 파생 — 부호 모순 입력도 표기 일관.
- **금액은 0 쪽 절단(truncate)**: 음수에서 floor가 절대 금액을 키우므로 쓰지 않음(-150¢ → `-$1`) — 가치 주장 비과장 원칙(FR3.2a).
- **Popover 닫힘은 Cloudscape 내장 동작 그대로**: Esc(포커스 트리거 유지)·바깥 클릭. 공개 API에 "트리거 재클릭 닫힘"이 없고(controlled visible은 내부 API), 보안 설계가 "내장 포커스 관리 그대로, 자체 코드 금지"를 명령하므로 W2의 "다시 누름 → 닫힘"은 내장 dismissal로 대체했다(아래 편차).
- **영문 단수 보정**: 24h → en `(1 day)` — `format.hoursDay` 단수 키 추가(표의 ko 예시 `(1일)`은 그대로).
- **delta 색은 status 토큰 재사용**: verdict/trace와 같은 green·red·neutral이라 "같은 의미=같은 색"(FR9.1)과 대비 기준(BR80.4)이 기존 값 그대로 성립 — 새 토큰 추출 없음.
- **상태 글자 상시 포함(BR201.4)**: 백분율이 있으면 `.atlas-visually-hidden`으로 SR 전용, 없으면(생략·none·new) 가시 표기.

## 시험 수·결과

- 단위 한정: `npx vitest run tests/u22-value-kit` — **4파일 40개 전부 통과** (종료 코드 0; 안내대로 임계값 없는 실행 하나만).
- 전체 `npm run verify` — **완주(종료 코드 0)**: 린트·형식, 타입 검사, 샘플 감사 검사, 단위/통합 **310파일 1,827개 통과**, 커버리지 **줄 96.75%**(바닥 80%)·**PATH_TARGETS 34곳 95% 전부 강제 통과**, 끝-끝 **133개 통과**(3.2분), 번들 검사 통과.
- 이 단위 소유 2곳: `delta-format.ts` **100% 줄·100% 분기**, `value-format.ts` **100% 줄**(분기 92.85 — 잘못된 통화 코드 catch는 시험이 치되 v8이 try 안 한 줄을 부분 분기로 집계; 줄 기준 100%). 신설 부품 `DeltaChip.tsx`·`EmptyStateKit.tsx`와 변경된 `colors.ts`·`messages.ts`도 줄 100%.

## 번들 실측 (NFR10.221 — 후속 U24·U25·U28용)

- 진입 묶음(gzip, 3파일 합): **703,696B / 한도 709,610B** — **잔여 여유 5,914B**.
- 직전 Build and Test 실측 703,390B 대비 **이 단위 추가 +306B**(index.ts export + delta-format/value-format/DeltaChip/EmptyStateKit + CSS; Popover·Button은 이미 진입 묶음에 있던 Cloudscape 모듈이라 증가가 작음). 지연 분리 불필요.

## 작성했지만 이 단계에서 실행하지 않은 시험

- 없음 — 작성한 40개 전부 단위 실행과 verify에서 실행됐다. (델타 색 변수의 화면 수준 axe 라이트·다크 검증은 설계대로 칩이 처음 화면에 등장하는 U24·U25의 e2e 몫.)

## 계획과의 편차

1. **W2 "다시 누름 → 닫힘"**: Cloudscape Popover 공개 API에 없음(트리거 클릭은 항상 열기; controlled visible은 내부 API). 보안 설계의 "내장 동작 그대로" 명령에 따라 Esc·바깥 클릭 닫힘(둘 다 시험)으로 대체. 열기(클릭/Enter/Space)·포커스 유지·단서 수납은 계획대로.
2. **vitest include 글롭 2개를 Step 1에서 추가**: 계획 Step 12는 PATH_TARGETS만 명시했으나, 러너가 `tests/u22-value-kit`을 집지 않아 계약의 `runner_ready_before_first_test`를 위해 선반영(vitest.config.ts는 계획 Touches에 포함된 파일).
3. **messages 형식 키(`format.hours*`)를 Step 5에서 선추가**: value-format이 하드코딩 금지(NFR8.221)로 messages 키를 읽으므로 Step 7보다 먼저 필요했다. 나머지 문구 키는 Step 7에서.
4. **`format.hoursDay` 단수 키 추가**: 계획에 없던 키 1개 — en `(1 days)` 문법 보정. ko 표기는 표 그대로.
5. **visual-kit.css 레이아웃 클래스 추가**: 계획 Touches에 명시되지 않았으나 기존 관례(크기·간격은 visual-kit.css, 색은 변수)에 따라 `.atlas-delta`·`.atlas-empty`를 추가. source-manifest에 포함.
6. **기존 시험 기대값 2곳 갱신**(28→31, 32→34): 목록·등재 수 확장에 따른 값만 변경, 단언 수·검사 내용 불변(team.md 규칙대로 사유를 이 문서에 기록).

## Assumptions & Open Questions

- 없음.
