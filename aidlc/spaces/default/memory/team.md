# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance; contradictions with broader policy are rejected.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- 우리는 **트렁크 기반 개발**을 쓴다. 기준 브랜치는 `main` 하나다.
- 작업 단위(Bolt)마다 별도 브랜치(워크트리)를 만들지 않고 **`main`에 바로 커밋**한다. 작업 단위 하나가 끝날 때마다 그 작업 단위 이름으로 된 커밋을 하나씩 남겨, `main` 이력이 전달 계획의 작업 단위 순서와 대응하게 한다. 작업 단위용 브랜치는 요청자가 요청할 때만 만든다. (Q1)
- 푸시 뒤 GitHub Actions가 실패해 고치는 커밋은 작업 단위 커밋과 따로, 무엇을 왜 고쳤는지 드러나는 이름으로 남긴다(예: `e2e: ...`, `tests: ...`, `CI fixes: ...`). 직전 인텐트에서도 이 모양대로 했다(`fcf8c1f` "CI fixes: ..."). (직전 Q6)
- 혼자 개발하므로 **풀 리퀘스트(PR)나 다른 사람의 코드 리뷰를 병합 조건으로 두지 않는다.** 각 작업 단위의 승인 게이트(요청자 승인)와 커밋 전 로컬 검사(아래 Testing Posture)가 그 역할을 한다.
- 작업 단위 하나를 `main`에 커밋할 때마다 원격 저장소 `origin`(GitHub, `DrakeRHEE/aidlc-atlas`)에 푸시해 GitHub Actions가 돌게 한다.
- 요청자가 직접 요청하는 커밋은 지금 있는 브랜치에 그대로 남긴다. 별도 브랜치는 요청할 때만 만든다.
- 오래 사는 `develop`·`release/*` 브랜치는 두지 않는다. 출시 버전은 태그로 구분한다(아래 Deployment).

## Walking Skeleton

