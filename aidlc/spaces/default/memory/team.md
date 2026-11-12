# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance; contradictions with broader policy are rejected.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- 우리는 **트렁크 기반 개발**을 쓴다. 기준 브랜치는 `main` 하나다.
- 작업 단위(Bolt)마다 별도 브랜치(워크트리)를 만들지 않고 **`main`에 바로 커밋**한다. 작업 단위 하나가 끝날 때마다 그 작업 단위 이름으로 된 커밋을 하나씩 남겨, `main` 이력이 전달 계획의 작업 단위 순서와 대응하게 한다. 작업 단위용 브랜치는 요청자가 요청할 때만 만든다. (첫 인텐트 Q1)
- 푸시 뒤 GitHub Actions가 실패해 고치는 커밋은 작업 단위 커밋과 따로, 무엇을 왜 고쳤는지 드러나는 이름으로 남긴다(예: `e2e: ...`, `tests: ...`, `CI fixes: ...`). 직전 인텐트에서도 이 모양대로 했다. U28 뒤 CI가 진입 묶음 초과로 실패하자 `92eb913` "CI fixes: ..."로 고쳤고, 그 커밋부터 CI가 녹색이다(`gh run list`). (이전 인텐트 Q6)
- 혼자 개발하므로 **풀 리퀘스트(PR)나 다른 사람의 코드 리뷰를 병합 조건으로 두지 않는다.** 각 작업 단위의 승인 게이트(요청자 승인)와 커밋 전 로컬 검사(아래 Testing Posture)가 그 역할을 한다.
- 작업 단위 하나를 `main`에 커밋할 때마다 원격 저장소 `origin`(GitHub, `DrakeRHEE/aidlc-atlas`)에 푸시해 GitHub Actions가 돌게 한다.
- 요청자가 직접 요청하는 커밋은 지금 있는 브랜치에 그대로 남긴다. 별도 브랜치는 요청할 때만 만든다.
- 오래 사는 `develop`·`release/*` 브랜치는 두지 않는다. 출시 버전은 태그로 구분한다(아래 Deployment).
- **지금의 코드 구성 관행을 그대로 쓴다.** 새 코드는 `u<n>-<이름>` 단위 폴더에 두고, `PATH_TARGETS`와 지연 청크 목록은 손으로 늘리며, 경계는 `eslint.config.js` 블록으로 막는다. 외부 코드 리뷰 3장의 항목은 팀 관행을 바꾸는 일이라 이번에는 손대지 않는다. 기능 기준 폴더 재구성, eslint·vitest 설정 줄이기, 묶음 예산 방식 바꾸기와 라우트 지연 로딩, 큰 파일 나누기, 시험 선택자 정리가 여기에 든다. 이 항목들은 인텐트가 끝날 때 deferred-backlog에 남기고, 따로 여는 refactor 인텐트의 Practices Discovery에서 다룬다. 지금 관행을 지키면 이번 새 단위도 기존 단위와 같은 모양이 되어, 나중에 refactor 인텐트가 한꺼번에 옮기기 쉽다. (Q10 A)

## Walking Skeleton

