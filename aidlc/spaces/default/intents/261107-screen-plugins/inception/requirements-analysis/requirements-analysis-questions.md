# 요구사항 분석 질문 — 화면 재구성·플러그인 인텐트

> 입력: 인텐트 설명(`aidlc engine workspace project-description`), 참고 자료 `aidlc/spaces/default/knowledge/documents/intent-briefs/{2026-11-07-ui-review.md, 2026-11-07-plugin-records.md}`, 코드 지식 기반 `aidlc/spaces/default/codekb/aidlc-atlas/`(business-overview, architecture, code-structure), `inception/practices-discovery/team-practices.md`, 지금 코드 `src/shared/contracts/governance.ts`(PluginState: enabled·installed-disabled·not-applied·unknown·not-offered), `src/server/u6-governance/rules/status.ts`(enabledPlugins·이 컴퓨터 설치 기록으로 판정).
>
> 인텐트 설명과 두 참고 자료가 대부분을 정해 두었다. 두 참고 자료의 "열린 질문"(분할 패널을 시연 가이드와 나누는 규칙, 오버레이 병합이 기록에 안 보이는 이유, `source-changed` 판정 여부)은 설명대로 Functional Design에서 정한다. 여기서는 그 밖에 요청자만 정할 수 있는 셋을 묻는다.

## Q1. 지금의 플러그인 적용 판정과 그 API

지금 `/plugin-status`는 `.claude/settings.json`의 `enabledPlugins`와 이 컴퓨터의 설치 기록으로 `켜짐`·`설치됨·꺼짐`·`미적용`·`확인 불가`·`해당 없음`을 판정한다. 인텐트 설명은 이 판정의 근거가 틀렸다고 하고, 기기 전용 상태를 화면에 쓰지 말라고 한다. 한편 "기존 API 응답 모양은 바꾸지 않는다"는 제약도 있다.

A. 기존 경로와 응답 모양은 그대로 두되, 판정 근거만 커밋된 기록(합성 도장·`harness.json`·`stage-graph.json`)으로 바꾼다. 상태 값은 공식 어휘에 맞춰 새 값을 더하고, 기기 전용인 `installed-disabled`는 더 내지 않는다(값 목록은 그대로 두어 응답 모양이 깨지지 않게 함). 화면은 새 판정만 보인다.
B. 기존 경로는 손대지 않고(옛 판정 그대로), 새 판정은 새 경로로 따로 둔다. 화면은 새 경로만 쓰고 옛 경로는 남겨 둔다.
C. 기존 경로를 새 판정으로 바꾸고 응답 모양도 새 상태에 맞게 바꾼다(제약의 예외로 명시).
X. Other (please specify)

[Answer]: A

## Q2. "플러그인 폴더" 출처를 등록하는 방법

샘플 모드는 저장소 안의 샘플 플러그인 폴더를 쓴다. 실제 모드에서 `/Users/jhrhee/Documents/workspace/aidlc-plugin` 같은 폴더를 어떻게 넣을까.

A. 지금 출처를 등록하는 설정 화면에서 종류 "플러그인 폴더"를 골라 경로를 넣는다(여러 개 가능, 지난 출처와 같은 경로 안전 검사).
B. 설정 화면에 플러그인 폴더 칸 하나만 둔다(한 개만).
C. 환경 변수나 설정 파일로만 넣는다(화면 없음).
X. Other (please specify)

[Answer]: A

## Q3. 대시보드에서 빠지는 숫자의 자리

대시보드의 중복 카드(비용 합계, 의사결정 수, 진행 중·미분류 등)를 걷어낸다. 그 숫자는 버리지 않고 옮긴다.

A. 대시보드 안 접힌 영역 하나("자세한 숫자")에 모은다. 각 상세 화면은 지금 그대로.
B. 대시보드에서는 빼고, 비용은 비용 화면, 의사결정은 의사결정 화면처럼 해당 상세 화면에 이미 있는지 확인해 없는 것만 그쪽에 더한다.
C. 둘 다: 대시보드 접힌 영역 + 해당 상세 화면 링크.
X. Other (please specify)

[Answer]: C
