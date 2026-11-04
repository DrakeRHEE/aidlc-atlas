# 기능 설계 질문 — U6 거버넌스

> 입력: `inception/units-generation/unit-of-work.md`(U6, R-04·R-05), `unit-of-work-story-map.md`(US4.1~US4.3, US2.4의 플러그인 칸, C19), `inception/user-stories/stories.md`(AC4.1.1~AC4.3.3), `inception/requirements-analysis/requirements.md`(FR9, FR10, NFR3, NFR5), `inception/domain-design/components.md`(GovernanceCatalog), `inception/domain-design/decisions.md`(ADR-004, ADR-007, ADR-008), `inception/refined-mockups/mockups.md`(S1 버전 분포, S2-p, S4, S5, S8, S9, C19), `inception/contract-design/contract-summary.md`(C7, C9, C10, C13, C14).
>
> 기록 형식에서 확인한 사실(질문 아님, 설계에 반영):
> - Claude Code 프로젝트 설정 `.claude/settings.json`의 `enabledPlugins`는 `"이름@마켓플레이스": true | false` 모양이다. `false`는 "선택됐지만 꺼짐"이다. 지금 기록 읽기(U2)는 `true`만 남기므로 U6이 `false` 목록도 남기도록 기록 읽기를 넓힌다(더하기만).
> - 하니스 데이터 `tools/data/harness.json`의 `plugins`는 AI-DLC 플러그인 선택 목록이다(이 저장소에는 없음).
> - 이 컴퓨터 설치 기록 `~/.claude/plugins/installed_plugins.json`은 로컬 출처에만 덧붙임 표시로 쓴다(ADR-004).
> - 버전 표식 `<하니스 폴더>/tools/data/aidlc-stamp.json`의 `frameworkVersion`과 그 파일의 커밋 이력은 U2가 이미 읽는다. 데모는 orders 프로젝트에만 표식이 있다(2.11.2).
> - 사내 문서는 스페이스의 `knowledge/documentkb/index.json`이고, 인텐트 연결은 인텐트 UUID(`intents.json`의 `uuid`)로 되어 있다.

## Question 1
카탈로그 항목(예: "jira-sync")과 프로젝트 설정의 플러그인을 어떻게 맞춰 볼까요?

A) 카탈로그 항목에 하니스별 "플러그인 ID"(예: Claude Code는 `jira-sync@company`)를 적는 칸을 두고, ID가 없으면 이름으로 맞춘다(설정의 `@` 앞 이름과 대소문자 무시 비교) (추천)

B) 이름으로만 맞춘다(`@` 앞 이름과 대소문자 무시 비교)

C) 하니스별 플러그인 ID를 반드시 적게 하고, ID로만 맞춘다

X) Other (please specify)

[Answer]: A

## Question 2
데모 모드에서 카탈로그는 어떻게 할까요?

A) 저장소의 데모 카탈로그(지어낸 사내 도구 3~4개)를 기본으로 보여주고, 데모 모드에서 고친 내용은 앱 데이터 폴더의 데모 구역에 따로 저장한다. "데모 기본값으로 되돌리기"가 있다. 실제 모드 카탈로그와 섞이지 않는다(사람 매핑표와 같은 방식) (추천)

B) 데모·실제 모드가 카탈로그 하나를 같이 쓴다

X) Other (please specify)

[Answer]: A

## Question 3
AI-DLC 버전을 보여줄 때 "오래된 버전"을 표시할까요?

A) 지금 읽은 프로젝트들 중 가장 높은 버전보다 낮으면 "최신보다 낮음" 글자 표시를 붙인다(하니스별로 비교) (추천)

B) 버전 숫자만 보여주고 표시는 붙이지 않는다

X) Other (please specify)

[Answer]: A

## Question 4
한 프로젝트가 하니스를 둘 이상 쓰면(예: Claude Code와 Kiro) 적용 현황 칸을 어떻게 보여줄까요?

A) 한 칸 안에 하니스마다 한 줄씩 상태를 보인다(예: "● 켜짐 (Claude Code)" / "○ 미적용 (Kiro)"). 카탈로그에서 그 하니스용 제공이 없다고 한 경우는 "— 제공 안 함 (Kiro)" (추천)

B) 프로젝트 × 하니스를 각각 다른 줄로 나눈다

X) Other (please specify)

[Answer]: A
