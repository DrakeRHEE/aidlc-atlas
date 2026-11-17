# 코드 생성 계획 — u35-bedrock-client

## Summary

- Builds: 브리핑의 실제 Bedrock 클라이언트와 그 주변을 만든다.
  - **클라이언트:** `@aws-sdk/client-bedrock-runtime`의 `InvokeModelCommand` 하나다(ADR-U35-1).
    - 자격 증명은 설정의 프로필 하나에서만 얻는다(`fromIni`, FD Q1 A).
    - 인증은 SigV4로 세 겹 고정한다. 토큰 환경 변수와 엔드포인트 환경 변수는 무시한다.
    - 다시 보내기는 0이고, 시간 제한은 60초다.
    - 본문은 고정 지시문(시스템 자리) + `{lang, pack}` JSON(데이터 자리) + 구조화 출력(지원 부분집합 스키마)이다. effort는 `medium`을 명시한다.
  - **결과:** 다섯 코드(거부·시간 초과·자격 증명·형식·서비스 오류)로 나눈다. 오류는 꼴에 맞는 이름만 남기고, 메시지는 버린다.
  - **비용:** 추정 비용 = 토큰 × 단가를 정수 센트로 올린다. 모르면 null이다. 처음 만들 때 캐시 항목 버전 2에 저장한다.
  - **설정:** 설정 화면에 브리핑 부분(지연 청크)을 둔다. 입력은 프로필 이름·리전·모델(제안 입력란, Q3 A) 셋이다. 꼴 검사, `default` 거절, 키 꼴 거절을 한다. GET·PUT `/api/v1/briefings/settings`를 둔다.
  - **카드:** 카드 머리는 `{시각} · {모델 이름} · {비용}`이다(Q2 A). 실패 안내에는 자격 증명 → 설정 링크, 서비스 오류 → 권한·모델 접근·리전 한 줄을 더한다.
  - **로그:** 로그 줄에 토큰·비용 셋을 더한다(오류 이름 없음).
  - **README:** 최소 권한 절을 더한다.
  - **실제 모드:** U36이 동의를 넣을 때까지 꺼져 있다(BR352.3).
  - 근거: BR351~BR359(BR352.3 포함), US3.5 AC3.5.1~AC3.5.4, US3.6 AC3.6.1~AC3.6.3, US4.3 AC4.3.1~AC4.3.5, US4.5 AC4.5.1~AC4.5.2, FR3.6·FR3.8·FR4.4(변경 메모)·FR4.6·FR4.7, NFR2·6·7·8·9·10, 기능 설계 Q1~Q3 A, NFR 요구 Q1 A·Q2 A.
- Touches:
  - **의존:** `package.json`, `package-lock.json`. 실행 의존 둘을 더한다: `@aws-sdk/client-bedrock-runtime@^3.1170.0`, `@aws-sdk/credential-provider-ini@^3.973.30`.
  - **서버 `src/server/u11-briefing/briefing/`:**
    - 새 파일: `bedrock-client.ts`, `real-port.ts`, `wire-request.ts`(순수), `model-prices.ts`(순수), `gateway-errors.ts`(순수), `settings-rules.ts`(순수), `settings-store.ts`, `settings-routes.ts`
    - 고치는 파일: `service.ts`, `cache-codec.ts`, `port.ts`
  - **공유:** 새 `src/shared/briefing-models.ts`(순수). 고치는 `src/shared/contracts/briefings.ts`(`BriefingView.estimatedCostCents`, C53 형).
  - **app-settings:** `src/server/app-settings/index.ts`(`SECTION_OWNERS`에 `briefing`)
  - **배선:** `src/server/main.ts`
  - **웹:**
    - 새 파일: `src/web/u11-briefing/settings/{boundary.tsx,BriefingSettingsPart.tsx,settings-messages.ts,api.ts}`
    - 고치는 파일: `src/web/u11-briefing/briefing/{BriefingCard.tsx,briefing-messages.ts}`, `src/web/u2-ingestion/SettingsPage.tsx`
  - **도구:**
    - `eslint.config.js`
    - `vitest.config.ts`: include, PATH_TARGETS 73 → 81
    - `scripts/check-bundle.mjs`: 새 청크, `SERVER_ONLY_TEXTS`
    - `.gitignore`: 세 줄, 아래 '요청자 확인'
  - **문서:** `README.md`(요청자의 파일). 새 절 '브리핑(Bedrock)'을 `### 브리핑 캐시와 지우는 법` 다음, `## 환경 변수` 앞에 둔다. 아래 '요청자 확인'을 본다.
  - **시험:** 새 시험 `tests/u35-bedrock-client/{server,web,fixtures}/`, e2e `tests/e2e/u35-bedrock-client/`. 기대값을 옮기는 U33·U2·U10 시험은 아래 표에 있다.
- Tests:
  - 새 단위·통합 시험은 약 110개다.
    - 순수: ~45(wire ~10, prices ~8, errors ~12, settings-rules ~12, models ~5)
    - 코덱: ~4
    - 차단 도우미: ~5
    - 실제 SDK: ~16
    - 실제 포트: ~4
    - 설정 저장소: ~6
    - 라우트: ~8
    - 서비스: ~8
    - 시작: ~3
    - 린트·묶음·문서·계정 번호: ~8
    - 화면: ~12
  - 새 e2e 명세는 하나이고 항목이 셋이다. perf 파일은 더하지 않는다(10개 그대로).
  - 기존 시험은 기대값만 바꾸고 단언 수를 유지한다.

