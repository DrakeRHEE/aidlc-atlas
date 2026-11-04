# 코드 생성 계획 — U2 수집 완성

## Summary

- Builds: 실제 데이터를 다루는 수집 기능 — 앱 데이터 폴더와 설정 저장, 로컬·Git 호스팅 출처 등록(isomorphic-git 동기화), 감사 기록과 그 밖의 기록 읽기(바뀐 파일만 이어 읽기), 다시 읽기 관리(버튼·주기·모드 전환), 상단 표시줄·설정 화면·처음 켤 때 안내·한국어/영어·라이트/다크, 데모 감사 기록 생성기
- Touches: 새로 `src/server/{app-settings,source-registry/git,reread,u2-ingestion}/**`, `src/web/u2-ingestion/**`, `scripts/make-demo-audit.mjs`, `demo/workspaces/**/audit/**`, `tests/u2-ingestion/**`, `tests/e2e/u2-ingestion/**`; 바꿈 `src/server/record-reader/**`, `src/server/source-registry/*.ts`, `src/server/snapshot/`, `src/server/main.ts`, `src/server/config.ts`, `src/shared/contracts/**`, `src/web/app-shell/**`, `package.json`, `vitest.config.ts`, `eslint.config.js`, `README.md`
- Tests: Vitest 단위·통합 약 118개(구성 요소 18개 × 3~9개, 가짜 HTTPS Git 서버·합성 기록·메모리 시험 포함) + Playwright 끝-끝 7개, U1 시험 83개는 그대로 통과

## 입력과 방식

