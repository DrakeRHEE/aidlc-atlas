# 코드 생성 계획 — u23-value-server

## Summary

- Builds: 가치 파생 지표 서버 단위 — 순수 계산 5파일(지렛대·규모·절감·리드·보증), 기준선 저장, 캐시 슬롯·문, 라우트 2경로(C40·C41), 새 계약 파일
- Touches: src/server/u10-value-insights/(신설 8파일), src/shared/contracts/(value-insights.ts 신설·index.ts), src/server/u8-reports-analytics/(핵심 지표 접점 노출), src/server/main.ts·app-settings(구역 2개), eslint.config.js·vitest.config.ts, tests/u23-value-server/
- Tests: 단위·통합 약 62개(순수 5파일의 입력→출력 분기 전수, 기준선 검증·모드 분리·손상 파일 GET 불변, 라우트 404·409·400·no-store) + perf 3케이스 + memory 1케이스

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
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(첫 인텐트 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8, U9~U14에 이어 직전 인텐트에서 U15~U21도 시험과 함께 끝냈다(지금 시험 파일 306개·단위/통합 시험 1,787개, 끝-끝 시험 133개·명세 파일 21개). 이번에도 이 방식을 바꾸자는 요청은 없다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(`vitest.config.ts`의 `PATH_TARGETS` 경로별 95%, **지금 32곳** — 직전 인텐트에서 22 → 32곳으로 늘었고, 신설 순수 파일들은 100%로 들어왔다)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다. (직전 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니며, 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (직전 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명에 \"심각·중대 0건\"처럼 더 느슨한 기준이 적혀 있어도 그것은 최소 조건으로 읽고, 이 기준을 그대로 지킨다. (Q3, 직전 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용(숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구)은 새 위치의 시험으로 옮겨 계속 확인한다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (직전 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. 직전 인텐트에서 실측 시험이 늘자 **perf 프로젝트를 분리해 파일을 한 번에 하나씩 돌리는 장치(`fileParallelism: false`, 지금 시간 시험 4파일)**가 더해졌다 — 같은 원칙(제한은 그대로, 측정을 안정화)의 연장이다. (직전 Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- **끝-끝 공용 헬퍼(직전 인텐트에서 추가된 장치)**: `tests/e2e/helpers/`에 공용 헬퍼가 모였다 — `problems.ts`의 `watchProblems`(콘솔 오류·페이지 오류·4xx/5xx 응답을 0건으로 단언; 경고는 `watchWarnings`로 기록만), `navigation.ts`의 `ensureNavigationOpen`(1600px 미만에서 접힌 사이드바를 링크 사용 전에 연다), 그리고 기존 `axe.ts`·`csp.ts`·`settings.ts`. 콘솔 오류 감시가 필요한 명세는 `test.use({ channel: 'chromium' })`으로 실제 Chromium 빌드에서 돈다(U14·U21 명세가 선례). 이번 인텐트의 새 화면·바꾼 화면도 같은 헬퍼로 검사한다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 묶음 크기 검사(`scripts/check-bundle.mjs`)도 verify의 일부다. 직전 Build and Test 실측으로 **진입 묶음 703,390B / 한도 709,610B(여유 6,220B)** — 이번 인텐트가 화면을 더하면 이 여유 안에서 움직이거나, 직전 인텐트처럼 지연 청크로 나눠야 한다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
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
  "input_sha256": "sha256:55dfd3b88a46b2d26e9a609b65a95b8c06a65085991d32f337cdf74b5a1e6b82",
  "contract_sha256": "sha256:f7a92c5ae74abb7577d03aa4acc197f72940c18e40233371ac945dce074c4f26"
}
```

## 계획 단계 (test-after — 층 구현 뒤 같은 단위에서 그 층 시험)

데이터 저장 층(기준선 구역)·비즈니스 로직 층(순수 계산)·API 층(라우트)이 해당하고, 화면 층은 이 단위에 없다. 러너는 기존 Vitest(server·perf·memory 프로젝트).

- [x] Step 1. 러너·설정 준비: `vitest.config.ts`에 새 시험 폴더 `tests/u23-value-server/`를 server·perf·memory 프로젝트의 포함 목록에 등록하고(NFR 설계 R-05), 단위 한정 명령이 도는지 확인
- [x] Step 2. 계약 파일: `src/shared/contracts/value-insights.ts` 신설 — C40(insights 응답: leverage·scale·lead·assurance·savings + Delta)·C41(baseline 요청·응답) 모양과 자기 `*_REQUIRED_FIELDS`, `index.ts`에 내보내기 추가(기존 계약 파일·필수 필드 불변 — NFR7.231)
- [x] Step 3. 기준선 저장 층 구현: `src/server/u10-value-insights/baseline-store.ts` — 순수 검증 함수(양수·통화 목록, 사유 코드)와 조회·저장. **GET은 검증 없는 원시 구역 읽기 + 자체 파싱**(손상·모양 위반은 unset — NFR 설계 R-01), PUT은 기존 구역 갱신 함수(원자 쓰기·격리). 샘플 모드 지어낸 기본값. `app-settings` 구역 소유자 표에 `baseline`·`baseline-demo` 추가 (BR213.4~213.6)
- [x] Step 4. 기준선 층 시험: `tests/u23-value-server/server/baseline-store.test.ts` — 검증 전 분기(0·음수·NaN·목록 밖 통화·여분), 모드별 구역 분리, 샘플 기본값, **손상 파일 GET 뒤 파일 이름 불변**, 저장 뒤 updatedAt 증가 (약 14개)
- [x] Step 5. 순수 계산 구현 ①: `leverage.ts`(배수·available, 델타 직전 8주 비교·상태 판정·인텐트 범위 생략 — BR211.1·216.2·216.3)와 `scale.ts`(규모 묶음·추적 없음 분기·testMetrics 함께-있거나-없음 — BR212.1~212.3)
- [x] Step 6. 계산 ① 시험: `leverage.test.ts`·`scale.test.ts` — 분모 0·인텐트 범위·델타 4상태·규모 생략 분기 (약 14개)
- [x] Step 7. 순수 계산 구현 ②: `savings.ts`(누적 범위 수식·센트 변환 half-up·4상태·basis 항목·USD 한정 — BR213.1~213.3·213.7~213.9)와 `lead.ts`(조각 5종 성립 판정·단서 코드·전 조각 공백 — BR214.1~214.5)
- [x] Step 8. 계산 ② 시험: `savings.test.ts`·`lead.test.ts` — unset·통화 불일치·0 이하·basis 구성, 조각별 분모 0·추적률 100% 미만·비용 단서·전 공백 (약 16개)
- [x] Step 9. 순수 계산 구현 ③: `assurance.ts` — 4항목 집계(①기존 추적률 재사용, ②실명 승인: subkind=gate·actorKind=human 분모 / personId 있고 personBasis=mapping 분자, ③지적 처리: 해석 가능 처분 분자·원문만은 분모 제외, ④U9 연결률 읽기), pct 백분율, 분모 0은 항목만 생략 (BR215.1~215.6)
- [x] Step 10. 계산 ③ 시험: `assurance.test.ts` — 네 항목 각각의 분모·분자 조건, 자동 승인 제외, git 추정 제외, 해석 불가 처분 제외, 원문만 승인 제외, 분모 0 (약 12개)
- [x] Step 11. 조립·캐시 구현: `index.ts` — 앞 번호 문 호출(각 1회), 스냅샷 일관성 재시도(5회→409), 캐시 슬롯(조직 1 + 인텐트 LRU 20, 키 3성분), 순수 계산 조립. `u8-reports-analytics`에 핵심 지표 접점 노출, `main.ts`에서 U8 생성 결과를 변수로 받아 새 단위에 전달 (BR217.1~217.2, C44)
- [x] Step 12. 라우트 구현: `routes.ts` — `GET /value/insights`(범위 질의·404)·`GET·PUT /value/baseline`(닫힌 스키마·bodyLimit·json 강제·Origin 필수), **모든 응답에 `cache-control: no-store`**(NFR 설계 R-02), 오류 매핑(404·409·400 사유 코드) (BR217.5, C40·C41)
- [x] Step 13. API 층 시험: `tests/u23-value-server/server/routes.test.ts` — 두 경로 정상 응답·필수 필드, 알 수 없는 intentKey 404, 읽는 중 409, 검증 거절 400 사유 코드, no-store 헤더, 잘못된 Host·Origin·content-type·큰 본문 거절, 조회 후 데이터 폴더·출처 불변 (약 16개)
- [x] Step 14. 경계·품질 게이트: `eslint.config.js`에 세 방향 행 추가(새 폴더→앞 번호 문만, 앞 번호→새 폴더 금지, 화면→새 서버 폴더 금지), `vitest.config.ts` PATH_TARGETS에 순수 5파일 100% 등재(소유 `u23-value-server`), 기존 설정 시험 기대값 갱신
- [x] Step 15. 성능·메모리 시험: perf에 insights 조직 cold/warm·인텐트 cold/warm·기준선 GET·PUT·응답 바이트, memory에 캐시 전체 5MB·슬롯 20 유지 — 기존 2,000 인텐트 fixture 재사용. **예비 측정**을 이 단계 앞에서 한 번 해 한도 가능성을 확인하고, 못 지키면 한도를 올리지 않고 계산을 고치거나 요청자와 재협의한다(team.md)
- [x] Step 16. 단위 범위 시험 실행 + `npm run verify` 완주 — 기존 시험 전부 녹색 확인, 번들 영향 없음(서버 단위) 확인
- [x] Step 17. 문서·추적: code-summary.md(결정·실측·미실행 시험 사유·편차), source-manifest.json, traceability.json(AC·BR·NFRx.23y → 실제 파일)

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 2 | 계약 C40·C41 (US1~US4의 응답 모양) |
| 3·4 | US2.1·US2.3·US12.1 (AC2.1.x·AC2.3.x·AC12.1.x), BR213.4~213.6 |
| 5·6 | US1.1·US1.2 (AC1.1.x·AC1.2.x), US5.2 델타 — BR211·212·216 |
| 7·8 | US2.2 (AC2.2.x), US3.1~3.3 (AC3.x) — BR213·214 |
| 9·10 | US4.1 (AC4.1.x) — BR215 |
| 11 | BR217.1~217.2, C44 (문 재사용) |
| 12·13 | US2.1 저장 경로·US1~US4 조회 경로 — BR217.5, NFR2.231~232 |
| 14 | NFR9.231·NFR11.231 |
| 15 | NFR1.231~241 |
| 16·17 | 검증·추적 의무 |

## Assumptions & Open Questions

- 없음.
