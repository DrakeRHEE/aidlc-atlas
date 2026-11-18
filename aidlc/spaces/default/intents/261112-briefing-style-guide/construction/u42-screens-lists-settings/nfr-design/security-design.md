# 보안 설계 — U42 u42-screens-lists-settings

> 입력: 이 단위 NFR 요구 `nfr-requirements/security-requirements.md`(NFR2.421~2.423, NFR3.423, NFR4.421, NFR5.421, NFR6.421, NFR7.421, NFR9.421, NFR11.421, NFR12.421), 기능 설계 BR425.3, U36 BR361.2·362.1·362.3, 지금 코드(`BriefingControls.tsx` `choose`는 동의가 valid가 아닐 때만 모달을 엶)

## SD-1. 동의는 사람이 본 값에만 (NFR2.421)

**폼 상태의 주인:** 설정 부분이다. 폼 값은 `{ profileName, region, modelId, periodLimit }`이고, 저장된 설정과 동의 기록은 GET 결과다.

**동의가 필요한지의 판정(검토 Major 1).** 웹은 서버 판정을 다시 만들지 않는다. GET 결과의 `consent.state`와 `changed`(U36 C53)는 서버가 묶음 판까지 넣어 잰 값이다. 웹은 이것과 '폼의 받는 곳이 저장된 받는 곳과 다른가'만으로 정한다. 이 판정은 통제 모듈의 순수 함수 `needsConsent({ action, enabled, consentState, recipientChanged })` 하나에 둔다.

| action | 동의가 필요한 때 | 서버 규칙(U36) |
|---|---|---|
| `enable`(스위치 켜기) | `consentState !== 'valid'` 또는 `recipientChanged` | BR361.2: 켜짐을 false → true로 바꾸는 PUT은 동의가 valid여야 함 |
| `save`([저장], 켜진 채) | `recipientChanged` | BR362.3: 켜진 채 받는 곳을 바꾸는 PUT만 동의를 봄. 상한만 바꾸는 PUT은 needs-renewal이어도 저장됨 |
| `save`(꺼진 채) | 늘 아님 | BR362.3: 꺼진 채 바꾸면 그대로 저장 |

`recipientChanged`는 폼의 프로필·리전·모델이 GET의 저장된 셋과 글자 그대로 하나라도 다를 때 참이다. 묶음 판은 `consentState`가 이미 담는다. 그래서 판이 올라 needs-renewal이면 켜기는 모달을 연다. 켜진 채 상한만 바꾸는 저장은 모달 없이 저장된다(서버와 같음).

**스위치(`BriefingSwitch`)가 켜기를 누를 때:**
1. 상한 값을 `limitOf`로 검사한다. 틀리면 상한 아래에 이유를 보이고 끝낸다(PUT 0회, 꺼진 채).
2. `needsConsent({ action: 'enable', … })`가 참이면 모달을 연다. 모달은 폼 값을 보인다. [동의하고 켜기]를 누르면 PUT `{enabled: true, consentAccepted: true, consentFor: 폼 값 + 지금 묶음 판, + 바뀐 폼 값}`이 나간다.
3. 거짓이면 모달 없이 PUT `{enabled: true, + 바뀐 폼 값}`이 나간다. 바뀐 것이 상한뿐이면 이 길이다.
4. 모달 [취소]는 PUT 0회다. 꺼진 채이고 폼 수정은 그대로다.

**끄기:** PUT `{enabled: false}`만 나간다. 폼 수정은 그대로다.

**[저장]:**
1. 상한을 검사한다.
2. `needsConsent({ action: 'save', … })`가 참이면 모달을 먼저 연다(같은 consentFor 규칙).
3. 아니면 PUT으로 바뀐 폼 값만 보낸다.

**400·409 처리(검토 Minor 2).** 켜기·[동의하고 켜기]·[저장]이 받은 응답을 이렇게 다룬다.

| 응답 | 화면 |
|---|---|
| 400 `fields[]` | 모달이 열려 있으면 닫고, 이유를 각 입력 아래에 보인다. `empty`(빈 프로필)는 프로필 아래 '프로필 이름을 넣어 주세요'다. `REASONS`에 `empty`·`not-positive`를 더한다. 문구는 ko·en이다 |
| 409 `consent-stale` | 새 GET 값으로 모달을 다시 연다 |
| 409 `consent-required` | 모달을 연다(경합으로 서버가 먼저 바뀐 경우) |