> 입력: `construction/u2-ingestion/functional-design/`(entities.md, rules.md BR6~BR15, functional-spec.md W6~W10), `construction/u2-ingestion/nfr-requirements/`(tech-stack-decisions.md 등), `construction/u2-ingestion/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `construction/u2-ingestion/infrastructure-design/`(infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md), `inception/contract-design/contract-summary.md`(C1, C3, C9, C10, C14, C15, C16), `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, U1 코드(`src/**`, `tests/u1-walking-skeleton/**`).
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.
>
> 설계 우선 메모: 받는 저장소 크기 상한은 **200MB 하나**를 쓴다(NFR6.22, scalability-design.md). reliability-requirements.md NFR6.21 문장의 "500MB"는 앞선 표현이라 쓰지 않는다. 상태 값은 계약 C1의 `idle`·`reading`·`failed`, 실패 이유는 계약 C3의 `failureReason` 값만 쓰고 세부 문장은 `SourceFailure.message`에 담는다.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(Q4 = A). 1인 + AI로 약 한 달이라는 일정과, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있다는 점에서 구현 뒤 테스트가 부담이 가장 적다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 Bolt의 정식 산출물이다. 테스트 없는 Bolt는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 이 기준은 단계를 통과시키려고 낮추지 않는다. (Q5)\n- 검사는 두 겹이다: (1) Bolt를 `main`에 병합하기 전에 로컬에서 린트·테스트·커버리지 검사를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 검사를 다시 돌린다. (Q5)\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(`discovered-rules.md`의 Forbidden 규칙, Q10).\n- 테스트·커버리지 도구는 기술 스택이 정해지는 단계에서 그 언어의 표준 도구로 정한다."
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
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:e8035f40ac69659d050516d32264c57494c60a7a35f607150d87bce8356aebdc",
  "contract_sha256": "sha256:a9bf2f001b3b78e9cee0ff656fbd6e631dea2b2136e1b9421bbdd5e1b7955ca0"
}
```

## 단계

### Step 1: 틀과 운영 설정
- [x] `package.json`: 실행 의존 `isomorphic-git`, 개발 의존 `selfsigned` 추가(cicd-pipeline.md 2번). 스크립트 `demo:audit`(`node scripts/make-demo-audit.mjs`), `demo:audit:check`(`--check`)를 더하고 `verify`의 시험 앞에 `demo:audit:check`를 넣는다. 설치 뒤 `package-lock.json` 갱신
- [x] `eslint.config.js`: 경계 규칙 더하기 — 쓰기용 fs(`writeFile`·`mkdir`·`rename`·`rm`·`unlink`·`open` 쓰기 모드 등을 내보내는 `fs`·`node:fs`·`fs/promises`)는 `src/server/app-settings/`·`src/server/source-registry/git/` 밖에서 import 금지(NFR5.2, logical-components.md 경계 규칙). `child_process`·`worker_threads` 금지와 `record-reader` 경계는 그대로
- [x] 폴더 틀: `src/server/{app-settings/,source-registry/git/,reread/,u2-ingestion/}`, `src/web/u2-ingestion/`(logical-components.md)
- [x] `src/shared/contracts/`: C1 `ReadStatus`(`settingsDataMode` 포함, `state: idle|reading|failed`), C3 `Source`·`Settings`·`SourceFailure`·등록 요청/오류 사유(`invalid-path`, `not-found`, `no-aidlc-records`, `invalid-url`, `invalid-token-var`), C9 확장(`auditFiles`, `auditEntries`, `firstCommitAuthor`, `stageOutputs`, `reviewCopies`, `rules`, `documents`, 하니스 `stamp`·`stampHistory`·플러그인 필드) 타입

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`의 `test.projects` 바꾸기(cicd-pipeline.md 7번 표): `server`에 `tests/u2-ingestion/server/**`를 더하되 `git/**`·`memory/**`는 뺀다. 새 프로젝트 `git`(`pool: 'forks'`, `globalSetup: tests/u2-ingestion/global-setup.ts`), `memory`(`pool: 'forks'`, 최상위 `execArgv: ['--expose-gc']`), `web`에 `tests/u2-ingestion/web/**`. 루트 커버리지 하나, `lines: 80` 그대로(낮추지 않음)
- [x] `tests/u2-ingestion/global-setup.ts`: `selfsigned`로 시험 CA + 서버 인증서(SAN `IP:127.0.0.1`, `DNS:localhost`)와 신뢰하지 않는 자체 서명 인증서를 임시 폴더에 만들고 `process.env.NODE_EXTRA_CA_CERTS`를 CA 경로로 둔다. 정리 단계에서 지운다
- [x] `tests/u2-ingestion/fixtures/`: `tmp-data-dir.ts`(시험별 `ATLAS_DATA_DIR`), `workspace-builder.ts`(작은 워크스페이스 + 감사 기록), `synth.ts`(합성 기록·합성 Git 저장소, isomorphic-git으로 만듦), `fake-git-server.ts`(HTTPS smart HTTP, 302·지연·중간 멈춤·401·큰 응답 흉내, 같은 호스트 http 서버 옵션)
- [x] 빈 시험 한 개로 `npx vitest run tests/u2-ingestion`이 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 데이터 층 — 데모 감사 기록 생성기 구현 (BR14.1, NFR4.1, NFR9.6)
- [x] `scripts/make-demo-audit.mjs`: 고정 시드 의사 난수, 데모 인텐트 6개의 `audit/<cloneId>.md`를 실제 2.x 항목 형식(`## <EVENT>` + 필드 + `---`)으로 만든다. functional-spec.md 6절 표의 사건(질문·답변·승인·변경 요청·리뷰·지적 처리·단계 완료와 비용 필드, 클론 둘, 비용 없는 하니스). 이름은 지어낸 것, 이메일은 `example.com`만. `--check`면 쓰지 않고 커밋된 파일과 바이트 비교
- [x] 만든 파일을 `demo/workspaces/**/audit/`에 쓴다. 보호 장치가 쓰기를 막으면 BR14.1대로 앱 데이터 폴더로 복사하는 방식으로 바꾸고 code-summary.md에 적는다

### Step 4: 데이터 층 — 시험
- [x] `tests/u2-ingestion/server/demo-audit.test.ts`: 두 번 실행 결과 같음(NFR9.6), `--check`가 커밋 파일과 같음, 모든 항목이 BR9.3 필수 필드를 가짐, 이메일·URL 허용 목록(NFR4.1), 인텐트별 기대 사건 수, 비용 없는 하니스 인텐트에 비용 필드 없음 — 6개