- 우리는 **새 제품이나 처음부터 끝까지 새로 이어야 하는 흐름을 만들 때 얇은 끝-끝 조각을 먼저 만든다.** 걷는 뼈대(walking skeleton)란 처음부터 끝까지 한 번은 실제로 돌아가는 가장 얇은 버전이다. 이것을 먼저 만들어 부품들이 이어지는지 증명한 뒤에 실제 기능을 채운다. 이 방식은 범위가 `skeleton: on`일 때(예: `mvp`) 새로 만드는 작업에 쓴다.
- 뼈대를 쓰는 인텐트에서는 그 인텐트에 기록된, 요청자가 승인한 Construction 검증 명령으로 실제 끝-끝 결과를 보여 줘야 한다. 그 뒤 요청자의 뼈대 체크포인트 승인을 받는다. 설계 단계의 첫 리뷰는 뼈대 검증이 아니다.
- **앱이 이미 처음부터 끝까지 돌아가는 기존 프로젝트를 고칠 때(범위가 `skeleton: off`, 예: `classic`)는 뼈대를 만들지 않는다.** 대신 작업 단위마다 `npm run verify`로 확인한다. 이번 인텐트(`261112-briefing-style-guide`, 범위 `classic`)도 기존 앱을 고치는 일이라 이 경우다. (첫 인텐트 Q2)
- **기존 앱 안에 새 흐름이 생기면, 뼈대 절차 없이 전달 계획의 순서로 먼저 잇는다.** 이번 인텐트의 브리핑이 그런 흐름이다(특이점 규칙 → 사실 묶음 → Bedrock 호출 → 근거 대조 → 브리핑 카드). 그래서 브리핑 쪽 첫 단위가 가짜 클라이언트로 흐름 전체를 얇게 한 번 잇고, 뒤의 단위들이 살을 붙인다. 검증 명령이나 뼈대 체크포인트는 두지 않으며, 확인은 단위마다 `npm run verify`로 한다. 인텐트 설명의 순서 "Must 1(특이점)을 Must 3(Bedrock)보다 먼저"도 그대로 지킨다. (Q9 A)
- 나머지 작업 단위를 자동으로 이어갈지(`autonomous`), 체크포인트마다 검토할지(`gated`)는 요청자에게 묻는다. 뼈대를 쓰지 않으면 Construction을 시작할 때, 뼈대를 쓰면 뼈대 승인 뒤에 묻는다.

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: 첫 인텐트에서 요청자가 "기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성"을 골랐다(첫 인텐트 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤에 시험을 쓰는 쪽이 부담이 가장 적다. 이 방식으로 U1~U8, U9~U14, U15~U21에 이어 직전 인텐트에서 U22~U28까지 시험과 함께 끝냈다. 지금 단위·통합 시험은 358파일 2,203개, 끝-끝 시험은 161개(명세 26파일)다(직전 Build and Test `test-results.md`·`build-and-test-summary.md`, 파일 수는 `find`). 이번 인터뷰에서도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.
- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.
- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.
- **줄 커버리지 80% 이상**을 지킨다(지금 97%, 직전 Build and Test). 설계에서 정한 경로별 기준도 지킨다. `vitest.config.ts`의 `PATH_TARGETS`가 경로마다 95%를 요구하며, **지금 48곳**이다. 직전 인텐트에서 32곳에서 48곳으로 늘었고, 새로 만든 순수 파일들은 실측 100%로 들어왔다(`vitest.config.ts` 항목 수, 직전 `build-and-test-summary.md`). 이 기준들은 단계를 통과시키려고 낮추지 않는다. 이번 인텐트의 새 순수 파일(특이점 규칙, 사실 묶음, 응답 검증, 토큰 정의)도 경로 목표 95% 이상으로 올린다(인텐트 설명 제약). (이전 인텐트 Q2)
- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니다. 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (이전 인텐트 Q2)
- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명이나 스타일 가이드 6장처럼 "심각·중대 0건"이라는 더 느슨한 기준이 적혀 있어도, 그것은 최소 조건으로 읽고 이 기준을 그대로 지킨다. (첫 인텐트 Q3, 이전 인텐트 Q1)
- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. 이번 인텐트는 화면 전체를 다시 스타일링하므로 이 규칙이 가장 많이 쓰일 것이다. (첫 인텐트 Q5)
- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용은 새 위치의 시험으로 옮겨 계속 확인한다. 숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구가 여기에 든다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (이전 인텐트 Q3)
- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. 시간 시험은 perf 프로젝트에 모아 한 번에 한 파일씩 돌리며(`fileParallelism: false`, `sequence: { groupOrder: 1 }`), **지금 6파일**이다(U9 trace-scale, U15·U16·U21·U23·U25 perf, `vitest.config.ts`). 직전 Build and Test는 8주 세계 히어로 시험의 여유가 줄었다고 적었다(223ms/500ms). 이 시험이 흔들리면 같은 원칙대로 perf 프로젝트로 옮긴다. (이전 인텐트 Q5)
- 검사는 두 겹이다. (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`를 돌린다. 린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사가 들어 있다(`package.json`). (2) `main`을 GitHub에 푸시하면 GitHub Actions가 같은 `verify`를 Node 22·24로 다시 돌리고, `npm audit`(high 이상)도 따로 돌린다(`.github/workflows/ci.yml`).
- **끝-끝 공용 헬퍼**는 `tests/e2e/helpers/`에 있다.
  - `problems.ts`의 `watchProblems`는 콘솔 오류·페이지 오류·4xx/5xx 응답이 0건임을 단언한다. 경고는 `watchWarnings`로 기록만 한다.
  - `navigation.ts`의 `ensureNavigationOpen`은 1600px 미만에서 접힌 사이드바를 링크 사용 전에 연다.
  - 그 밖에 `axe.ts`·`csp.ts`·`settings.ts`가 있다.
  - 콘솔 오류 감시가 필요한 명세는 `test.use({ channel: 'chromium' })`으로 실제 Chromium 빌드에서 돈다(U14·U21·U24~U28 명세가 선례, 직전 `build-instructions.md`).
  - 이번 인텐트의 새 화면과 바꾼 화면도 같은 헬퍼로 검사한다.
- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다. (`aidlc-state.md`)
- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.
- 묶음 크기 검사(`scripts/check-bundle.mjs`)도 verify의 일부다. 직전 Build and Test 실측으로 **진입 묶음은 로컬(Node 26) 708,244B, CI(Node 22·24) 708,832B이고, 한도는 709,610B다. CI 기준 여유는 778B다**(`build-and-test-summary.md`, `test-results.md`, CI 실행 42933897291). 진입에 들어가면 안 되는 문자열은 `ENTRY_FORBIDDEN_TEXTS`·`checkEntryTexts`로 막는다(지금 1개: 색 토큰 표). 서버 전용 Bedrock 클라이언트도 이 검사로 막는다. 넘치면 직전 인텐트처럼 지연 청크로 나눈다.
- **진입 묶음 몫은 CI 숫자로 정한다.** 한도를 판정하는 것은 CI(Node 22·24)다. `zlib.gzipSync(level 9)` 결과가 Node 버전마다 달라, 로컬 Node 26은 같은 파일을 CI보다 약 570~590B 작게 잰다(직전 `build-instructions.md` "Node 버전 차이"). 그래서 로컬 Node 26 숫자에는 약 600B를 더해 판단한다. 그렇게 잰 여유가 1,000B보다 작으면, 커밋 전에 Node 22나 24로 `node scripts/check-bundle.mjs`를 한 번 더 돌린다. 직전 인텐트에서 로컬로는 한도 안이었던 진입이 CI에서 넘쳤다(`92eb913`). 이 규칙은 재는 기준만 정한다. 예산 방식 자체를 바꾸는 일은 코드 리뷰 3장의 범위 밖 항목이다(Q10). (Q8 A)
- **자동 시험과 CI는 바깥 모델을 부르지 않는다.** 이 규칙은 도구로 강제한다.
  - 바깥 모델 클라이언트는 전용 모듈 한 곳에서만 가져온다. 다른 곳에서 가져오지 못하도록 `eslint.config.js` 경계로 막는다.
  - 단위·통합 시험은 가짜 클라이언트로 계약·검증·캐시·실패·거부 경로를 시험하고, e2e도 가짜 응답을 쓴다.
  - 샘플 모드는 AWS 없이 고정 샘플 브리핑으로 돈다(`demo-guide.json` 패턴).
  - GitHub Actions에는 AWS 자격 증명을 두지 않는다.
  - 이렇게 도구가 막으니 사람이 기억에 기댈 필요가 없다. 이 규칙이 깨지면 시험마다 비용이 들고 결과가 흔들린다. (Q5 A)
- **실제 바깥 모델 호출 확인은 요청자가 그 자리에서 승인한 수동 확인 1회로 한다.** 이번 인텐트에서는 Build and Test 단계에서 이렇게 한다. (Q3 B)
  1. **먼저 회사 데이터를 바깥(Amazon Bedrock)으로 보내도 되는지 확인한다.** 요청자가 확인하고, 확인했다는 사실을 기록한다. 확인되지 않으면 실제 데이터로 부르지 않는다.
  2. 요청자가 **실제 데이터 사실 묶음 하나**를 고른다. 사실 묶음은 가명 처리 기본값을 그대로 적용해, 실명이나 이메일을 담지 않는다.
  3. 요청자가 호출 직전에 그 자리에서 명시적으로 승인하면 1회 부른다.
  4. 기록에는 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다. 응답 원문·사실 묶음·자격 증명은 저장소에 남기지 않는다. 실제 사내 데이터는 저장소에 넣지 않는다는 project.md Forbidden 규칙 그대로다.
- **스타일 가이드 6장의 검증**은 이번 인텐트의 Build and Test 완료 조건이다. 정적 시험(hex·`font-size`·간격), 대비 시험(4.5:1/3:1, 라이트·다크), e2e, 화면 캡처 전/후 표가 여기에 든다. **화면 캡처는 샘플 모드로만 찍고 git이 무시하는 폴더(예: `test-results/`)에 둔다.** Build and Test 기록에는 표(화면·폭·테마)와 파일 이름·해시만 남긴다. 캡처는 전/후 합쳐 약 80장이라, 커밋하면 이미지가 git 이력에 영구히 남아 저장소가 커진다. 다시 보려면 같은 명령으로 다시 찍는다. (Q11 B)
- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, 첫 인텐트 Q10).

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- 지금은 **로컬 실행**만 한다. 서버 환경(스테이징·운영)이 아직 없으므로, org.md 기본값인 "병합 시 스테이징 자동 배포, 운영은 수동 승인"은 적용할 환경이 없다. 그래서 배포 파이프라인·환경 준비·관측 같은 운영 단계 작업은 두지 않는다(`aidlc-state.md` Stages to Skip: 3.7, 4.1~4.7; `ci.yml`에 배포 작업 없음).
- 우리에게 "배포"는 **`main`의 최신 상태를 문서화된 명령 한 번(`npm start` = 빌드 + 실행)으로 로컬에서 띄울 수 있는 것**이다. 컨테이너 이미지 같은 배포용 묶음은 만들지 않는다.
- 시연은 태그를 붙인 버전으로 한다. 지금까지 붙인 태그는 이렇다(`git tag`, `git ls-remote --tags origin`, `gh run list`로 확인).
  - `v0.1.0`: `c7ae2cc`
  - `v0.2.0`: `8686497`
  - `v0.3.0`: `4311326`
  - `v0.4.0`: `6efaec8`(지금 HEAD). 직전 인텐트(`261109-value-metrics`)의 시연 태그이고, CI가 통과한 커밋에 붙었다.

  따라서 **이번 인텐트(`261112-briefing-style-guide`)의 시연 태그는 `v0.5.0`**이다. 인텐트마다 부 번호를 하나씩 올리는 지금까지의 순서 그대로다. 태그는 **GitHub Actions 실행이 통과한 커밋에만** 붙인다. (첫 인텐트 Q4, 이전 인텐트 Q4)
- 로컬 앱은 **이 컴퓨터에서만 접속되도록 `127.0.0.1`에만 바인딩**한다. 실제 사내 기록(사람 이름, 의사결정, 비용)을 다루기 때문이다. 다른 기기에 여는 것은 지금 범위 밖이다. Host·Origin 검사와 CSP도 그대로 둔다. 바깥 모델 호출은 서버에서만 하고, 브라우저 CSP의 `connect-src`는 바꾸지 않는다(인텐트 설명 제약, 코드 지식 기반 `architecture.md`).
- 데모 데이터 모드와 실제 데이터 모드는 실행 설정으로 분명히 구분한다. 사내 도구 접근 정보와 비밀 값은 코드에 넣지 않고 환경 설정이나 비밀 저장소로 관리한다. 지금 설정에는 토큰 값 대신 환경변수 이름만 저장하고, `app-settings/secret-guard.ts`가 설정 파일에 비밀 값이 들어가는 것을 막는다.
- **AWS 자격 증명과 프로필**은 아래처럼 다룬다. 이것은 팀 관행이고 별도 금지 규칙은 두지 않는다. (Q4 B)
  - 앱은 AWS SDK 기본 체인으로 자격 증명을 얻는다.
  - 앱 설정에는 프로필 이름과 리전만 둔다.
  - 요청자의 기본 AWS 프로필(`default`)은 관리자 권한 IAM 사용자이므로(Bedrock 참고 자료 1.1) 앱에 쓰지 않는다.
  - 앱에는 `bedrock:InvokeModel`(지정 모델·추론 프로필 ARN)만 가진 전용 최소 권한 프로필을 쓴다. 이 프로필을 만드는 법은 README에 적는다.
- **바깥 모델로 보내는 데이터**: 기록 원문을 보내지 않는 것과, 기록 원문·모델 응답 원문을 로그에 남기지 않는 것은 강제 규칙이다(`discovered-rules.md` `## Forbidden`, Q6 B). 바깥 전송 기본 꺼짐, 실제 모드에서 처음 켤 때의 동의 화면과 사실 묶음 미리보기, 사람 이름·이메일 기본 가명은 이번 인텐트의 요구사항으로 다룬다. 이 세부는 Functional Design에서 바뀔 수 있어 아직 영구 규칙으로 굳히지 않는다. (Q6 B)
- 되돌리기: 문제가 생기면 직전 태그(`v0.4.0`)나 직전 `main` 커밋을 체크아웃해 같은 실행 명령으로 다시 띄운다. 새 실행 의존이 들어오면 `package-lock.json`이 바뀌므로, 되돌릴 때 `npm ci`도 다시 돌린다. 브리핑 캐시처럼 앱 데이터 폴더에 새로 생기는 파일은 옛 버전이 그냥 무시해야 양방향으로 안전하다. 직전 인텐트의 U23 기준선 파일과 같은 방식이다(직전 `build-instructions.md` "되돌리기").
- 사내 AWS 웹앱으로 옮길 때의 스테이징·운영 승격 방식은 그 인텐트에서 다시 정한다. 출발점은 org.md 기본값(병합 시 스테이징 자동 배포, 운영 배포는 별도 수동 승인)이다. 이번 Bedrock 연동은 로컬 앱이 바깥 AWS 서비스를 부르는 것일 뿐, 앱을 AWS에 배포하는 일이 아니다.

## Code Style

- 우리는 프로젝트 설정 파일에 맡긴다. 이 프로젝트는 TypeScript이고, 형식은 Prettier(`.prettierrc`: `singleQuote`, `trailingComma: all`, `printWidth: 100`, `semi: true`), 린트는 ESLint flat config(`eslint.config.js`, typescript-eslint·react·react-hooks)를 쓴다. 설정 파일은 저장소 루트에 커밋되어 있다.
- 모듈 경계·읽기 전용·보안 같은 구조 규칙도 가능한 한 `eslint.config.js`의 린트 규칙으로 강제한다. 경계 메시지는 **지금 41개**다. 직전 인텐트에서 34개에서 41개로 늘었다(`eslint.config.js`의 `message:` 개수, 코드 지식 기반 `code-quality-assessment.md`도 41곳). 새 화면·차트·브리핑 코드도 이 경계를 따른다. 서버의 바깥 네트워크 호출은 지금 Git 동기화뿐이고, 다른 단위는 `fetch`·`XMLHttpRequest`·`WebSocket`이 린트로 막혀 있다. 바깥 모델 호출은 전용 모듈 한 곳에서만 하고, 그 모듈 밖에서는 클라이언트를 가져오지 못하도록 경계 규칙을 더한다(Q5, 코드 지식 기반 `architecture.md` "외부 호출 경계").
- 린트·형식 검사는 커밋 전 로컬 `npm run verify`에 들어 있고, 실패하면 `main`에 반영하지 않는다. GitHub Actions는 푸시 뒤 같은 검사를 다시 돈다.
- 이름 짓기는 언어의 관례를 따른다(TypeScript는 camelCase, 컴포넌트·타입은 PascalCase). 프로젝트 전용 이름 규칙은 두지 않는다.
- **코드 주석과 식별자는 영어로**, 기획·설계 문서는 한국어로 쓴다.
- 에이전트는 코드 스타일을 제안하기 전에 프로젝트의 린터 설정을 먼저 읽고, 린터가 이미 다루는 것은 따로 제안하지 않는다.
- 병합 전 CI 역할은 로컬 `npm run verify`가 맡는다(1인 개발, PR 없음, 로컬에서 `main`에 병합). GitHub Actions는 `main` 푸시 뒤 같은 검사를 다시 돌고, 실패하면 다음 작업을 반영하기 전에 고친다(fix-forward). 비공개 저장소의 GitHub Free에서는 브랜치 보호로 병합을 막을 수 없다. (learned 2026-11-04)
- **실행 의존은 인텐트 설명이나 요청자가 허락한 것만 들인다.** (Q1 A)
  - 설계 단계에서 의존 크기·`npm audit` 결과·대안을 실측해 근거를 남긴다.
  - 서버 전용 의존은 진입 금지 문자열 검사(`checkEntryTexts`)로 진입 묶음에서 막는다.
  - `package-lock.json`은 함께 커밋한다.
  - 지금 실행 의존은 13개이고, 직전 세 인텐트는 하나도 더하지 않았다(`package.json`, 직전 `build-and-test-summary.md`). 이번 인텐트는 서버 전용 Bedrock 클라이언트 하나만 허용한다. `@anthropic-ai/bedrock-sdk`의 Mantle 클라이언트와 `@aws-sdk/client-bedrock-runtime` 가운데 NFR Design에서 하나로 정한다.
  - 새 폰트·아이콘 팩·차트·CSS 라이브러리는 금지다(인텐트 설명 제약).
- **의존 보안 검사의 막는 기준은 high 이상 0건 그대로다.** CI의 `npm audit --audit-level=high`를 바꾸지 않는다. 새 의존 트리가 가져오는 moderate 이하 경고는 숨기지 않고, NFR Design과 Build and Test 기록에 개수와 이름을 남긴다. 지금 moderate 9건은 개발 의존에서 나온 것이고 막는 기준 밖이다(직전 `test-results.md`). (Q2 A)
- **색·글자 크기·간격 값은 토큰 파일에서만 온다.** (Q7 A)
  - 토큰 파일은 `semantic-colors.css`·`theme-values.ts`와 이번 인텐트가 만드는 토큰 파일이다.
  - 정적 시험(hex·rgb·`font-size`·margin/padding/gap 값)과 대비 시험(엷은 배지·칩 글자 4.5:1, 그래픽 3:1, 라이트·다크 모두)이 이를 강제한다.
  - 정적 시험의 허용 목록에 항목을 더하려면 요청자 승인이 필요하다.
  - 이번 인텐트는 U28의 의미 색 시험(`tests/u28-visual-polish/server/meaning-colors.test.ts`, AC9.1.1)을 넓히고, 지금 2항목인 허용 목록을 0개로 줄인다(스타일 가이드 6장 1).
- 기록과 모델 응답에서 온 글자는 React 글자 자식으로만 그린다. 마크다운·HTML 렌더는 금지다(인텐트 설명 제약). 지금의 `react/no-danger` 린트와 같은 방향이다.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
