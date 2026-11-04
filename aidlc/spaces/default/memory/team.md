# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance; contradictions with broader policy are rejected.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- 우리는 **트렁크 기반 개발**을 쓴다. 기준 브랜치와 병합 대상은 모두 `main`이다.
- 작업 단위(Bolt)마다 짧게 사는 브랜치(워크트리)를 만들고, 끝나면 `main`에 **스쿼시 병합**해 Bolt 이름으로 된 커밋 하나로 남긴다. 그래서 `main` 이력이 전달 계획의 Bolt 순서와 1:1로 대응한다. (Q1)
- 혼자 개발하므로 **풀 리퀘스트(PR)나 다른 사람의 코드 리뷰를 병합 조건으로 두지 않는다.** 각 Bolt의 승인 게이트(요청자 승인)와 병합 전 로컬 검사(아래 Testing Posture)가 그 역할을 한다. 병합은 로컬에서 바로 한다. (Q1)
- 작업 단위를 `main`에 병합할 때마다 원격 저장소 `origin`(GitHub, `DrakeRHEE/aidlc-atlas`)에 푸시해 GitHub Actions가 돌게 한다. (Q2)
- 요청자가 직접 요청하는 커밋은 지금 있는 브랜치에 그대로 남긴다. 별도 브랜치는 요청할 때만 만든다.
- 오래 사는 `develop`·`release/*` 브랜치는 두지 않는다. 출시 버전은 태그로 구분한다(아래 Deployment).

## Walking Skeleton

- 우리는 **얇은 끝-끝 조각을 먼저 만든다**(걷는 뼈대 켬). 걷는 뼈대(walking skeleton)란 처음부터 끝까지 한 번은 실제로 돌아가는 가장 얇은 버전을 먼저 만들어, 부품들이 이어지는지 증명한 뒤에 실제 기능을 채우는 방식이다. (Q3, `mvp` 범위의 `skeleton: on`과 같음)
- 첫 조각: **데모 데이터(실제 AI-DLC 기록과 같은 형식) → 수집 → 조직 → 프로젝트 → 스페이스(팀) → 인텐트 목록 화면 하나**를, 문서화된 명령 한 번으로 로컬에서 띄운다. 여기서 프로젝트는 AI-DLC 워크스페이스 하나를 뜻한다. (Q3)
- 뼈대는 이 인텐트에 기록된, 요청자가 승인한 Construction 검증 명령으로 실제 끝-끝 결과(앱을 띄워 데모 데이터의 조직·프로젝트·스페이스·인텐트 목록이 보임)를 보여줘야 하며, 그 뒤 요청자의 뼈대 체크포인트 승인을 받는다. 설계 단계의 첫 리뷰는 뼈대 검증이 아니다.
- 뼈대 승인 뒤에 나머지 단위를 자동으로 이어갈지(`autonomous`), 체크포인트마다 검토할지(`gated`)는 그때 요청자에게 묻는다.

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: 요청자가 "기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성"을 골랐다(Q4 = A). 1인 + AI로 약 한 달이라는 일정과, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있다는 점에서 구현 뒤 테스트가 부담이 가장 적다. TDD와 섞어 쓰는 방식은 선택하지 않았다.
- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.
- 테스트는 매 Bolt의 정식 산출물이다. 테스트 없는 Bolt는 완료로 보지 않는다.
- **줄 커버리지 80% 이상**을 지킨다. 이 기준은 단계를 통과시키려고 낮추지 않는다. (Q5)
- 검사는 두 겹이다: (1) Bolt를 `main`에 병합하기 전에 로컬에서 린트·테스트·커버리지 검사를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 검사를 다시 돌린다. (Q5)
- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.
- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(`discovered-rules.md`의 Forbidden 규칙, Q10).
- 테스트·커버리지 도구는 기술 스택이 정해지는 단계에서 그 언어의 표준 도구로 정한다.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- 첫 버전은 **로컬 실행**이다. 서버 환경(스테이징·운영)이 아직 없으므로 "병합 시 스테이징 자동 배포, 운영은 수동 승인"이라는 org.md 기본값은 이번 인텐트에 적용할 환경이 없다. 이 범위(`mvp`)는 운영 단계 전체를 건너뛴다.
- 이번 인텐트의 "배포"는 **`main`의 최신 상태를 문서화된 명령 한 번으로 로컬에서 띄울 수 있는 것**이다. 시연(약 30분, 세 이야기)은 태그를 붙인 버전(예: `v0.1.0`)으로 한다. 컨테이너 이미지 같은 배포용 묶음은 만들지 않는다. (Q6)
- 로컬 앱은 **이 컴퓨터에서만 접속되도록 `127.0.0.1`에만 바인딩**한다. 실제 사내 기록(사람 이름, 의사결정, 비용)을 다루기 때문이다. 다른 기기에 여는 것은 이번 인텐트 범위 밖이다. (Q7)
- 데모 데이터 모드와 실제 데이터 모드는 실행 설정으로 분명히 구분한다. 사내 도구 접근 정보와 비밀 값은 코드에 넣지 않고 환경 설정이나 비밀 저장소로 관리한다.
- 되돌리기: 문제가 생기면 직전 태그나 직전 `main` 커밋을 체크아웃해 같은 실행 명령으로 다시 띄운다.
- 사내 AWS 웹앱으로 옮길 때 스테이징·운영 승격 방식은 org.md 기본값(병합 시 스테이징 자동 배포, 운영 배포는 별도 수동 승인)을 출발점으로 다음 인텐트에서 다시 정한다. (Q6)

## Code Style

- 우리는 프로젝트 설정 파일에 맡긴다. 기술 스택은 다음 단계들에서 정하고, 그 언어의 표준 포매터·린터(예: TypeScript면 Prettier + ESLint, Python이면 Black 또는 Ruff 포매터 + Ruff)를 고르며, 설정 파일을 저장소 루트에 커밋한다. (Q8)
- 린트·포맷 검사는 GitHub Actions에서 돌고, 실패하면 병합(`main` 반영)을 막는다. (Q8)
- 이름 짓기는 언어의 관례를 따른다(JS/TS는 camelCase, Python은 snake_case 등). 프로젝트 전용 이름 규칙은 두지 않는다.
- **코드 주석과 식별자는 영어로**, 기획·설계 문서는 한국어로 쓴다. (Q9)
- 에이전트는 코드 스타일을 제안하기 전에 프로젝트의 린터 설정을 먼저 읽고, 린터가 이미 다루는 것은 따로 제안하지 않는다.
- 병합 전 CI 역할은 로컬 `npm run verify`가 맡는다(1인 개발, PR 없음, 로컬에서 `main`에 병합). GitHub Actions는 같은 검사를 `main` 푸시 뒤 다시 돌고, 실패하면 다음 작업을 반영하기 전에 고친다(fix-forward). 비공개 저장소의 GitHub Free에서는 브랜치 보호로 병합을 막을 수 없다. (learned 2026-11-04) <!-- cid:261029-org-aidlc-dashboard:ci-pipeline:ff3ab34db5eeaf53238f01dc9e6877fb16bbfa4e0960dd36ab3b0e9a8b47f6fd -->

## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
