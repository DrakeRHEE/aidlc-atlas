# 기능 설계 질문 — U35 u35-bedrock-client

> 입력: `inception/units-generation/unit-of-work.md`(U35 정의), `unit-of-work-story-map.md`(US3.5·US3.6·US4.3·US4.5), `inception/user-stories/stories.md`(AC3.5.1~AC3.5.4, AC3.6.1~AC3.6.3, AC4.3.1~AC4.3.5, AC4.5.1~AC4.5.2), `inception/requirements-analysis/requirements.md`(FR3.6, FR3.8, FR4.4, FR4.6, FR4.7, NFR2, NFR7, NFR10), `inception/domain-design/components.md`(BedrockGateway, BriefingService, BriefingSettingsStore, BriefingScreens), `inception/contract-design/contract-summary.md`(C50·C53·C54), 참고 자료 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md` 1장, 지금 코드 `src/server/u11-briefing/briefing/{port,fake-port,service}.ts`, `src/web/u11-briefing/briefing/briefing-messages.ts`, `src/web/u2-ingestion/SettingsPage.tsx`.
>
> 코드 조사로 알게 된 것:
> - 포트(C54)·가짜 클라이언트·실패 코드 다섯·카드의 실패 문구는 U33에 이미 있다. 카드 머리의 생성 정보는 지금 `{시각} · {모델}`이고 비용이 없다.
> - 모델 설정은 지금 고정 값(`FAKE_MODEL_CONFIG`)이다. 설정 저장소(C53 `/briefings/settings`)는 아직 없다. U35가 프로필 이름·리전·모델을 만들고, 켜짐·동의·횟수는 U36이 더한다.
> - 동의 화면의 계정 확인(`describeRecipient`의 `accountId`)은 U36 FD가 방법을 정한다(unit-of-work U36 메모). U35는 `crossRegion`(모델 id가 `global.`인지)만 채운다.
>
> 답은 `[Answer]:` 뒤에 적는다. 선택지 밖이면 X에 적는다.

## Q1. 자격 증명을 어디서 얻을까?

- A. 설정의 프로필 이름 하나에서만 얻는다(추천). 그 프로필에 걸린 SSO나 credential_process는 된다. 환경 변수 키(`AWS_ACCESS_KEY_ID`)와 기본 프로필(`default`)로 넘어가지 않는다. 프로필 이름이 비었거나 없는 프로필이면 자격 증명 오류다(AC4.3.4).
- B. AWS SDK 기본 체인을 그대로 쓰고 프로필 이름만 넘긴다. 셸에 환경 변수 키가 있으면 그것이 프로필보다 먼저 쓰인다.
- X. Other (please specify)

[Answer]: A

## Q2. 카드와 설정에 모델을 어떻게 보일까?

- A. 아는 모델 id는 이름으로 보인다(추천). 예: `global.anthropic.claude-opus-5-5` → "Claude Opus 5.5". 모르는 id는 그대로 보인다. 이름 표는 코드 안의 작은 표다.
- B. 늘 모델 id 그대로 보인다.
- X. Other (please specify)

[Answer]: A

## Q3. 설정 화면에서 모델을 어떻게 고를까?

- A. 아는 모델 목록을 제안하는 입력란이다(추천). 목록 밖 id도 꼴 검사를 통과하면 쓸 수 있다. 꼴은 `global.`·`us.` 같은 추론 프로필 접두 또는 `anthropic.`으로 시작하는 id다. 기본값은 `global.anthropic.claude-opus-5-5`다.
- B. 아는 모델 목록에서만 고른다. 새 모델을 쓰려면 앱을 고쳐야 한다.
- X. Other (please specify)

[Answer]: A
