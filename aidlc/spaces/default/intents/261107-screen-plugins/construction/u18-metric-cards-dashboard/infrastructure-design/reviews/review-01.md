**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

대상: U18 `infrastructure-design/` 4개 산출물(`cicd-pipeline.md` 중심). 상류 `nfr-design/logical-components.md`, `package.json`, `.github/workflows/ci.yml`, `vitest.config.ts`, `playwright.config.ts`, `scripts/check-bundle.mjs`, U15 선례, team.md와 대조했다.

### 확인한 사실

- `cicd-pipeline.md` 단계 1의 `verify` 체인(lint → typecheck → `demo:audit:check` → `npm test` → `test:e2e` → `check:bundle`)은 `package.json`의 `verify` 스크립트와 순서·구성이 일치한다. 단계 3의 `ci.yml`(Node 22·24 `npm run verify`, `npm run audit` = `npm audit --audit-level=high`)도 실제 파일과 일치한다.
- `ENTRY_GZIP_LIMIT = 678_890 + 30_720 = 709,610`은 `infrastructure-specification.md`의 "709,610B"와 일치한다.
- `playwright.config.ts`의 `testDir: 'tests/e2e'`는 하위 폴더를 재귀로 읽는다. `tests/e2e/u18-metric-cards-dashboard/`는 설정 수정 없이 잡히므로, 워크플로 파일 무수정 주장은 e2e 쪽에서 성립한다.
- team.md와의 충돌은 없다. 단위 커밋 1개, `main` 직접 커밋, 푸시 뒤 실패는 별도 이름의 fix-forward 커밋, `ci.yml` 무수정, 로컬 `127.0.0.1` 모두 정합한다. 되돌리기 주장(직전 `main` 커밋 체크아웃 + 같은 실행 명령)은 team.md Deployment와 같고, 데이터·설정 이행이 없어 방어 가능하다.

### Critical

없음.

### Major

없음.

### Minor

1. **`vitest.config.ts` 수정이 CI 흐름 문서에 빠져 있다** — `cicd-pipeline.md` > 단계 표 1행. 이 행은 "새 시험 폴더 `tests/u18-metric-cards-dashboard/web/`"와 `PATH_TARGETS` 24 → 25만 적었고, 새 폴더를 `include`에 추가해야 `npm test`가 집는다는 점을 적지 않았다. 이 사실은 `nfr-design/logical-components.md` > 시험 구성에는 있다. 실제 `vitest.config.ts`의 `include`는 폴더·확장자 단위의 명시 목록이다(server 프로젝트는 `.test.ts`, web 프로젝트는 `.test.tsx`). 새 폴더가 목록에 없으면 시험이 조용히 실행되지 않는다. 또 "정적 검사(측정 훅 부재)"와 "린트 자체 시험"은 DOM이 필요 없어 보이므로 `.test.ts`가 server 프로젝트에 들어갈 가능성이 크다. 조치: 단계 1에 "`vitest.config.ts`: 새 폴더를 server(`.test.ts`)·web(`.test.tsx`) `include`에 추가 + `PATH_TARGETS` 한 줄"을 적고, 어느 프로젝트에 어떤 확장자를 넣는지 정한다. 코드 생성이 본 집합 확인(새 시험 파일 수가 0이 아닌 것)을 코드 요약에 남기게 하면 더 좋다.

2. **"저장소에 더하는 파일" 목록이 불완전하다** — `infrastructure-specification.md` > 배포 대상 표 "저장소에 더하는 파일" 행. "화면 코드 2개와 시험 폴더뿐"이라고 했지만, 같은 단위가 `eslint.config.js`, `vitest.config.ts`, `visual-kit.css`, `messages.ts`, `scenes.ts`, `MetricCard.tsx`·`HeroMetricCard.tsx`·`Dashboard.tsx`와 이동 대상 시험들을 고친다(`logical-components.md` 기준). 서버 무변경 주장은 유효하지만, 이 행은 "더하는" 것과 "고치는" 것을 섞어 읽게 한다. 조치: "새 파일 / 고치는 파일(서버 제외)" 두 줄로 나누거나 `logical-components.md` 부품 지도를 가리킨다.