## 요청자 확인 (코드 계획 승인 때)

- **`.gitignore`에 세 줄을 더한다**(인프라 검토 Major 1). 실수로 `git add`되는 것을 도구로 막는 줄이다.
  - `.aidlc-scratch/`
  - `.DS_Store`
  - `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`. 요청자의 참고 자료 파일이고 계정 번호가 들어 있다. 내용은 고치지 않는다.
- **README에 새 절을 넣는다.** 제목은 `## 브리핑(Bedrock)`이고, 자리는 `### 브리핑 캐시와 지우는 법` 다음이다. 담는 것은 넷이다.
  - IAM 세 부분 정책(`bedrock:InvokeModel` 하나, `<account-id>` 자리 표시)
  - 전용 프로필 만들기(`aws configure --profile` / `aws configure sso --profile`)
  - 기본 프로필 금지와 `default` 거절
  - 모델 접근, 호출 로깅 확인, 출처 링크 둘

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(첫 인텐트 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤에 시험을 쓰는 쪽이 부담이 가장 적다. 이 방식으로 U1~U8, U9~U14, U15~U21에 이어 직전 인텐트에서 U22~U28까지 시험과 함께 끝냈다. 지금 단위·통합 시험은 358파일 2,203개, 끝-끝 시험은 161개(명세 26파일)다(직전 Build and Test `test-results.md`·`build-and-test-summary.md`, 파일 수는 `find`). 이번 인터뷰에서도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다(지금 97%, 직전 Build and Test). 설계에서 정한 경로별 기준도 지킨다. `vitest.config.ts`의 `PATH_TARGETS`가 경로마다 95%를 요구하며, **지금 48곳**이다. 직전 인텐트에서 32곳에서 48곳으로 늘었고, 새로 만든 순수 파일들은 실측 100%로 들어왔다(`vitest.config.ts` 항목 수, 직전 `build-and-test-summary.md`). 이 기준들은 단계를 통과시키려고 낮추지 않는다. 이번 인텐트의 새 순수 파일(특이점 규칙, 사실 묶음, 응답 검증, 토큰 정의)도 경로 목표 95% 이상으로 올린다(인텐트 설명 제약). (이전 인텐트 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니다. 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (이전 인텐트 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명이나 스타일 가이드 6장처럼 \"심각·중대 0건\"이라는 더 느슨한 기준이 적혀 있어도, 그것은 최소 조건으로 읽고 이 기준을 그대로 지킨다. (첫 인텐트 Q3, 이전 인텐트 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. 이번 인텐트는 화면 전체를 다시 스타일링하므로 이 규칙이 가장 많이 쓰일 것이다. (첫 인텐트 Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용은 새 위치의 시험으로 옮겨 계속 확인한다. 숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구가 여기에 든다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (이전 인텐트 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. 시간 시험은 perf 프로젝트에 모아 한 번에 한 파일씩 돌리며(`fileParallelism: false`, `sequence: { groupOrder: 1 }`), **지금 6파일**이다(U9 trace-scale, U15·U16·U21·U23·U25 perf, `vitest.config.ts`). 직전 Build and Test는 8주 세계 히어로 시험의 여유가 줄었다고 적었다(223ms/500ms). 이 시험이 흔들리면 같은 원칙대로 perf 프로젝트로 옮긴다. (이전 인텐트 Q5)\n- 검사는 두 겹이다. (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`를 돌린다. 린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사가 들어 있다(`package.json`). (2) `main`을 GitHub에 푸시하면 GitHub Actions가 같은 `verify`를 Node 22·24로 다시 돌리고, `npm audit`(high 이상)도 따로 돌린다(`.github/workflows/ci.yml`).\n- **끝-끝 공용 헬퍼**는 `tests/e2e/helpers/`에 있다.\n  - `problems.ts`의 `watchProblems`는 콘솔 오류·페이지 오류·4xx/5xx 응답이 0건임을 단언한다. 경고는 `watchWarnings`로 기록만 한다.\n  - `navigation.ts`의 `ensureNavigationOpen`은 1600px 미만에서 접힌 사이드바를 링크 사용 전에 연다.\n  - 그 밖에 `axe.ts`·`csp.ts`·`settings.ts`가 있다.\n  - 콘솔 오류 감시가 필요한 명세는 `test.use({ channel: 'chromium' })`으로 실제 Chromium 빌드에서 돈다(U14·U21·U24~U28 명세가 선례, 직전 `build-instructions.md`).\n  - 이번 인텐트의 새 화면과 바꾼 화면도 같은 헬퍼로 검사한다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다. (`aidlc-state.md`)\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 묶음 크기 검사(`scripts/check-bundle.mjs`)도 verify의 일부다. 직전 Build and Test 실측으로 **진입 묶음은 로컬(Node 26) 708,244B, CI(Node 22·24) 708,832B이고, 한도는 709,610B다. CI 기준 여유는 778B다**(`build-and-test-summary.md`, `test-results.md`, CI 실행 42933897291). 진입에 들어가면 안 되는 문자열은 `ENTRY_FORBIDDEN_TEXTS`·`checkEntryTexts`로 막는다(지금 1개: 색 토큰 표). 서버 전용 Bedrock 클라이언트도 이 검사로 막는다. 넘치면 직전 인텐트처럼 지연 청크로 나눈다.\n- **진입 묶음 몫은 CI 숫자로 정한다.** 한도를 판정하는 것은 CI(Node 22·24)다. `zlib.gzipSync(level 9)` 결과가 Node 버전마다 달라, 로컬 Node 26은 같은 파일을 CI보다 약 570~590B 작게 잰다(직전 `build-instructions.md` \"Node 버전 차이\"). 그래서 로컬 Node 26 숫자에는 약 600B를 더해 판단한다. 그렇게 잰 여유가 1,000B보다 작으면, 커밋 전에 Node 22나 24로 `node scripts/check-bundle.mjs`를 한 번 더 돌린다. 직전 인텐트에서 로컬로는 한도 안이었던 진입이 CI에서 넘쳤다(`92eb913`). 이 규칙은 재는 기준만 정한다. 예산 방식 자체를 바꾸는 일은 코드 리뷰 3장의 범위 밖 항목이다(Q10). (Q8 A)\n- **자동 시험과 CI는 바깥 모델을 부르지 않는다.** 이 규칙은 도구로 강제한다.\n  - 바깥 모델 클라이언트는 전용 모듈 한 곳에서만 가져온다. 다른 곳에서 가져오지 못하도록 `eslint.config.js` 경계로 막는다.\n  - 단위·통합 시험은 가짜 클라이언트로 계약·검증·캐시·실패·거부 경로를 시험하고, e2e도 가짜 응답을 쓴다.\n  - 샘플 모드는 AWS 없이 고정 샘플 브리핑으로 돈다(`demo-guide.json` 패턴).\n  - GitHub Actions에는 AWS 자격 증명을 두지 않는다.\n  - 이렇게 도구가 막으니 사람이 기억에 기댈 필요가 없다. 이 규칙이 깨지면 시험마다 비용이 들고 결과가 흔들린다. (Q5 A)\n- **실제 바깥 모델 호출 확인은 요청자가 그 자리에서 승인한 수동 확인 1회로 한다.** 이번 인텐트에서는 Build and Test 단계에서 이렇게 한다. (Q3 B)\n  1. **먼저 회사 데이터를 바깥(Amazon Bedrock)으로 보내도 되는지 확인한다.** 요청자가 확인하고, 확인했다는 사실을 기록한다. 확인되지 않으면 실제 데이터로 부르지 않는다.\n  2. 요청자가 **실제 데이터 사실 묶음 하나**를 고른다. 사실 묶음은 가명 처리 기본값을 그대로 적용해, 실명이나 이메일을 담지 않는다.\n  3. 요청자가 호출 직전에 그 자리에서 명시적으로 승인하면 1회 부른다.\n  4. 기록에는 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다. 응답 원문·사실 묶음·자격 증명은 저장소에 남기지 않는다. 실제 사내 데이터는 저장소에 넣지 않는다는 project.md Forbidden 규칙 그대로다.\n- **스타일 가이드 6장의 검증**은 이번 인텐트의 Build and Test 완료 조건이다. 정적 시험(hex·`font-size`·간격), 대비 시험(4.5:1/3:1, 라이트·다크), e2e, 화면 캡처 전/후 표가 여기에 든다. **화면 캡처는 샘플 모드로만 찍고 git이 무시하는 폴더(예: `test-results/`)에 둔다.** Build and Test 기록에는 표(화면·폭·테마)와 파일 이름·해시만 남긴다. 캡처는 전/후 합쳐 약 80장이라, 커밋하면 이미지가 git 이력에 영구히 남아 저장소가 커진다. 다시 보려면 같은 명령으로 다시 찍는다. (Q11 B)\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, 첫 인텐트 Q10)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:ebc86f884a40baabb3b86bb96c069bbfdd23f9dac4a1e03c4ac59fcd52c433f0",
  "contract_sha256": "sha256:d3ee01a38f9c99ca3770e87196d9f294cd856c0453214ec8ca341c579de80a44"
}
```

## 계획 단계 (test-after — 층마다 구현한 뒤 같은 단위 안에서 그 층을 시험)

**층.** 해당하는 층은 넷이다.
- **데이터 모델:** 계약 필드, 공유 모델 표, 캐시 항목 버전 2
- **비즈니스 로직(순수):** 본문·스키마·엔드포인트·토큰 어림, 단가·비용, 오류·멈춘 까닭 판정, 설정 꼴·키 꼴
- **데이터 접근·API:** 실제 클라이언트와 실제 포트, 설정 저장소, 설정 라우트, 서비스·배선
- **화면:** 카드 머리·실패 안내, 설정 부분

**기준 문서.**
- 기능 설계: `rules.md` BR351~BR359, `functional-spec.md`, `entities.md`
- NFR 요구 여섯
- NFR 설계: `security-design.md` SD-1~SD-9, `performance-design.md` 1~5절, `reliability-design.md` RD-1~RD-8, `scalability-design.md`, `observability-design.md`, `logical-components.md` LC-1~LC-18
- 인프라 설계: `cicd-pipeline.md` 2절, `infrastructure-specification.md`

검토 지적과 그 반영은 각 단계의 일기(`construction/u35-bedrock-client/*/memory.md`)에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 한다.
  - **돌려서 숫자를 적는다:**
    - `npm test`: 3,195개, 97.22%인지 본다.
    - `npm run test:e2e`: 226개인지 본다.
    - `npm run build` 뒤 check-bundle을 셋으로 돌린다. Node 26, `npx -y node@22 scripts/check-bundle.mjs`, `npx -y node@24 scripts/check-bundle.mjs`
    - 진입 Node 22·24는 704,747B인지 본다. 판정선은 기준 + 300B다(기대 705,047B).
    - `briefing` 청크는 8,258B인지 본다.
  - **개수:** `grep -c "message:" eslint.config.js`(52), PATH_TARGETS 개수(73), perf 프로젝트 파일 수(10)
  - **단언 수:** 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 센다.
  - **확인할 것:**
    - `service.ts`에서 `options.model`을 읽는 자리(약 618·796·839행)
    - `fakeBriefingPolicy`와 `main.ts` 253행의 배선
    - `AppSettings.readParsedSection`·`updateSection`과 `SECTION_OWNERS`
    - `secretValues`가 돌려주는 값 목록
    - U10 `boundary.tsx`·`BaselineSettingsPlace`의 자리 방식, U30 `LazyPlace`
    - U3 `SearchBox`의 Autosuggest가 진입에 있는지
  - **러너 설정:**
    - `vitest.config.ts` server 프로젝트 `include`에 `tests/u35-bedrock-client/server/**/*.test.ts`를 더한다.
    - web 프로젝트 `include`에 `tests/u35-bedrock-client/web/**/*.test.tsx`를 더한다.
    - 빈 폴더에서는 "no test files"다. 첫 시험을 쓴 뒤 `.ts`·`.tsx`가 각각 잡히는지 본다.
- [x] Step 2. **의존 설치와 SDK 읽기** (`cicd-pipeline.md` 2절 '의존 설치'·'SDK 읽기').
  - **설치:** `npm install @aws-sdk/client-bedrock-runtime@^3.1170.0 @aws-sdk/credential-provider-ini@^3.973.30`
  - **확인:** 아래를 확인하고 모두 코드 요약에 적는다.
    - 새 패키지 수(기대 27)
    - `npm ls @aws-sdk/credential-provider-ini`가 한 판인지
    - `npm audit --audit-level=high` 0건
    - moderate 이하 개수·이름(지금 9건)
  - **멈춤 조건:** 새 패키지가 기대보다 많이 늘거나 공급자가 두 판이면 멈추고 묻는다. high 이상이 하나라도 있으면 멈춘다.
  - **SDK 읽기.** 설치된 `node_modules/@aws-sdk/client-bedrock-runtime/dist-cjs`와 `credential-provider-ini`에서 셋을 읽는다. 파일·줄을 코드 요약에 적는다.
    - (가) `httpAuthSchemeProvider`·`httpAuthSchemeMiddleware`의 옵션 모양과 sigv4 하나만 돌려주는 방법(SD-2)
    - (나) 서비스 오류 이름과 `CredentialsProviderError`의 이름(SD-5)
    - (다) 서버 전용 표지 두 글자. 후보는 `AmazonBedrockFrontendService`, `credential_process`다. 없으면 기준 넷으로 다시 고른다.
- [x] Step 3. **데이터 모델 구현.**
  - `src/shared/contracts/briefings.ts`
    - `BriefingView`에 `estimatedCostCents: number | null`을 더한다. 계약의 필수 목록(`*_REQUIRED_FIELDS`)은 그대로다.
    - C53 형을 더한다.
      - `BriefingSettingsView` = `{ sampleMode: true }` | `{ sampleMode: false; profileName; region; modelId }`
      - `BriefingSettingsUpdate`(부분)
      - 400 이유 넷: `invalid`·`unknown-region`·`invalid-model`·`secret-like`
  - `src/shared/briefing-models.ts`(순수, LC-4)
    - 이름 표 7줄: 기준 id → 이름
    - `baseModelId`(접두 떼기)
    - `modelLabel(id)`: 표에 없으면 id 그대로. `fake`·`sample`은 지금 문구 그대로다.
    - `isGlobalProfile`
    - `MODEL_SUGGESTIONS`: 제안 목록. 기본은 `global.anthropic.claude-opus-5-5`이고, 이름 표의 global 프로필만 든다.
  - `cache-codec.ts`
    - `CACHE_ENTRY_VERSION` 2로 올리고, 루트 필드 `estimatedCostCents`를 더한다.
    - 버전 1은 지금 필드로 읽고 비용은 null이다. 그 밖의 버전은 `version`으로 버린다(RD-4).
  - `port.ts`
    - `REAL_MODEL_LIMITS` = `{ effort: 'medium', maxInputTokens: 40_000, maxOutputTokens: 16_000, timeoutMs: 60_000 }`
    - `FAKE_MODEL_CONFIG`의 출력 상한을 16,000으로 맞춘다(RD-8).
  - `app-settings/index.ts`: `SECTION_OWNERS`에 `briefing: 'u35-bedrock-client'`를 더한다.
- [x] Step 4. **데이터 모델 시험.**
  - `tests/u35-bedrock-client/server/briefing-models.test.ts`(~5)
    - 이름 표, 접두 떼기, 모르는 id → id, 제안 목록, 표 줄 ≤ 20
    - 소스를 읽어 가져오기가 없음을 단언한다(LC-4).
  - `cache-codec-v2.test.ts`(~4): v2 왕복, v1 → null, v3 → `version`, 모르는 필드
  - U33 `key-codec.test.ts`·`briefing-cache.test.ts`·`rollback.test.ts`에서 버전 기대값을 옮긴다. 단언 수는 유지한다.
- [x] Step 5. **비즈니스 로직(순수) 구현.** 모두 `src/server/u11-briefing/briefing/`에 둔다.
  - `wire-request.ts`
    - `bodyOf(input)`: SD-4 표대로 만든다. `anthropic_version` `bedrock-2023-05-31`이고, 데이터 자리는 `JSON.stringify({ lang, pack })`다.
    - `toWireSchema`: 허용 목록 방식이다.
    - `endpointFor(region)`: `cn-`이면 `.amazonaws.com.cn`이다.
    - `estimateTokens(text)`: ASCII ÷ 3 + 그 밖 × 1.5를 올림한다.
  - `model-prices.ts`
    - 단가 표(asOf 2026-11-17)
    - 접두 배수: 지역 1.1, global·접두 없음 1.0
    - `estimateCostCents(usage, modelId)`: 백만분의 1센트 정수 곱 → 센트 올림. 0 토큰이면 0이고, 모르면 null이다.
  - `gateway-errors.ts`
    - `codeOfError(err, aborted)`: 신호 → 이름 표 순서
    - `codeOfResponse(body)`: `stop_reason` → 첫 text JSON
    - `safeErrorName`
    - `BriefingCredentialsError`
  - `settings-rules.ts`
    - 세 필드 꼴과 `default` 거절
    - 키 꼴 셋: 비밀 값 목록은 인자로 받는다.
    - `parseBriefingSettings`: null이면 깨진 섹션
    - `mergeUpdate`: 일부 PUT, 앞뒤 공백 지우기, 키 꼴 먼저
    - `DEFAULT_BRIEFING_SETTINGS`
- [x] Step 6. **순수 시험.**
  - `wire-request.test.ts`(~10)
    - 본문 필드 표
    - 시스템 자리 = 고정 지시문
    - 데이터 자리에 묶음과 언어만 있음, 프로필 이름 0건
    - 허용 목록 밖 키 0개(지금 스키마와, 일부러 `minimum`을 넣은 스키마)
    - 엔드포인트 셋
    - 최악 묶음 어림 ≤ 40,000. `.aidlc-scratch/measure-pack.mts`의 입력을 시험으로 옮긴다.
  - `model-prices.test.ts`(~8)
    - 올림, 0, 최소 1센트
    - id·기준 id·지역 1.1배
    - 모르는 모델 null
    - 부동소수 경계
  - `gateway-errors.test.ts`(~12)
    - 이름 표 각 줄과 모르는 이름
    - 신호 우선
    - `stop_reason` 표: refusal·guardrail_intervened·content_filtered → refusal, max_tokens·model_context_window_exceeded → invalid-output
    - JSON 아님, text 없음
    - `safeErrorName`: 공백·65자·표본 → null
  - `settings-rules.test.ts`(~12)
    - 필드마다 맞는 값·틀린 값과 `default` → `invalid`
    - `eusc-de-east-1`·`us-gov-west-1` 통과
    - 키 꼴 셋 → `secret-like`
    - 오탐 없음: 43자 파스칼 케이스, 기본 모델 id
    - 일부 PUT은 나머지를 유지함
    - 앞뒤 공백
    - parse: 모르는 필드·꼴 밖 → null
  - `lint-pure.test.ts`(~2): 새 순수 넷이 순수 규칙(시계·fs·네트워크)을 받는지 본다. U34 `lint-privacy.test.ts` 방식이다.
  - PATH_TARGETS에 순수 넷 + 공유 하나를 더한다. 실제 클라이언트·실제 포트·문 파일은 Step 8·12에서 더한다.
- [x] Step 7. **데이터 접근 구현.**
  - `settings-store.ts`
    - `AppSettings.readParsedSection('briefing', parseBriefingSettings, DEFAULT_BRIEFING_SETTINGS)`로 시작 때 한 번 읽는다.
    - 메모리 사본 `current()`를 둔다.
    - `save(update)`는 `updateSection`이다. 실패하면 사본을 그대로 둔다.
  - `bedrock-client.ts`(LC-1)
    - `createBedrockPort(deps)`: SD-2 코드 모양이다. 인증은 세 겹으로 고정하고(Step 2 (가)대로), `fixedCredentialsError(fromIni({ profile }))`을 쓴다.
    - `generate`
      - 빈 프로필이면 `credentials`이고 SDK 0회다.
      - 신호 = `AbortSignal.any([input.signal, AbortSignal.timeout(input.timeoutMs)])`
      - `send(new InvokeModelCommand(...), { abortSignal })`
      - 전체를 `try/catch` 하나로 감싸 결과 값으로 돌려준다.
      - 사용량은 정수일 때만 담는다.
    - 클라이언트 칸·`inFlight`·은퇴·`destroy`(RD-7)
    - `describeRecipient`: `crossRegion` = `isGlobalProfile`
    - `close()`
  - `real-port.ts`: 주입한 불러오기 함수로 처음 `generate` 때 한 번 가져온다. 실패하면 기억을 지우고 `service-error`(`BriefingClientLoadError`)다.
- [x] Step 8. **데이터 접근 시험.**
  - `fixtures/no-network.ts`와 `no-network.test.ts`(~5)
    - 여덟 길이 바깥 호스트에서 `NoNetworkError`
    - 루프백 통과
    - `afterAll` 원복
  - `no-network-coverage.test.ts`(~1): `tests/u35-bedrock-client/server/**`의 모든 시험 파일이 첫 줄에서 `installNoNetwork`을 부른다. 이 파일도 포함한다.
  - `fixtures/aws-env.ts`
    - 임시 폴더에 지어낸 설정 파일(`[profile atlas-test]`, 지어낸 키)을 둔다.
    - `AWS_CONFIG_FILE`·`AWS_SHARED_CREDENTIALS_FILE`을 둔다.
    - 부딪칠 환경 변수를 둔다: `AWS_ACCESS_KEY_ID`, `AWS_BEARER_TOKEN_BEDROCK`, `AWS_PROFILE=default`, `AWS_ENDPOINT_URL`, `AWS_ENDPOINT_URL_BEDROCK_RUNTIME`
    - 끝나면 원래대로 되돌린다.
  - `bedrock-client.test.ts`(~16): 실제 SDK에 `requestHandler`를 주입한다.
    - 성공: `Authorization` `AWS4-HMAC-SHA256`, 자격 범위의 접근 키 id = 시험 프로필, `Bearer` 없음, 호스트 = 설정 리전 기본, 본문 필드
    - 없는 프로필 + 토큰 환경 변수 → 처리기 0회, `credentials`
    - SSO 만료 흉내(주입 공급자가 던짐) → `credentials`
    - 다시 보내기: 429 → 처리기 1회, `service-error`
    - 시간 초과: 짧은 `timeoutMs` → `timeout`, 처리기 신호 끊김
    - 서비스 신호 끊김
    - 이름 표 줄들(처리기가 오류 응답을 돌려줌)
    - `stop_reason`: refusal·max_tokens·end_turn + JSON 아님
    - 원문 표본이 든 오류 → 결과에 표본 0건
    - 클라이언트 칸 다시 쓰기·키 바뀜 은퇴
    - A 진행 중 B `credentials` → A 성공, `destroy`는 A 뒤
    - `describeRecipient`
  - `real-port.test.ts`(~4): 세는 불러오기 함수(0 → 1 → 1), 불러오기 실패 → `service-error`, 다음에 다시 시도
  - `settings-store.test.ts`(~6)
    - 처음은 기본값
    - 저장하면 사본이 바뀜
    - 깨진 JSON·꼴 밖·키 꼴 → 보관 파일 하나 + warn 줄 하나(값 0건) + 기본값
    - 세는 가짜로 시작 1회 뒤 읽기 0회
    - 쓰기 실패하면 사본이 그대로
  - PATH_TARGETS에 `bedrock-client.ts`·`real-port.ts`를 더한다.
- [x] Step 9. **API·서비스 구현.**
  - `service.ts`
    - 요청마다 `modelConfigOf(settings.current())`로 모델 설정을 만든다(`REAL_MODEL_LIMITS` + 설정). 샘플·가짜 경로는 지금 값이다.
    - 작업에 `job.model`을 넣고, 완료 때 세 자리를 `job.model`로 바꾼다(RD-6).
    - 성공하면 `estimateCostCents`를 캐시 항목과 화면 응답에 싣는다.
    - `briefing-job-done`에 세 필드를 더한다(OD-1). 실패도 사용량이 있으면 비용을 계산한다.
    - `close()`가 포트의 `close()`를 부른다.
  - `settings-routes.ts`
    - GET: 샘플이면 `{ sampleMode: true }`다.
    - PUT
      - 샘플이면 409 `sample-mode`다.
      - 400 `details.fields[]`에는 이름·이유만 싣는다.
      - 성공하면 GET 모양을 돌려준다.
    - http-boundary의 Host·Origin 검사 아래에 둔다.
  - `main.ts`
    - 설정 저장소를 만든다.
    - 비밀 값 목록을 넘긴다: `secretValues` + `AWS_SECRET_ACCESS_KEY`·`AWS_SESSION_TOKEN`·`AWS_BEARER_TOKEN_BEDROCK` 값. 시작 때 한 번 모은다.
    - 실제 포트에 불러오기 `() => import('./u11-briefing/briefing/bedrock-client.ts')`를 넘긴다.
    - 라우트를 등록한다.
    - `enabledFor`는 `fakeBriefingPolicy` 그대로 둔다(BR352.3).
- [x] Step 10. **API·서비스 시험.**
  - `settings-routes.test.ts`(~8)
    - GET 기본값
    - PUT 성공·일부
    - 400 이유 넷과 값 0건
    - `default` → `invalid`
    - 샘플 GET·PUT 409
    - 다른 Origin의 PUT 거부
    - 경로 목록에 둘 더해짐
  - `service-model.test.ts`(~8): 가짜 포트를 쓴다.
    - 설정을 바꾸면 키의 modelId가 바뀜
    - 같은 설정이면 같은 키
    - 작업 중 설정 변경 → 끝난 항목은 시작 때 model·비용
    - 비용 저장과 캐시 적중에도 같은 값
    - 모르는 모델 → null
    - 로그 키 목록이 정확히 일치(성공·실패)
    - 원문 표본 오류 → 로그 0건
    - 화면 응답에 `estimatedCostCents`
  - `startup.test.ts`(~3)
    - 실제 모드 + 저장된 설정 → `enabledFor('real')` 거짓, 실제 포트 0회
    - 시작 뒤 Bedrock 패키지가 모듈 목록에 없음(세는 불러오기 함수)
    - 가짜 환경 변수 경로는 그대로
  - U33 `logs.test.ts`·`service-*.test.ts`·`routes.test.ts`에서 기대값을 옮긴다(로그 키·응답 필드). 단언 수는 유지한다.
- [x] Step 11. **화면 구현.**
  - `BriefingCard.tsx`
    - 머리 `briefing-meta`는 `{시각} · {modelLabel} · {비용}`이다. 비용 표기는 `$0.15 (추정)`/`(estimated)`이고, null이면 '비용 모름'/'Cost unknown'이다.
    - `credentials` 안내 글과 `/settings` 링크(Cloudscape `Link`)를 둔다.
    - `service-error`에 권한·모델 접근·리전 한 줄을 둔다.
    - 새 CSS 값은 없다.
  - `briefing-messages.ts`: 새 키 ko·en
  - `src/web/u11-briefing/settings/`
    - `boundary.tsx`: `BriefingSettingsPlace`, U30 `LazyPlace`, 청크 `briefing-settings`
    - `BriefingSettingsPart.tsx`
      - Container와 `Header` h2 '브리핑'
      - FormField 셋: Input 프로필, Input 리전, Autosuggest 모델(`MODEL_SUGGESTIONS`, 이름은 보조 글)
      - 안내 한 줄, [저장], 필드 `errorText`(`default` 문구 포함), 저장됨 한 줄
      - 샘플 모드는 한 줄
    - `settings-messages.ts`: 지연 문구 ko·en
    - `api.ts`: GET·PUT
  - `SettingsPage.tsx`: 조직 기준선 자리 다음에 `<BriefingSettingsPlace />` 한 줄을 둔다.
- [x] Step 12. **화면 시험.**
  - `tests/u35-bedrock-client/web/card-meta.test.tsx`(~4): 숫자·null·ko·en, 아는 id·모르는 id·fake
  - `failure-guides.test.tsx`(~3): 다섯 코드 글자, 자격 증명 링크 href `/settings`, 서비스 오류 한 줄
  - `settings-part.test.tsx`(~5)
    - 입력란 셋, 키 입력란 없음
    - 제안 목록
    - 400 문구 넷과 `default` 문구
    - 저장됨
    - 샘플 모드 한 줄
    - axe 두 테마
  - U33 `briefing-card.test.tsx`·`briefing-a11y.test.tsx`에서 머리 글자 기대값을 옮긴다. U2 `settings.test.tsx`에서는 자리 하나가 는 것을 옮긴다. 단언 수는 유지한다.
  - PATH_TARGETS에 `src/web/u11-briefing/settings/boundary.tsx`를 더한다. 그러면 81이 된다.
- [x] Step 13. **도구·문서.**
  - `eslint.config.js`
    - `BEDROCK_MODULES` + `@aws-sdk/credential-provider-ini`
    - 시험 밖에서 `**/briefing/bedrock-client.ts` 정적 가져오기 금지
    - web-u2 → `src/web/u11-briefing/settings/boundary.tsx`만 허용
    - `BRIEFING_PURE_FILES` + `wire-request`·`model-prices`·`gateway-errors`·`settings-rules`
    - 메시지 수가 바뀌면 그 수와 이유를 적는다.
  - `lint-boundaries-u35.test.ts`(~3): 다른 파일에서 두 패키지를 가져오면 실패, 정적 가져오기 금지, web-u2 → 다른 u11-briefing 파일은 실패
  - `vitest.config.ts`: PATH_TARGETS 81(소유 `u35-bedrock-client`). `tests/u10-visual-kit/server/vitest-config.test.ts`의 제목·`toHaveLength`·머리말을 고치고, U35 한정 실행 시험을 더한다.
  - `scripts/check-bundle.mjs`
    - `BRIEFING_SETTINGS_CHUNK`·`BRIEFING_SETTINGS_LIMIT_BYTES` 4,096을 두고 `CHART_CHUNKS`에 등록한다.
    - `SERVER_ONLY_TEXTS`와 `checkServerOnlyTexts`(모든 JS)
    - `check-bundle-u35.test.ts`(~2): 가짜 자산에 표지가 있으면 실패, 새 청크 등록
  - `.gitignore`: 세 줄(요청자 확인)
  - `no-account-ids.test.ts`(~1): `git ls-files` 글 파일에서 두 꼴 0건
  - `README.md` 절(요청자 확인)과 `readme-bedrock.test.ts`(~1)
- [x] Step 14. **e2e.** 새 명세 `tests/e2e/u35-bedrock-client/briefing-settings.spec.ts` 하나에 항목 셋을 둔다. `watchProblems`, `channel: 'chromium'`을 쓴다.
  1. 실제 모드 설정 화면의 브리핑 부분: 입력란 셋, `default` 저장 거절 문구, 정상 저장, axe 라이트·다크. `page.route` 가짜 응답이나 e2e 서버의 실제 라우트를 쓴다.
  2. 카드 머리 비용·이름: 가짜 경로(`ATLAS_E2E_FAKE_BRIEFING`)나 `page.route`
  3. `credentials` 안내의 설정 링크 → `/settings` 이동
  - 실제 Bedrock은 부르지 않는다.
- [x] Step 15. **묶음 측정과 전체 확인.**
  - `npm run build`와 check-bundle을 Node 26·22·24로 돌린다.
    - 진입은 Node 22·24가 705,047B 이하(기준 + 300)다.
    - `briefing` 청크는 16,384B, `briefing-settings`는 4,096B 이하다.
    - 표지는 0건이다.
    - 넘으면 성능 설계 5절의 순서를 따른다.
  - `unit-test-instructions.md`의 명령을 돌린다.
  - `npm run lint`, `npm run typecheck`, `npm run demo:audit:check`
  - `npm run verify`를 끝까지 돌린다.
  - `.aidlc-scratch/measure-pack.mts`는 시험으로 옮긴 뒤 지운다. `dep-probe-*`도 지운다.
- [x] Step 16. **문서·추적.**
  - `code-summary.md`에 다음을 적는다.
    - 결정과 편차
    - 설치 숫자(새 패키지, audit), SDK 읽기 결과(파일·줄)
    - 진입·청크 전/후(Node 22·24, 참고 Node 26)
    - 경로 커버리지(81곳 중 새 여덟)
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 경계 메시지 수
    - 시험에 쓴 지어낸 키·프로필 이름 목록
    - CI 어림
  - `source-manifest.json`과 `traceability.json`을 쓴다. `traceability.json`은 AC·BR351~BR359·NFRx.35y를 실제 파일에 잇는다.
  - deferred-backlog 후보를 적는다. 차단 도우미의 서버 전체 확대, 다른 파티션의 엔드포인트다.
  - 커밋·푸시는 단위 체크포인트 뒤, `cicd-pipeline.md` 1절 순서대로 한다. 먼저 U34 CI를 다시 돌려 녹색인지 확인한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 캐시·코덱 | `tests/u33-briefing-thread/server/{key-codec,briefing-cache,rollback}.test.ts` |
| 서비스·로그·라우트 | `tests/u33-briefing-thread/server/{service-cache,service-states,service-jobs,service-review,logs,routes,fake-port,fake-flag}.test.ts` |
| 경계·묶음 | `tests/u33-briefing-thread/server/{lint-boundaries,check-bundle-briefing,contracts}.test.ts` |
| U34 서비스 | `tests/u34-briefing-privacy/server/{service-privacy,demo-world}.test.ts` |
| 화면 | `tests/u33-briefing-thread/web/{briefing-card,briefing-a11y,briefing-messages}.test.tsx`, `tests/u34-briefing-privacy/web/pseudonyms-kept.test.tsx`, `tests/u2-ingestion/web/settings.test.tsx` |
| e2e | `tests/e2e/u33-briefing-thread/briefing.spec.ts`, 설정 화면 e2e(Step 1에서 `grep -rl "settings" tests/e2e`로 찾음) |
| 설정 | `tests/u10-visual-kit/server/vitest-config.test.ts` |

표 밖에서 바뀌는 시험이 나오면 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1·2 | 기준선, NFR7.351~7.353, NFR8.351, SD-1·SD-2 (가) |
| 3·4 | US3.5(AC3.5.1·AC3.5.3), BR354.1(캐시 버전), BR356.1, NFR6.354, NFR5.351·5.352 |
| 5·6 | US3.5(AC3.5.2·AC3.5.4), US3.6(AC3.6.1·AC3.6.3), US4.3(AC4.3.1·AC4.3.2·AC4.3.5) — BR352.2, BR353, BR354.1, BR355.1·355.2, NFR2.353·2.356·2.360, NFR10.352·10.355 |
| 7·8 | US4.3(AC4.3.1·AC4.3.4), US4.5(AC4.5.2) — BR351, BR353, NFR2.351·2.352·2.355, NFR6.351~6.353·6.355, NFR9.351, NFR1.352·1.355 |
| 9·10 | US3.5(AC3.5.3), US4.3(AC4.3.5), US4.5(AC4.5.1·AC4.5.2) — BR352.1·352.3, BR354, BR355.3, BR358.1, NFR2.358·2.359·2.361, NFR6.356, NFR1.351 |
| 11·12 | US3.5(AC3.5.1), US3.6(AC3.6.1·AC3.6.2), US4.3(AC4.3.1·AC4.3.4) — BR356.1, BR357, NFR3.351, NFR4.351 |
| 13 | US4.3(AC4.3.3) — BR359.1, NFR2.354·2.357, NFR8.352·8.354, NFR9.352, NFR11.351 |
| 14 | BR357, NFR3.351 |
| 15·16 | NFR8.351~8.354, 추적 의무 |

## Assumptions & Open Questions

- [assumption] Step 2 (가)에서 sigv4만 돌려주는 `httpAuthSchemeProvider`를 설치된 SDK의 공개 설정으로 넘길 수 있다. 못 하면 대안 둘을 쓴다. 하나는 `token` 던지기, 다른 하나는 미들웨어 단계에서 bearer 옵션을 빼는 것이다. 그 방법과 근거 줄을 적고, 실제 SDK 실패 경로 시험으로 증명한다. 둘 다 안 되면 멈추고 묻는다.
- [assumption] 새 패키지는 27개이고 공급자는 한 판이다(dry-run). 다르면 멈추고 묻는다(Q2 A 조건).
- [assumption] 진입 변화는 +150~300B다(문 파일과 `SettingsPage` 두 줄). 넘으면 성능 설계 5절 순서로 줄이고, 그래도 넘으면 묻는다.
- [assumption] `briefing-settings` 청크는 4,096B 안이다. Autosuggest는 진입이 공유한다. 넘으면 근거를 적고 한도를 요청자와 정한다.
- [assumption] 이 단위의 시험은 바깥 모델·AWS·네트워크를 부르지 않는다. 실제 호출은 Build and Test의 수동 1회뿐이고, U36이 실제 모드를 켠 뒤에 한다.