### Step 5: 저장소 층 — 앱 설정 저장 구현 (BR6.1~BR6.6, NFR3.1, NFR3.2, NFR4.2, NFR6.15)
- [x] `app-settings/data-dir.ts`: OS별 경로 + `ATLAS_DATA_DIR`(절대 경로만), `assertOutsideRepo`(가장 가까운 있는 상위 `realpath`), 검사 뒤 `mkdir 0o700`, 넓은 권한 좁히기 + warn, 시작 때 `*.json.tmp-*` 정리
- [x] `app-settings/sections.ts`: `readSection(name, schema, defaults)`(깨지면 `*.broken-<시각>.json`으로 이름 바꾸고 기본값 + warn, 모르는 필드 보존), `writeSection(name, value)`(구역별 Promise 큐, 무작위 임시 이름, `wx 0o600` → `fsync` → `rename` → 폴더 `fsync`, 실패 시 `unlink`)
- [x] `app-settings/secret-guard.ts`: 저장 직전 토큰 값 검사(NFR2.9), `redactSecrets`
- [x] `app-settings/index.ts`: `settings`(language, theme, dataMode, autoIntervalMinutes), `sources` 구역, 뒤 단위용 `readSection`/`writeSection` 내보내기(C10)

### Step 6: 저장소 층 — 앱 설정 시험
- [x] `tests/u2-ingestion/server/data-dir.test.ts`: OS별 기본 경로, 상대 `ATLAS_DATA_DIR` 거부, 저장소 안(없는 하위 폴더 포함) 거부 + 폴더가 생기지 않음(NFR4.2), 새 폴더 700, 넓은 권한 → 700 + warn 한 줄, 잔여 임시 파일 정리 — 6개
- [x] `tests/u2-ingestion/server/sections.test.ts`: 파일 600, 동시 쓰기 두 개가 서로 덮어쓰지 않음, `rename` 전 실패를 흉내 내도 이전 파일 그대로(NFR3.2), 깨진 파일 이름 바꾸고 기본값(NFR6.15), 모르는 필드 보존, 토큰 값이 든 저장 거부 + 오류 문장에 토큰 없음(NFR2.9) — 7개

### Step 7: 저장소 층 — 기록 읽기 넓히기 구현 (BR9, BR10, BR15, BR12.5, BR12.6, NFR2.7, NFR2.14, NFR2.15, NFR5.2, NFR5.4, NFR6.11, NFR6.12, NFR8.2, NFR11.2)
- [x] `record-reader/safe-fs.ts`: `createSafeFs(root)`(U1 `readInsideRoot`를 안으로 옮김), `open`+`fstat`+범위 `read` 읽기 함수 더하기. 기존 U1 호출부는 워크스페이스 루트로 만든 인스턴스를 쓰게 바꾼다(동작 같음)
- [x] `record-reader/audit.ts`: 항목 나누기(CR·BOM, `---` 전 새 `## ` → 깨진 항목, 닫히지 않은 끝 항목 미완성), 필수 필드 검사, 목록 밖 사건 버림, 순번, `recordId`·`cloneId`·`stage`, Timestamp 시간대 필수·UTC 보관, 1,000항목마다 `setImmediate` 양보
- [x] `record-reader/cursor.ts`: 같은 핸들 크기·시각, 그대로 쓰기 / `prefixDigest` 비교 후 이어 읽기(파일 열기 1회) / 처음부터 / 사라진 파일 버림
- [x] `record-reader/git-history.ts`: `createReadOnlyGitFs(root, signal)`(쓰기 함수 → `ReadOnlyFsError`, 매 호출 중단 확인 → `GitReadAborted`), 출처당 이력 한 번 훑기(최초 작성자 + 버전 표식 이력), 5초 한도, 값 찾은 결과 캐시·`null`만 HEAD 바뀔 때 다시, 얕은 복제·미커밋·worktree → `null` + 이유
- [x] `record-reader/extras.ts`: 리뷰 사본·산출물 목록(BR15.1, BR15.2), 규칙 줄(BR15.3, `phase`·`learnedAt`), 문서 카탈로그 색인(BR15.4, `related_intent_ids`·`removed_at` → `linkedIntentUuids`), 설치 기록(BR15.5, `createSafeFs(~/.claude)`, 로컬 출처만), 하니스 플러그인 필드
- [x] `record-reader/index.ts`: `readSources(sources, cursors, signal)` → 출처별 결과 + 새 커서 사본. 10초 출처 한도 안에 Git 이력 5초