3. **`NFR10.181` 항목이 `check:bundle`의 역할을 과대 서술한다** — `traceability.json` > `NFR10.181` target ("check:bundle measures the net delta inside npm run verify"). `scripts/check-bundle.mjs`는 진입 묶음을 절대 한도(`ENTRY_GZIP_LIMIT`)와 비교할 뿐 순증가를 계산하지 않는다. 스펙의 "순증가 목표 0B 이하, 실측을 코드 요약에 기록"은 사람이 기록하는 절차다. 상태 OK 자체는 방어 가능하다(한도 검사는 `verify` 안에서 실제로 돈다). 조치: target 문구를 "한도 검사는 check:bundle, 순증가 기록은 코드 요약"으로 고친다.

4. **`NFR2.181`의 근거 일부가 `verify` 밖의 수동 절차다** — `traceability.json` > `NFR2.181` (OK). `git diff --name-only`에 `src/server/`가 없는지 보는 확인은 `package.json`의 `verify`에 들어 있지 않고(`security-design.md`도 "코드 요약에 기록"이라고만 했다), CI 흐름 표에도 없다. 조치: 단계 2(커밋 직전)에 이 확인을 명시하고 근거를 "수동 확인 + 코드 요약 기록"이라고 밝힌다. 상태 OK는 허용 범위다.

5. **`PATH_TARGETS` 소유 단위 서술 확인 필요** — `cicd-pipeline.md` > 단계 1 (`MetricCard.tsx`, 24 → 25). 이 파일은 U10이 만든 `app-shell/visual/` 코드다. team.md 규칙상 소유 단위는 "자기 시험만으로 그 경로 전체를 덮는 단위"여야 하므로, U18 단독 실행(`vitest run tests/u18-metric-cards-dashboard`)에서 `MetricCard.tsx`가 95%에 닿는지가 전제다. 이 전제는 기능 명세 4절의 시험 이동 방식에 달려 있다. 조치: 코드 생성에서 U18 단독 실행의 이 파일 줄 커버리지를 실측해 코드 요약에 적고, 모자라면 owners를 `['u10-visual-kit', 'u18-…']` 목록 형태로 바꿀지 정한다. `vitest.config.ts` 주석의 BR83.3 선례와 같다.

6. **가정 항목은 단계가 아닌 선결 조건이다** — `cicd-pipeline.md` > Assumptions & Open Questions. 직전 푸시(c904f73·ad0d533)의 Actions가 빨간 상태일 때 fix-forward 먼저라는 가정은 team.md와 정합하나, 확인 방법(`gh run list` 등)을 단계 표에 두지 않아 누가·언제 보는지 비어 있다. 조치: 단계 2 앞에 "직전 push의 Actions 결과 확인" 한 줄을 추가한다. 이는 선택 사항이다.

### 추적 상태 판단

`traceability.json`의 OK 7건, N/A 7건은 대체로 방어 가능하다. N/A 사유(화면 전용, CSS·상태 토글, ESLint 경계 등)는 각각 `nfr-design`에 근거가 있다고 명시했다. 위 3·4번만 근거 문구를 다듬으면 된다. `NFR1.183`의 N/A는 "Vite가 컨테이너 쿼리를 그대로 내보낸다"는 가정에 기댄다. 코드 생성 시 `npm run build` 산출 CSS에서 `@container`가 남는지 확인하면 가정이 닫힌다(`infrastructure-specification.md` Assumptions).

### 종합

이 단위는 새 인프라가 없고 흐름이 `package.json`·`ci.yml`·team.md와 일치하므로, 이 설계로 개발자가 추가 질문 없이 구현할 수 있다(준비됨). 부족한 점은 `vitest.config.ts` `include` 편집이 CI 흐름 문서에 빠진 것(조용한 시험 누락 위험)과 몇몇 근거 문구의 과대 서술이다. 모두 차단 수준은 아니다.

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
