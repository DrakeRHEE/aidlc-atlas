# 계약 설계 질문 — 화면 재구성·플러그인 인텐트

> 입력:
> - `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(U15~U21, 통합 지점 표, 같은 파일을 고치는 곳)
> - `inception/domain-design/components.md`(엔터티 모양: PluginManifestRecord·PluginComposeStamp·PluginStageNode·HarnessPluginSelection·AidlcPlugin·PluginAdoptionCell·ProjectPluginSummary·StageRun·TraceChain·PluginSpreadRow·SplitPanelOwnerState)
> - `decisions.md`(ADR-001~006)
> - `inception/requirements-analysis/requirements.md`(FR5.2·FR5.7, NFR7 허용 확장 목록)
> - `aidlc/spaces/default/codekb/aidlc-atlas/api-documentation.md`(C1 규칙과 지금 경로 57개)
> - 지금 코드 `src/shared/contracts/governance.ts`(`PluginState` 다섯 값, `PLUGIN_STATE_INDEX`, `STATE_CODES`, `PluginStatusRow`)
>
> 묻지 않고 정해 두는 것:
> - 모든 계약은 같은 프로세스 안에 있다. 바깥에 여는 API는 없다(`127.0.0.1`만, 인증 없음). 비동기 이벤트도 없다.
> - 화면과 서버 사이는 동기 HTTP(`/api/v1`, `{ data, meta }` 봉투, 지금 오류 모양)다. 서버 단위 사이는 모듈 문(`index.ts`)으로 잇는다. 화면 단위 사이는 숫자 자리(C13)와 앱 틀 등록으로 잇는다.
> - 버전은 `/api/v1` 하나다. 바꿀 때는 필드와 열거 값을 더하기만 한다(NFR7). 기존 필드의 이름·뜻·타입은 바꾸지 않는다.
> - 간트 귀속은 `StageRun`에 선택 필드를 더한다. 추적 상태는 추적 응답에 선택 필드를 더한다. 분할 패널은 등록에 선택 필드·인자를 더한다(ADR-003·004).

## Question 1
`/plugin-status`에 AI-DLC 플러그인 적용 현황을 어떻게 싣을까요? (FR5.2: 같은 경로·같은 모양, 검토 지적: 지금 `entries`는 `pluginIds`를 가진 사내 도구 항목)

A. 선택 쿼리 `kind=aidlc`를 더한다. 쿼리가 없으면 지금처럼 사내 도구 열이고(`installed-disabled`만 더 이상 나오지 않음), `kind=aidlc`면 열이 AI-DLC 플러그인이다. 칸 줄에는 선택 필드(합성 버전, 저작 버전, 버전 표시, 유형)를 더한다. `PluginState`에는 값 하나(`composed-disabled`, 합성됨·꺼짐)를 끝에 더하고, `not-applied`는 AI-DLC 칸에서 "미합성"을 뜻한다. 지금 시험과 화면은 쿼리 없이 그대로 돈다 (추천)
B. 쿼리 없이 `entries` 한 목록에 두 종류를 섞고, 항목마다 `kind` 필드를 더한다
X. Other (please specify)

[Answer]: A

## Question 2
AI-DLC 플러그인 카탈로그와 플러그인 확산은 어떤 경로로 낼까요?

A. 새 경로로 낸다. 카탈로그는 `GET /aidlc-plugins`(U16)다. 확산은 지금 `/analytics/:kind`에 종류 값 `plugin-spread`를 더한다(U21, 열거 값 추가). 프로젝트 플러그인 칸은 `kind=aidlc` 줄의 요약 필드로 받는다. 지금 `/catalog`(사내 도구) 응답은 한 글자도 바꾸지 않는다 (추천)
B. 지금 `/catalog` 응답에 `aidlcPlugins` 필드를 더하고, 확산은 `/reports/plugin-spread` 새 경로로 낸다
X. Other (please specify)

[Answer]: A

## Question 3
플러그인 폴더·합성 도장·그래프를 읽다 생긴 읽기 문제는 화면에 어떻게 알릴까요?

A. 두 곳에 알린다. 지금 `/status`의 "읽지 못한 기록 수"에 더해 세고, 카탈로그·적용 현황 응답의 `meta`에 그 화면 몫의 목록(폴더·파일·이유 코드, 최대 50개)을 싣는다. 화면은 "읽기 문제 n — 자세히"를 보인다(시안 4.1) (추천)
B. `/status`의 수만 늘리고, 화면은 자세한 목록 없이 수만 보인다
X. Other (please specify)

[Answer]: A