### Step 8: 저장소 층 — 기록 읽기 시험
- [x] `tests/u2-ingestion/server/audit.test.ts`: 정상 항목 해석과 `recordId`, 필수 필드 빠짐 → `broken-line`, 목록 밖 사건 무시, 잘린 마지막 항목 다음 읽기로(NFR6.11), `---` 없이 다음 `## ` → 앞 항목만 깨짐, CRLF·BOM 같은 결과, 시간대 없는 Timestamp → 깨짐 + `TZ` 두 가지에서 같은 UTC(NFR8.2), `stage` 채우기 — 8개
- [x] `tests/u2-ingestion/server/cursor.test.ts`: 바뀐 것 없음 → 파일 안 엶(NFR1.11), 덧붙임 → 그 파일만 1회 열고 순번 이어감(NFR1.12), 앞부분 바뀜 → 처음부터, 줄어듦 → 처음부터, 읽는 중 늘어남 → 잡은 크기까지만, 다음에 들어옴(NFR6.12), 파일 사라짐 → 레코드 버림 — 6개
- [x] `tests/u2-ingestion/server/git-history.test.ts`: 최초 작성자(isomorphic-git 합성 저장소), 표식 이력, 얕은 복제·미커밋 → `null` + 이유, 캐시(값 찾은 파일은 다시 찾지 않음), `core.fsmonitor`·`post-checkout` hook 표식 파일이 생기지 않음(NFR2.14), 느린 fs 대역 → 5초 뒤 `git-timeout`이고 뒤 호출 없음(NFR2.15), 쓰기 함수 → `ReadOnlyFsError` + 읽기 전후 `.git` 해시 같음(NFR5.2) — 7개
- [x] `tests/u2-ingestion/server/extras.test.ts`: 리뷰 사본·산출물 목록, 규칙 줄 `phase`·`learnedAt`, 문서 색인 연결·삭제 표시, 설치 기록은 로컬 출처만, 밖을 가리키는 링크는 `unsafe-path`(NFR5.4, NFR2.7), 깨진 색인 → `unreadable-file` — 6개

### Step 9: 업무 논리 층 — 출처 등록부·Git 동기화·다시 읽기 구현 (BR7, BR8, BR10.5, BR11, BR12, NFR1.13~1.15, NFR1.17, NFR1.18, NFR2.10, NFR2.12, NFR2.13, NFR5.3, NFR6.9, NFR6.10, NFR6.13, NFR6.14, NFR6.21, NFR6.22)
- [x] `source-registry/register.ts`: 등록 검사(로컬 절대 경로·`aidlc/` 있음·2048자, Git `https`만·사용자 정보/query/fragment 없음, `tokenEnvVar` 패턴), `sourceId`(`local-`/`git-` + 해시 12자리), 같은 등록이면 기존 출처(200), 모드별 활성 출처(BR8.5), 주 출처·대기 출처(BR8.6: 로컬 → Git 호스팅 순)
- [x] `source-registry/git/http.ts`: `createGitHttp({ origin, signal, maxBytes })` — 보내기 전 같은 출처 검사, 요청 본문 1MB까지 모음, 307·308만 같은 메서드·본문으로, 301·302·303은 GET만, 5번 상한, 최종 `url` 반환, 무응답 30초(헤더·본문 바이트마다 재설정), 받은 바이트 계수와 200MB 상한(`ATLAS_GIT_MAX_BYTES`), 인증서·연결 오류 → `read-error` + 문장(security-design.md "리디렉션 규칙")
- [x] `source-registry/git/sync.ts`: `onAuth`(gitlab → `oauth2`, 그 밖 `x-access-token`, 변수 비면 인증 없음), `onAuthFailure` → `cancel` → `auth-failed`, 새 clone은 `repos/.tmp-<sourceId>-<무작위>/` → 표식 → `rename`, fetch는 표식 있을 때만·첫 쓰기 직전 표식 제거·끝나면 `checkout` 후 표식, 쓰기 fs 매 호출 중단 확인(`GitSyncAborted`), 전체 5분·로컬 처리 2분, 출처별 동기화 잠금, 실패 즉시 `.tmp-*` 지움, 시작 때 `repos/.tmp-*` 정리, `createLimiter(3)`, 복제본 삭제(`sourceId` 형식 + `realpath` 접두사 확인)
- [x] `reread/manager.ts`: 상태 `idle`·`reading`·`failed` + 내부 `stopping`, 계기(startup은 동기화 건너뜀, post-startup, button, auto, sources-change, mode-change), 버튼 409·주기 건너뜀·출처 변경 예약 한 번·모드 변경은 멈춤 신호 + 결과 버림 + 바로 새 모드, 진행 중 출처 제거(`removedDuringRun`, 바꿔 끼우기 전 빼기, 잠금 풀린 뒤 복제본 삭제), 실패 정의와 같은 모드 유지·다른 모드 빈 스냅샷, `ReadStatus`, 다음 자동 읽기 = 끝난 시각 + 주기, `reread`·`git-sync` 로그 줄(NFR6.16, NFR6.17), 출처 20개 초과 warn
- [x] `snapshot/`: 새 `snapshotId`(UUID), `dataMode`, 감사 기록·C9 확장 필드를 담아 얼림, 커서가 모두 그대로면 이전 색인 재사용

