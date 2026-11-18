# 신뢰성 설계 — U36 u36-briefing-controls

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.361~6.368, NFR3.361~3.363, NFR4.361, NFR5.361, NFR9.361, NFR12.361), 기능 설계 BR361.1·362.3·366.3~366.5·368.4, 지금 코드(`sections.ts` `quarantine` 161~170: `<name>.broken-<시각>.json`, 경고 `settings-recovered`)

## RD-1. 쓰기 실패와 깨진 파일 (NFR6.362·6.363)

| 경우 | 동작 |
|---|---|
| 장부 쓰기(12) 실패 | 기억 배열에서 그 항목을 지운다. 작업을 failed `service-error`로 끝내고(포트 0회), 합류한 요청도 같은 결과다. 실패 기억 15분. `briefing-usage-write-failed` |
| 장부 지우기 쓰기(나가지 않은 호출) 실패 | 기억 배열에서는 지우고 파일은 앞 값 그대로다(더 센 쪽). `briefing-usage-write-failed` |
| 깨진 장부 | `quarantine`(섹션 공통) 뒤 빈 장부. `briefing-usage-reset`(reason). 받아들인 위험: 그 기간에 상한만큼 한 번 더 |
| 깨진 `briefing-controls` | `quarantine` 뒤 기본값(꺼짐, 20, 동의 없음) |
| PUT의 두 번째 섹션 쓰기 실패 | 500 INTERNAL. 받는 곳만 바뀐 상태라 동의가 needs-renewal이다. 보내기 전 검사가 막는다(SD-1) |

## RD-2. 되돌리기 (NFR6.365)

- **불변식**
  - `briefing.json`의 키는 늘 `{schemaVersion, profileName, region, modelId}`이고 판은 1이다.
  - U36 코드는 `briefing` 섹션에 셋 필드만 쓴다. 저장 함수가 그 셋만 받는 모양으로 막는다.
- **시험(고정 사본)**
  - `tests/u36-briefing-controls/server/rollback.test.ts` 안에 U35 시점(`8fc4196`)의 판정을 글자로 둔다.
    - 정확한 키 목록 넷과 판 1
    - 값 모양 검사: 프로필·리전·모델의 정규식을 U35 `settings-rules.ts`에서 글자 그대로 옮긴다
    - 키 모양 검사: U35 `isSecretLike`의 규칙을 글자 그대로 옮긴다(검토 Minor 4)
  - 켜짐·동의·상한을 모두 저장한 뒤 시험용 앱 데이터 폴더의 `briefing.json`을 그 판정으로 본다.
  - 시험은 U36이 고치는 `parseBriefingSettings`를 부르지 않는다.
- **섹션 등록**: `SECTION_OWNERS`에 `briefing-controls`·`briefing-usage` → `u36-briefing-controls`를 더한다. 이름 꼴(`/^[a-z][a-z0-9-]*$/`)을 지킨다.
- **v0.4.0**: 세 브리핑 파일을 모두 모른다. 앱 데이터 폴더의 모르는 파일은 무시된다(직전 인텐트 U23 선례).

## RD-3. 다시 켜기와 시계 (NFR6.366·6.368)

- 동의와 장부는 섹션 파일에 있어 다시 켜도 남는다. 샘플 '보임'은 기억이라 다시 켜면 ready다.
- 시계: `usage-window.ts`의 `normalize(sentAt, now)`가 두 가지를 한다.
  - 지금 + 24시간보다 먼 시각은 지금으로 당긴다.
  - 당긴 수를 돌려준다. 0보다 크면 `briefing-usage-clock`을 남긴다.

## RD-4. 샘플 파일 (NFR6.364)

- `parseSampleFile(raw)`는 편마다 따로 본다. 판·필드·범위·언어 가운데 하나가 다른 편은 뺀다.
- 파일 전체가 JSON이 아니거나 판이 다르면 빈 표다. u7-demo 읽기가 실패하면 null을 넘기고, 서비스는 빈 표로 본다.
- 어느 경우든 `briefing-samples-unreadable` 한 줄이다.

## RD-5. 화면 (NFR6.361, NFR3.361~3.363, NFR4.361)

- 막힘 경고와 실패 Alert는 카드 안에만 있다. 특이점 목록은 카드의 모든 상태에서 그대로다(U33 구조).
- 모달 둘은 Cloudscape `Modal`의 초점 가두기·Esc·초점 복귀를 쓴다. 닫힐 때 초점이 갈 곳은 부르는 쪽이 ref로 넘긴다. 동의 모달은 스위치나 [다시 동의]로, 미리보기 모달은 [만들기]나 카드 머리로 돌아간다.
- 새 문구는 세 묶음이다. `briefing/briefing-messages.ts`, `settings/settings-messages.ts`, 새 `settings/consent-messages.ts`이고 모두 ko·en 쌍이다. 기존 문구 쌍 시험 방식으로 본다.
- **e2e**: 새 명세 `tests/e2e/u36-briefing-controls/briefing-controls.spec.ts` 하나다.
  - 흉내 서버(4782)
    - 설정 세 상태 axe: 꺼짐, 상한 0 입력 오류, needs-renewal. needs-renewal은 모델을 바꾸어 만든다.
    - 동의 모달: 초점, Esc, axe 두 테마
    - 만들기 → 미리보기 모달(초점, Esc, axe) → 보내기 → 결과 카드(axe)
    - 상한 1로 바꾼 뒤 다른 범위 만들기 → 횟수 경고
  - 첫 서버(4781)
    - 고른 인텐트의 샘플 만들기: 모달 없음, 머리 한 줄, 근거 펼침
    - 샘플 없는 범위의 문구
  - 콘솔 오류 감시가 필요하면 `test.use({ channel: 'chromium' })`이다(팀 관행).

## RD-6. 시험 (NFR5.361, NFR9.361)

- 새 파일 다섯을 PATH_TARGETS에 더한다(84 → 89, 검토 Minor 5). 순수 셋(`consent-rules`, `usage-window`, `sample-briefings`)과 모드 판정 `mode.ts`, 동시성을 지닌 `usage-ledger.ts`다. 개수 시험(U10 `vitest-config.test.ts`) 기대값도 고친다.
- 바뀌는 기존 기대값과 이유는 코드 요약에 전/후 표로 적고, 단언 수를 줄이지 않는다.
  - U33 카드: 본문 순서, 판정 배지 의미, 데이터 바뀜 줄의 단추
  - U33 `fake-flag`: 실제 모드 무시는 그대로, demo + 플래그는 흉내
  - U35 `startup`: '실제 모드 늘 꺼짐' → '기본 설정이면 꺼짐'
  - U35 `settings-rules`: `LATER_FIELDS`가 없어짐
  - U28·U35 check-bundle 목록, U13 고정 빌드
- 서버 시험은 가짜 포트(`testPort`)나 주입 처리기(`realTestPort`, `captureHandler`)를 쓴다. Bedrock은 부르지 않는다.