**서버가 마지막 방어선이다.** 판정은 U36 서버 그대로다.

## SD-2. 바깥 호출과 글자 (NFR2.422·2.423)

U42는 서버를 바꾸지 않는다. 화면 글자는 모두 React 글자 자식이다. 대상은 플러그인 이름, 기여 종류, 버전 배지, 탐색 안내, 오류 이유다.

## SD-3. 경계 (NFR11.421)

- **설정 부분(`BriefingSettingsPart.tsx`):**
  - 통제 모듈에서 값을 정적으로 가져오지 않는다. 가져오는 것은 `import type`뿐이다.
  - 함수와 부품은 불러온 모듈 객체로만 쓴다(`controls.limitOf`, `<controls.BriefingSwitch …/>`).
- **통제 모듈의 세 파일:** 서로 정적으로 가져와도 된다. 다만 설정 부분과 설정 문구는 정적으로 가져오지 않는다(U36 규칙).
- **묶음 시험:** check-bundle의 `briefing-settings` 경로 파일 목록에 통제 청크가 없어야 한다. 경로 줄과 U36 묶음 시험이 이를 본다.
- **ESLint:** 새 규칙은 두지 않는다. 묶음 시험이 막는다. 메시지 수는 그대로다.

## SD-4. 접근성 (NFR3.423, NFR4.421)

- **플러그인**
  - `Cards variant="full-page"`의 머리는 h2 하나다.
  - 기여 배지는 `TintedBadge` neutral이다.
  - 버전 배지는 `TintedBadge` info(파랑이던 것)이거나 warning(severity-medium이던 것)이다. 셋 다 U38 대비 시험의 뜻 목록에 있다.
- **탐색**
  - 안내는 `Table` `filter` 자리에 있는 빈 상태 부품이다. 제목은 heading이 아니다.
  - 키보드 순서는 표 머리 → 안내 → 표 줄이다.
- **설정**
  - 입력은 모두 `FormField`의 보이는 이름과 오류 연결을 가진다(Cloudscape).
  - 스위치는 `RadioGroup`(U36)이다.
  - 불러오기 실패 안내의 [다시 시도]는 단추다.
- **문구:** [상한 저장] 문구 키를 없앤다. 새 문구 '브리핑 설정 일부를 불러오지 못했습니다'는 ko·en이다.
  - change: 2026-11-18 요청자 A, 청크 넘침 — 문구를 줄였다. 불러오기 실패 안내는 진입의 `u2.lazy.failed`('이 부분을 불러오지 못했습니다' / 'This part could not be loaded')를 다시 쓰고, [다시 시도]와 함께 브리핑 컨테이너 안에 있다. 두 번째 실패 '페이지를 새로 고쳐 주세요' / 'Reload the page', 받는 곳 안내 '지금은 받는 곳을 바꿀 수 없습니다' / 'The recipient cannot change now'도 ko·en 쌍이다.
- **e2e:** axe 두 테마로 본다. 대상은 플러그인 탭, 탐색 첫 화면, 설정(샘플·흉내 켜짐·꺼짐·입력 오류·불러오기 중)이다.

## SD-5. 시험 격리 (NFR9.421)

- `tests/e2e/helpers/briefing.ts`의 `resetFakeBriefing`을 PUT `{enabled: false, periodLimit: 200, profileName: '', region: 'us-east-1', modelId: 기본 모델 ID}`로 고친다.
- U36 명세의 `afterEach`가 이미 이것을 부른다.
- U42 명세도 같은 도우미를 쓴다.
- **초기화 뒤의 시작 상태(검토 Minor 6):** 동의 기록은 지울 수 없다(U36 BR361.3). 그래서 앞 명세가 동의했으면, 초기화 뒤 상태는 none이 아니라 needs-renewal이다(받는 곳이 기본값으로 바뀜). U42 명세는 시작 상태를 'none 또는 needs-renewal'로 본다. 켜기는 어느 쪽이든 동의 모달을 연다고 기대한다.