### Step 10: 업무 논리 층 — 시험
- [x] `tests/u2-ingestion/server/register.test.ts`: 각 거부 사유(NFR2.12), 같은 등록 → 기존 출처, `sourceId` 형식, 모드별 활성 출처, 주/대기 출처와 주 출처 실패 시 대기 승격(AC1.6.1, AC1.6.2), 21번째 등록 허용 + warn(NFR1.17) — 7개
- [x] `tests/u2-ingestion/server/git/http.test.ts`(git 프로젝트): 다른 호스트·같은 호스트 http·다른 포트로 302 → 그쪽 요청 0건(NFR2.10), 307 POST 본문 재전송, 302 POST 거부, 최종 `url` 반환, 헤더 안 보냄·본문 중간 멈춤 → 30초 뒤 timeout(가짜 시계, NFR6.9), 200MB 상한(낮춘 설정) → "저장소가 너무 큼", 자체 서명 서버 → "인증서를 확인할 수 없음"(NFR2.13) — 8개
- [x] `tests/u2-ingestion/server/git/sync.test.ts`(git 프로젝트): clone 성공 + 표식, fetch 성공, 401 → `auth-failed`, 네트워크 단계 실패 → 표식 유지·직전 복제본으로 "최신이 아님"(NFR6.21 b), 로컬 쓰기 도중 중단 → 표식 없음·failed·다음 동기화가 새로 받음(c), clone 도중 중단 → `.tmp-*` 즉시 지워짐·다음에 정상(a), 동시 연결 최대 3(NFR1.18), 토큰 문자열이 데이터 폴더·로그·응답에 0건(NFR2.9), 밖을 가리키는 링크가 든 복제본 삭제 → 밖 파일 남음(NFR5.3) — 9개
- [x] `tests/u2-ingestion/server/reread.test.ts`: 버튼 중복 409, 주기 건너뜀, 출처 변경 예약 한 번, 모드 변경 → 진행 중 결과 버림 + 새 모드 3초 안(NFR1.14), 읽기 예외 → 이전 `snapshotId` 유지(NFR6.13), 모두 실패 → `failed` + 같은 모드 유지·다른 모드 빈 스냅샷(NFR6.14), 동기화 중 출처 제거 → 레코드 빠지고 `repos/`에 폴더 없음, 응답 없는 Git 출처가 있어도 시작 읽기는 네트워크 0건(NFR6.10), `reread` 로그 줄 형식(NFR6.16) — 9개
- [x] `tests/u2-ingestion/server/perf.test.ts`: 합성 기록 처음 읽기 10초(NFR1.10), 바뀐 것 없음 1초(NFR1.11), 덧붙임 1초(NFR1.12), Git 이력 5초(NFR1.20), HEAD 바뀐 뒤 2초(NFR1.21), 읽는 중 API 응답 200ms(NFR1.13) — 6개 (CI 2배 여유)
- [x] `tests/u2-ingestion/server/memory/memory.test.ts`(memory 프로젝트): 읽은 뒤 rss 500MB 이하(NFR1.16), 50MB 합성 pack 동기화 중 최대 rss 평소 + 150MB 이하(NFR6.22), `global.gc` 없으면 실패 — 3개