- 우리는 **새 제품이나 처음부터 끝까지 새로 이어야 하는 흐름을 만들 때 얇은 끝-끝 조각을 먼저 만든다.** 걷는 뼈대(walking skeleton)란 처음부터 끝까지 한 번은 실제로 돌아가는 가장 얇은 버전을 먼저 만들어, 부품들이 이어지는지 증명한 뒤에 실제 기능을 채우는 방식이다. 이 방식은 범위가 `skeleton: on`일 때(예: `mvp`)의 새로 만드는 작업에 쓴다.
- 뼈대를 쓰는 인텐트에서는, 그 인텐트에 기록된 요청자가 승인한 Construction 검증 명령으로 실제 끝-끝 결과를 보여줘야 하며, 그 뒤 요청자의 뼈대 체크포인트 승인을 받는다. 설계 단계의 첫 리뷰는 뼈대 검증이 아니다.
- **앱이 이미 처음부터 끝까지 돌아가는 기존 프로젝트를 고칠 때(범위가 `skeleton: off`, 예: `classic`)는 뼈대를 만들지 않는다.** 대신 작업 단위마다 `npm run verify`로 확인한다. 이번 인텐트(가치 파생 지표 + 화면 다듬기, 기존 앱 수정)가 바로 이 경우다. (Q2)
- 나머지 작업 단위를 자동으로 이어갈지(`autonomous`), 체크포인트마다 검토할지(`gated`)는, 뼈대를 쓰지 않으면 Construction을 시작할 때, 뼈대를 쓰면 뼈대 승인 뒤에 요청자에게 묻는다.

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: 첫 인텐트에서 요청자가 "기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성"을 골랐다(첫 인텐트 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8, U9~U14에 이어 직전 인텐트에서 U15~U21도 시험과 함께 끝냈다(지금 시험 파일 306개·단위/통합 시험 1,787개, 끝-끝 시험 133개·명세 파일 21개). 이번에도 이 방식을 바꾸자는 요청은 없다. TDD와 섞어 쓰는 방식은 선택하지 않았다.
- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.
- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.
- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(`vitest.config.ts`의 `PATH_TARGETS` 경로별 95%, **지금 32곳** — 직전 인텐트에서 22 → 32곳으로 늘었고, 신설 순수 파일들은 100%로 들어왔다)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다. (직전 Q2)
- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니며, 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (직전 Q2)
- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명에 "심각·중대 0건"처럼 더 느슨한 기준이 적혀 있어도 그것은 최소 조건으로 읽고, 이 기준을 그대로 지킨다. (Q3, 직전 Q1)
- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)
- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용(숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구)은 새 위치의 시험으로 옮겨 계속 확인한다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (직전 Q3)
- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. 직전 인텐트에서 실측 시험이 늘자 **perf 프로젝트를 분리해 파일을 한 번에 하나씩 돌리는 장치(`fileParallelism: false`, 지금 시간 시험 4파일)**가 더해졌다 — 같은 원칙(제한은 그대로, 측정을 안정화)의 연장이다. (직전 Q5)
- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.
- **끝-끝 공용 헬퍼(직전 인텐트에서 추가된 장치)**: `tests/e2e/helpers/`에 공용 헬퍼가 모였다 — `problems.ts`의 `watchProblems`(콘솔 오류·페이지 오류·4xx/5xx 응답을 0건으로 단언; 경고는 `watchWarnings`로 기록만), `navigation.ts`의 `ensureNavigationOpen`(1600px 미만에서 접힌 사이드바를 링크 사용 전에 연다), 그리고 기존 `axe.ts`·`csp.ts`·`settings.ts`. 콘솔 오류 감시가 필요한 명세는 `test.use({ channel: 'chromium' })`으로 실제 Chromium 빌드에서 돈다(U14·U21 명세가 선례). 이번 인텐트의 새 화면·바꾼 화면도 같은 헬퍼로 검사한다.
- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.
- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.
- 묶음 크기 검사(`scripts/check-bundle.mjs`)도 verify의 일부다. 직전 Build and Test 실측으로 **진입 묶음 703,390B / 한도 709,610B(여유 6,220B)** — 이번 인텐트가 화면을 더하면 이 여유 안에서 움직이거나, 직전 인텐트처럼 지연 청크로 나눠야 한다.
- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10).

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- 지금은 **로컬 실행**만 한다. 서버 환경(스테이징·운영)이 아직 없으므로 "병합 시 스테이징 자동 배포, 운영은 수동 승인"이라는 org.md 기본값은 적용할 환경이 없다. 그래서 배포 파이프라인·환경 준비·관측 같은 운영 단계 작업은 두지 않는다.
- 우리에게 "배포"는 **`main`의 최신 상태를 문서화된 명령 한 번(`npm start` = 빌드 + 실행)으로 로컬에서 띄울 수 있는 것**이다. 컨테이너 이미지 같은 배포용 묶음은 만들지 않는다.
- 시연은 태그를 붙인 버전으로 한다. `v0.1.0`(커밋 `c7ae2cc`), `v0.2.0`(커밋 `8686497`)에 이어 **직전 인텐트의 시연 태그 `v0.3.0`은 CI가 통과한 커밋 `4311326`(지금 HEAD)에 이미 붙었다**(로컬·원격 모두 확인). 따라서 **이번 인텐트(`261109-value-metrics`)의 시연 태그는 `v0.4.0`**이다 — 인텐트마다 부 번호 하나씩 올리는 지금까지의 순서 그대로. 태그는 **GitHub Actions 실행이 통과한 커밋에만** 붙인다. team.md의 "이번 인텐트의 시연 태그는 `v0.3.0`" 문장은 직전 인텐트 기준의 낡은 문장이며, team.md 갱신은 이 단계가 아니라 **확정 게이트 뒤 규칙대로**(practices-promote) 이뤄진다. (Q4, 직전 Q4)
- 로컬 앱은 **이 컴퓨터에서만 접속되도록 `127.0.0.1`에만 바인딩**한다. 실제 사내 기록(사람 이름, 의사결정, 비용)을 다루기 때문이다. 다른 기기에 여는 것은 지금 범위 밖이다.
- 데모 데이터 모드와 실제 데이터 모드는 실행 설정으로 분명히 구분한다. 사내 도구 접근 정보와 비밀 값은 코드에 넣지 않고 환경 설정이나 비밀 저장소로 관리한다.
- 되돌리기: 문제가 생기면 직전 태그나 직전 `main` 커밋을 체크아웃해 같은 실행 명령으로 다시 띄운다.
- 사내 AWS 웹앱으로 옮길 때 스테이징·운영 승격 방식은 org.md 기본값(병합 시 스테이징 자동 배포, 운영 배포는 별도 수동 승인)을 출발점으로 그 인텐트에서 다시 정한다.

## Code Style

- 우리는 프로젝트 설정 파일에 맡긴다. 이 프로젝트는 TypeScript이고, 형식은 Prettier(`.prettierrc`), 린트는 ESLint flat config(`eslint.config.js`, typescript-eslint·react·react-hooks)를 쓰며, 설정 파일은 저장소 루트에 커밋되어 있다.
- 모듈 경계·읽기 전용·보안 같은 구조 규칙도 가능한 한 `eslint.config.js`의 린트 규칙으로 강제한다(지금 경계 메시지 34개 — 직전 인텐트 U18이 1개 추가). 새 화면·차트 코드도 이 경계를 따른다.
- 린트·형식 검사는 커밋 전 로컬 `npm run verify`에 들어 있고, 실패하면 `main`에 반영하지 않는다. GitHub Actions는 푸시 뒤 같은 검사를 다시 돈다.
- 이름 짓기는 언어의 관례를 따른다(TypeScript는 camelCase, 컴포넌트·타입은 PascalCase). 프로젝트 전용 이름 규칙은 두지 않는다.
- **코드 주석과 식별자는 영어로**, 기획·설계 문서는 한국어로 쓴다.
- 에이전트는 코드 스타일을 제안하기 전에 프로젝트의 린터 설정을 먼저 읽고, 린터가 이미 다루는 것은 따로 제안하지 않는다.
- 병합 전 CI 역할은 로컬 `npm run verify`가 맡는다(1인 개발, PR 없음, 로컬에서 `main`에 병합). GitHub Actions는 같은 검사를 `main` 푸시 뒤 다시 돌고, 실패하면 다음 작업을 반영하기 전에 고친다(fix-forward). 비공개 저장소의 GitHub Free에서는 브랜치 보호로 병합을 막을 수 없다. (learned 2026-11-04)

## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