### Step 11: API 층 구현 (C1, C3, BR7.1, BR7.2, BR8.3, BR8.4, BR11.2, NFR1.15, NFR2.11, NFR6.18)
- [x] `u2-ingestion/routes.ts`: `GET /api/v1/status`(U1 고정값을 실제 `ReadStatus`로, `meta`에 스냅샷 `dataMode`·`snapshotId`), `POST /api/v1/reload`(202 / 409 `READ_IN_PROGRESS`), `GET`·`POST /api/v1/sources`, `DELETE /api/v1/sources/:sourceId`(없으면 404), `GET`·`PUT /api/v1/settings`. Fastify 스키마 검사, 저장만 하고 응답 뒤 다시 읽기 예약
- [x] `main.ts`·`config.ts`: 시작 순서 W6(데이터 폴더 → 구역 파일 → 활성 출처 → startup 읽기 → `listen` → post-startup 예약 → 자동 주기), 데이터 폴더 거부 → 안내 + 종료 코드 1, `ATLAS_DATA_DIR`·`ATLAS_GIT_MAX_BYTES` 읽기. U1 등록 파일에서 `/status` 고정값 경로는 U2 경로로 넘긴다

### Step 12: API 층 — 시험
- [x] `tests/u2-ingestion/server/routes.test.ts`(Fastify `inject`): `/status` 필드와 `meta`, `/reload` 202·409, `POST /sources` 201·200(같은 등록)·400 칸별 사유, `DELETE` 404, `PUT /settings` 검증 실패 400·성공 200ms 안(NFR1.15), 상태 변경 4경로에 다른 Origin·Origin 없음 → 403(NFR2.11), 응답에 토큰 값 없음 — 8개
- [x] `tests/u2-ingestion/server/startup.test.ts`: 데이터 폴더 저장소 안 → 종료 코드 1, 설정 없음 → 데모 모드로 뜸(NFR10.4), 응답 없는 Git 출처가 있어도 3초 안 `/health`(NFR1.1, NFR6.10), 깨진 `sources.json` → 뜨고 알림 상태 — 4개
- [x] U1 시험 83개 그대로 통과 확인(U1 `/status` 시험이 U2 값과 다르면 계약 C1에 맞게 기대값만 갱신하고 code-summary.md에 적음)

### Step 13: 화면 층 구현 (BR7.3, BR13.1~BR13.6, US1.5, US1.7, US1.8, NFR6.19, NFR7.3, NFR7.4)
- [x] `src/web/u2-ingestion/register.ts`: 경로 `/settings`, 메뉴, 문구 `u2.*`(ko·en 모두)
- [x] 상단 표시줄 채우기(U1 자리): "데이터: 데모/실제" 글자 + 스위치, KO/EN, 라이트/다크(Cloudscape `applyMode`), 마지막 읽기 HH:MM(이 컴퓨터 시간대), 읽지 못한 기록 N개, [다시 읽기](409 → "이미 읽는 중"), 자동 읽기 실패, 전환 중·전환 실패 + [다시 시도]. 10초마다 `/status`, `snapshotId` 바뀌면 보던 데이터 다시 받기. 알림은 Flashbar(화면 읽기 프로그램 알림 영역)
- [x] 설정 화면: 출처 표(종류, 위치, 역할, 상태, 실패 이유·문장, 마지막 읽기, [제거] + 확인), 추가 양식(종류, 위치, 토큰 변수 이름, 칸별 오류, 실패해도 입력값 유지), 자동 읽기 주기(분), 출처 20개 초과 문구, 구역 파일 복구 알림
- [x] 처음 켤 때 안내(real + 출처 0개 → [설정으로] [데모 켜기]), 모드 전환 뒤 보던 대상 404 → 안내 + [목록으로]
- [x] 문구 묶음 `en` 채우기(U1 문구 포함), 언어·테마 즉시 반영 + 저장. 기록 원문은 번역하지 않음. 모든 상호작용 요소에 `data-testid`

### Step 14: 화면 층 — 시험
- [x] `tests/u2-ingestion/web/top-bar.test.tsx`: 모드 글자 상시, 전환 중·전환 실패 문구(`settingsDataMode ≠ meta.dataMode`), 마지막 읽기 HH:MM, 읽지 못한 기록 0이면 숨김, 다시 읽기 409 문구, 자동 읽기 실패 문구, `snapshotId` 바뀌면 다시 받기 — 7개
- [x] `tests/u2-ingestion/web/settings.test.tsx`: 출처 표 칸, 추가 성공, 400이면 칸별 오류 + 입력값 유지, 제거 확인, 주기 저장, 21개면 경고 문구 — 6개
- [x] `tests/u2-ingestion/web/first-run-i18n.test.tsx`: 처음 켤 때 안내 두 버튼, 404 안내 + [목록으로], 영어로 바꾸면 메뉴·버튼 영어·원문 그대로(AC1.7.2), 언어·테마 저장 요청, 다크 모드 적용 — 5개

### Step 15: 환경·빌드 설정과 끝-끝 시험
- [x] `playwright.config.ts`: `webServer`에 시험용 `ATLAS_DATA_DIR`(임시 폴더) 추가
- [x] `tests/e2e/u2-ingestion/ingestion.spec.ts`(Playwright): 데모 감사 기록이 읽혀 상단 "읽지 못한 기록" 없음, 실제 모드 + 출처 0 → 처음 켤 때 안내(NFR10.4), 로컬 출처(시험이 만든 워크스페이스) 추가 → 목록에 보임(AC1.1.1), 모드 전환 3초 안 + "전환 중" 표시(NFR1.14), 영어 전환(AC1.7.1), 키보드만으로 상단 표시줄·설정 화면 사용 + 라이트·다크 axe 심각·중대 0(NFR7.3), 알림이 접근성 트리의 알림 영역(NFR7.4) — 7개

### Step 16: 문서와 추적
- [x] `README.md`: 데이터 폴더 위치와 `ATLAS_DATA_DIR`, 출처 추가 방법, 토큰 변수(`AIDLC_ATLAS_*`, 읽기 전용 토큰 권장), `NODE_EXTRA_CA_CERTS`, 프록시 미지원, macOS·Linux 지원, 알려진 한계(동기화 중 최악 메모리), `npm run demo:audit`
- [x] `npx vitest run tests/u2-ingestion`과 U1 시험, `npm run verify`를 끝까지 돌려 통과 확인(린트, 타입, 데모 검사, 시험, 커버리지 80%, 끝-끝)
- [x] `code-summary.md`, `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US1.1 AC1.1.1~AC1.1.5 (로컬 폴더 등록, 감사 기록 해석, 깨진 줄 수, 폴더 없음 "일부", 기록 없음 안내) | Step 7, 8, 9, 10, 11, 12, 13, 15 |
| US1.2 AC1.2.1~AC1.2.4 (Git 호스팅 내려받기·갱신, 인증 실패·시간 초과, 토큰 미기록) | Step 5, 6, 9, 10 |
| US1.3 AC1.3.1~AC1.3.4 (시작·버튼·주기 다시 읽기, 주기 유지, 겹침 막기, 자동 실패 알림) | Step 9, 10, 11, 12, 13, 14 |
| US1.5 AC1.5.1~AC1.5.3 (모드 스위치, 모드 글자, 화면 유지) | Step 9, 11, 13, 14, 15 |
| US1.6 AC1.6.1, AC1.6.2 (같은 프로젝트 한 번) | Step 9, 10 |
| US1.7 AC1.7.1~AC1.7.3 (한국어/영어, 원문 유지, 다시 켜도 유지) | Step 5, 13, 14, 15 |
| US1.8 AC1.8.1 (처음 켤 때 안내) | Step 11, 13, 14, 15 |
| 데모 감사 기록 (US1.4 데모 데이터의 감사 기록 부분, BR14.1) | Step 3, 4 |
| 넘기는 기준: AC1.6.3 → U3(프로젝트 키로 조직 지정 저장), AC1.8.2 → U1 | — |
