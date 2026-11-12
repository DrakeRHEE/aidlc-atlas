# Practices Discovery 근거

> 인텐트 `261112-briefing-style-guide`(기존 프로젝트, 저장소 하나 `aidlc-atlas`, 범위 `classic`, `skeleton: off`). 리드(pipeline-deploy)가 썼고 **재실행**이다. 초안 뒤 요청자가 인터뷰 11문항(`practices-discovery-questions.md`)에 답했고, 이 파일은 그 답을 반영한 리드 통합본이다(결정은 6절). 기준선은 `aidlc/spaces/default/memory/team.md`의 확정 다섯 절, `project.md`의 Forbidden 규칙 하나와 Corrections 한 줄, `org.md`의 기본값이다. 직전 인텐트 `261109-value-metrics`의 같은 단계 산출물은 형식의 선례로 썼다. Collaborators가 꺼져 있어 리드 혼자 했고, 지원 에이전트 검토는 없다. 기준 커밋은 `6efaec825859a346bd99a467ef7acf0b678516d7`(2026-11-12)이다. 읽기만 했고 코드·설정·`memory/*`는 고치지 않았다. 빌드·시험도 돌리지 않았으며, 숫자는 설정 파일과 직전 Build and Test 기록에서 읽었다.

## 1. 살펴본 것 (실천별 근거)

| 근거 | 본 내용 → 뒷받침하는 실천 |
|---|---|
| `git log --oneline -40`, `git branch -a` | 브랜치는 `main`·`origin/main`뿐이고 병합 커밋이 없다 → 트렁크 기반, `main`에 바로 커밋. U22~U28이 단위 이름 커밋(`872780b` u22 … `b46d4b2` u28)과 기록 커밋(`aidlc: 261109-value-metrics U<n> records`)으로 번갈아 쌓였다 → 단위마다 커밋 하나 |
| `git tag`, `git ls-remote --tags origin` | `v0.1.0`(`c7ae2cc`)·`v0.2.0`(`8686497`)·`v0.3.0`(`4311326`)·**`v0.4.0`(`6efaec8` = 지금 HEAD)**이 로컬과 원격에서 일치한다 → 인텐트마다 부 번호 하나, 이번은 **`v0.5.0`** |
| `gh run list --limit 6` | `6efaec8` success, `92eb913`("CI fixes: …") success, `b4e127c`(U28 기록) **failure**, 그 앞 U24·U25·U27 기록 success → fix-forward와 "고치는 커밋은 따로, 드러나는 이름으로"를 지켰다. `v0.4.0`은 CI를 통과한 커밋에 붙었다(태그 규칙 준수) |
| `.github/workflows/ci.yml` | `on.push.branches: [main]` + `workflow_dispatch`, `permissions: contents: read`, `matrix.node: [22, 24]`, `npm run verify`(30분), 별도 `dependencies` 작업 `npm run audit`(Node 24, 10분). 비밀 값·AWS 자격 증명·배포 작업이 없다 → 두 겹 검사, 로컬 실행만. **CI가 Bedrock을 부를 길이 없다**(5번 질문의 근거) |
| `package.json` | `verify` = lint → typecheck → `demo:audit:check` → test(커버리지) → test:e2e → check:bundle. `start` = build + serve, `audit` = `npm audit --audit-level=high`. 실행 의존 13개(`dependencies`)이고 모델 API·클라우드 SDK는 없다 → 이번 Bedrock 클라이언트가 **첫 새 실행 의존**이다. 버전 표기는 대부분 `^`, `html-to-image`·`jspdf`만 `~`다(1번 질문의 근거) |
| `vitest.config.ts` | `thresholds: { lines: 80, ...pathTargets(...) }`(352행). `PATH_TARGETS` 항목 **48개**(35행부터; `4311326` 시점에는 32개). `projects`에 `server`·`perf`·`git`·`memory`·`web`. perf는 **6파일**, `fileParallelism: false`, `groupOrder: 1`(255~275행) |
| `playwright.config.ts` | chromium 하나, `workers: 1`, `retries: 0`, CI에서 `forbidOnly`, `127.0.0.1:${E2E_PORT}`에서 `ATLAS_DEMO_SELF=off`로 실제 빌드를 띄운다 |
| `tests/e2e/helpers/` | `axe.ts`·`csp.ts`·`navigation.ts`·`problems.ts`·`settings.ts`(변화 없음). 끝-끝 명세 파일 26개(`find`; 직전 기준선은 21개) |
| `eslint.config.js` | `message:` **41개**(`grep -c`; `v0.3.0` 시점 34개). `no-restricted-globals`가 7곳에서 단위 서버 코드의 `fetch`·`XMLHttpRequest`·`WebSocket`을 막는다 → Bedrock 호출 모듈에는 새 경계가 필요하다 |
| `scripts/check-bundle.mjs` | `ENTRY_GZIP_LIMIT` = 678,890 + 30,720 = 709,610B(39행). 청크 한도 9종(225~288행). `ENTRY_FORBIDDEN_TEXTS` 1개 + `checkEntryTexts`(353~380행, `92eb913`에서 추가) → Bedrock 클라이언트를 진입에서 막는 장치가 이미 있다 |
| `.prettierrc` | `singleQuote`·`trailingComma: all`·`printWidth: 100`·`semi: true`(변화 없음) |
| `.gitignore` | 빌드·시험 출력과 AI-DLC 작업 파일만 무시한다. `.env`·자격 증명 파일 패턴은 없다. 지금은 비밀 값이 저장소 밖(환경변수·앱 데이터 폴더)에만 있어 문제가 없지만, 4번 질문에서 함께 볼 점이다 |
| `src/server/app-settings/secret-guard.ts` | 설정 섹션에 비밀 값이 들어가면 막는다(`assertNoSecrets`, `redactSecrets`) → "설정에는 프로필 이름·리전만"을 강제할 기존 장치 |
| `~/.aws/config` 프로필 **이름만** 확인(값·키는 읽지 않음) | `default`, `jam`, `wsops`. Bedrock 전용 최소 권한 프로필은 아직 없다 → README 안내와 4번 질문의 근거 |
| 직전 Build and Test 기록 `aidlc/spaces/default/intents/261109-value-metrics/construction/build-and-test/{test-results,build-and-test-summary,build-instructions}.md` | **Vitest 358파일 2,203개 통과, 줄 97%, 경로별 95% 48곳 전부 통과; e2e 161개 통과(Chromium, axe 0건 라이트·다크); 진입 로컬 708,244B / CI 708,832B / 한도 709,610B; `npm audit` high 0건·moderate 9건(개발 의존)**. Node 22·24와 Node 26의 gzip 차이 약 570~590B, "몫은 CI 숫자로, 로컬이면 약 600B를 더해" 규칙(`build-instructions.md`) → 8번 질문의 근거 |
| 코드 지식 기반(2026-11-12 전체 재스캔, 같은 커밋 `6efaec8`): `aidlc/spaces/default/codekb/aidlc-atlas/` | `code-structure.md`: 서버·웹·시험 폴더가 단위(u1~u10) 기준이다. `technology-stack.md`: CI 행렬, "모델 API·클라우드 SDK 의존 없음". `dependencies.md`: lock 기준 패키지 677개, 쌍둥이 파일 2쌍, audit 기준. `code-quality-assessment.md`: `PATH_TARGETS` 48곳, 경계 41곳, 손으로 늘리는 목록(새 지연 청크 하나에 세 곳). `architecture.md`: Host·Origin·CSP는 `http/app.ts` 한 곳, "외부 호출 경계 — 새 외부 연동에는 전용 모듈·경계 규칙·비밀 처리가 필요". `business-overview.md`: 127.0.0.1, 읽기 전용, 쓰는 곳은 앱 데이터 폴더뿐 |
| 인텐트 설명 `aidlc-state.md`의 **Project**(원문은 `project-description.json`) | 범위 `classic`, Test Strategy `Standard`, 운영 단계는 건너뛴다. 제약: 새 실행 의존은 서버 전용 Bedrock 클라이언트 하나, 시험은 Bedrock을 부르지 않는다, 실제 호출은 요청자 승인 수동 검증 1회, 자격 증명은 SDK 기본 체인, 진입 709,610B 유지, 새 순수 파일 95% |
| 참고 자료 `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(팀 관행에 닿는 곳만) | 1.1 기본 프로필은 관리자 권한이니 전용 프로필을 안내하라. 1.2 클라이언트 후보 둘(서버 전용, 진입 금지). 2장 4 외부 전송 통제·로그 원칙. 2장 6 시험·샘플은 Bedrock을 부르지 않고 실제 호출은 수동 1회. 2장 7 브라우저는 밖으로 나가지 않고 CSP 불변 |
| 참고 자료 `.../2026-11-12-code-review.md` | 1장: 2,201 통과(2 건너뜀), 97%, audit high 0·moderate 9, 진입 약 708KB. 3장 범위 밖 항목은 모두 팀 관행(폴더 구조, 설정 크기, 묶음 예산 방식, 시험 선택자)에 닿는다 → 10번 질문 |
| 참고 자료 `.../2026-11-12-style-guide.md` 5·6장 | 새 폰트·아이콘·차트·CSS 라이브러리 금지. 정적 시험(hex·`font-size`·간격), 대비 시험 4.5:1/3:1, e2e(axe "심각·중대 0건"), 화면 캡처 전/후 표(샘플 모드만) → 7·11번 질문, axe 기준선 확인 |

## 2. 강제 규칙의 근거

- 1절의 행 번호와 개수가 `discovered-rules.md` 1절 표의 근거다.
- Forbidden "실제 사내 데이터 커밋 금지"는 첫 인텐트 Q10에서 요청자가 말했고 2026-10-31에 확정됐다(project.md `## Forbidden`). 글자를 바꾸지 않고 다시 적었다.
- Mandated는 사람이 말한 새 강제 조건이 확정되지 않아 `None.`이다(project.md도 `None. (affirmed 2026-10-31)`). 후보 C1~C6은 `discovered-rules.md` 2절에 따로 두었다.

## 3. 기준선(team.md)에서 달라진 곳 — 이번 확인으로 갱신한 값

| 절 | team.md의 낡은 값 | 2026-11-12 확인 값 | 근거 |
|---|---|---|---|
| Way of Working | CI 고침 선례 `fcf8c1f` | 선례에 `92eb913`("CI fixes: …", 진입 묶음 초과)을 더함 | `git log`, `gh run list` |
| Walking Skeleton | "이번 인텐트(가치 파생 지표 + 화면 다듬기)" | 이번 인텐트 이름으로 바꾸고, 새 브리핑 흐름의 순서 질문을 더함 | 인텐트 설명 |
| Testing Posture | 시험 306파일 1,787개, e2e 133개·명세 21파일 | **358파일 2,203개, e2e 161개·명세 26파일**, 줄 97% | 직전 Build and Test, `find` |
| Testing Posture | 경로별 95% "지금 32곳" | **48곳** | `vitest.config.ts`, `code-quality-assessment.md` |
| Testing Posture | perf "지금 시간 시험 4파일" | **6파일** | `vitest.config.ts` perf `include` |
| Testing Posture | 진입 703,390B / 한도 709,610B(여유 6,220B) | **로컬 708,244B / CI 708,832B / 한도 709,610B, CI 여유 778B** + Node 버전 gzip 차이 규칙 + `checkEntryTexts` | 직전 Build and Test |
| Testing Posture | (없음) | 시험·CI는 Bedrock을 부르지 않음, 수동 실제 호출 1회, 스타일 가이드 6장 검증 | 인텐트 설명, 참고 자료 |
| Deployment | "이번 인텐트(`261109-value-metrics`)의 시연 태그는 `v0.4.0`" | `v0.4.0`은 `6efaec8`에 붙음(완료) → **이번 인텐트 태그는 `v0.5.0`** | `git tag`, `git ls-remote`, `gh run list` |
| Deployment | (없음) | 바깥 모델 자격 증명(SDK 기본 체인, 전용 최소 권한 프로필), 바깥 전송 데이터 원칙, CSP `connect-src` 불변, 되돌릴 때 `npm ci` | 인텐트 설명, Bedrock 참고 자료 |
| Code Style | 경계 메시지 34개 | **41개** | `eslint.config.js`, `code-quality-assessment.md` |
| Code Style | (없음) | 첫 새 실행 의존, 스타일 토큰·정적 시험, Bedrock 호출 전용 모듈 경계, 코드 리뷰 3장은 범위 밖 | 인텐트 설명, 참고 자료 |

그 밖의 문장(트렁크 기반·PR 없음·푸시, 뼈대 규칙, 방법론 test-after·Ordering, 단언 수 유지, 시간 시험 원칙, 127.0.0.1, 데모 데이터 규칙, Prettier·ESLint 구성, 주석은 영어·문서는 한국어)은 **변화가 없어 확인만 했다.** team.md는 이 단계에서 고치지 않는다. 확정 게이트 뒤 practices-promote가 고친다.

## 4. 실천이 지켜졌음을 보여 주는 최근 사례 (U22~U28 + CI fix-forward)

1. **단위 커밋 + 태그 규칙**: `872780b`(u22) → `24f0d88`(u23) → `7db0d56`(u26) → `f22e4cb`(u27) → `64e5275`(u24) → `3ead61d`(u25) → `b46d4b2`(u28)처럼 단위 이름으로 시작하는 커밋이 하나씩 쌓였다. 인텐트를 닫은 HEAD `6efaec8`의 CI가 통과하자 거기에 `v0.4.0`이 붙었다. — Way of Working, Deployment.
2. **fix-forward와 고치는 커밋의 이름**: U28 뒤 CI가 진입 709,804B > 709,610B로 실패했다. 별도 커밋 `92eb913` "CI fixes: entry bundle over the global limit on Node 22/24 …"가 화면이 쓰지 않는 색 표를 진입에서 빼 고쳤다. 한도는 그대로 두었고, 커밋 본문에 "tests change import paths only (assertion counts unchanged)"라고 적었다. — Way of Working, Testing Posture(Q5).
3. **한도를 낮추거나 올리지 않음**: 같은 수정이 재발 방지 검사(`checkEntryTexts`)를 더했고, 한도 709,610B는 바꾸지 않았다. — Testing Posture 묶음 줄.
4. **측정 차이를 규칙으로 남김**: 직전 Build and Test가 Node 22·24와 Node 26의 gzip 차이를 실측했다(U25: +587B, U28: +571B, CI 수정: +588B). 그리고 "몫은 CI 숫자로" 규칙을 빌드 안내에 남겼다. — 8번 질문.

## 5. 이번 인텐트가 팀 관행에 새로 닿는 곳 (인터뷰 거리)

- **처음 생기는 일 셋**: (a) 실행 의존을 처음 새로 들인다. 직전 세 인텐트는 실행 의존을 하나도 더하지 않았다. (b) 앱이 처음으로 Git 동기화 말고 바깥 서비스(Bedrock)를 부른다. 비용이 들고 자격 증명이 필요하며 사내 기록에서 나온 사실이 밖으로 나간다. (c) 스타일 값을 토큰 한 곳으로 모으고 정적 시험으로 막는다.
- **이번 인텐트에서 처음 쓰지만 이미 정해진 것**: 시험은 Bedrock을 부르지 않는다, 실제 호출은 수동 1회, 진입 금지 문자열 검사, 자격 증명은 SDK 기본 체인. 모두 인텐트 설명에 있다. 열린 점은 이것을 **이번만의 제약으로 둘지 영구 규칙으로 올릴지**, 그리고 수동 1회를 **어떻게 승인하고 기록할지**다.
- **axe 기준**: 스타일 가이드 6장 3과 인텐트 설명은 "심각·중대 0건"이라고 적었다. team.md는 이미 "더 느슨한 기준은 최소 조건으로 읽고 등급 무관 0건을 지킨다"고 정해 두었다. 그래서 따로 묻지 않고 기준선대로 적었다.
- **대비 시험**(엷은 배지·칩 4.5:1, 그래픽 3:1): 인텐트 설명의 제약이다. 7번 질문에서 Code Style 규칙과 함께 다룬다.

## 인터뷰에서 물을 것

> 초안 때 쓴 질문 목록을 기록으로 남긴다. 요청자의 답과 그에 따른 반영은 아래 6절에 있다.

각 항목에 근거가 가리키는 추천안과 선택지를 적었다. 추천 이유에는 어떤 제약·선례·트레이드오프 때문인지를 함께 적었다(project.md Corrections).

1. **처음 들이는 실행 의존 — 앞으로도 지킬 조건을 팀 규칙으로 둘까요?**
   - 근거가 가리키는 답: A. 직전 세 인텐트는 실행 의존 0개를 지켰다. 이번 인텐트 설명은 이미 조건(서버 전용, 하나만, NFR Design에서 크기·audit 실측, 진입 금지 문자열 검사)을 정했다. 같은 조건을 다음 의존에도 쓰면 매번 다시 정하지 않아도 된다.
   - A. 팀 규칙으로 둔다: "실행 의존은 인텐트 설명이나 요청자가 허락한 것만 들인다. 설계 단계에서 의존 크기·`npm audit`·대안을 실측해 근거를 남기고, 서버 전용 의존은 `checkEntryTexts`로 진입에서 막는다. `package-lock.json`을 함께 커밋한다." 이번 인텐트의 방식을 그대로 영구화하므로 추가 부담이 없다.
   - B. A에 더해, 새 실행 의존은 정확한 버전으로 고정한다(`^` 없이). 바깥 모델 SDK는 자주 바뀌니 예상 밖 갱신을 막는다. 다만 지금 `package.json`은 대부분 `^`라 관행이 둘로 나뉜다.
   - C. 팀 규칙으로 두지 않고 이번 인텐트의 제약으로만 둔다. 규칙이 늘지 않지만, 다음 의존 때 같은 논의를 다시 한다.
   - X. Other (please specify)

2. **새 의존 트리가 가져오는 `npm audit` 경고는 어디까지 막을까요?**
   - 근거가 가리키는 답: A. 지금 CI는 high 이상만 막고, moderate 9건은 개발 의존에서 나와 직전 인텐트들도 기준 밖으로 두었다. 바깥 서비스를 부르는 실행 의존은 앱과 함께 돌기 때문에 high 기준은 그대로 지키되, 새 경고는 숨기지 않고 기록하는 정도가 지금 관행과 가장 잘 이어진다.
   - A. CI 기준은 그대로 high 이상 0건. 새 의존이 가져오는 moderate 이하는 NFR Design·Build and Test 기록에 개수와 이름을 남긴다. 관행 변경이 가장 작다.
   - B. 새 실행 의존 트리에서는 moderate 이상도 0건이어야 들인다(개발 의존은 그대로). 실행 경로를 더 엄격히 지키지만, 두 후보가 모두 걸리면 고를 의존이 없어질 수 있다.
   - C. CI의 `--audit-level`을 moderate로 올린다. 가장 엄격하지만, 지금 있는 개발 의존 moderate 9건 때문에 바로 CI가 빨개진다.
   - X. Other (please specify)

3. **실제 Bedrock 호출 확인 1회 — 언제, 어떤 데이터로 승인하고 무엇을 남길까요?**
   - 근거가 가리키는 답: A. 인텐트 설명은 "요청자가 승인한 수동 검증 1회"만 정했다. 실제 호출은 돈이 들고 데이터가 밖으로 나간다. 사내 데이터 정책은 아직 확인 중이다(Bedrock 참고 자료 3장 3). 그래서 샘플 사실 묶음으로 하고, 원문 없이 결과 코드만 남기는 쪽이 지금 Forbidden 규칙·로그 원칙과 부딪히지 않는다.
   - A. Build and Test 단계에서 요청자가 그 자리에서 명시적으로 승인한 뒤 **샘플(데모) 사실 묶음**으로 1회 부른다. 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 Build and Test 기록에 남긴다(응답 원문·자격 증명은 남기지 않음). 사내 데이터가 밖으로 나가지 않는다.
   - B. A와 같되, 요청자가 고른 **실제 데이터 사실 묶음**(가명 처리)으로 부른다. 실제 품질을 볼 수 있지만, 사내 데이터를 밖으로 보내도 되는지 먼저 확인해야 한다.
   - C. 코드 생성 단계에서 브리핑 단위의 체크포인트 때 1회 부르고, Build and Test에서는 부르지 않는다. 문제를 일찍 찾지만, 그 뒤 코드가 바뀌면 확인이 낡는다.
   - X. Other (please specify)

4. **AWS 자격 증명과 프로필 — 팀 규칙으로 둘까요, 강제 조건으로 둘까요?**
   - 근거가 가리키는 답: A. 요청자의 기본 프로필은 관리자 권한이다(Bedrock 참고 자료 1.1). 앱이 실수로 그 프로필을 쓰면 피해 범위가 계정 전체다. "관리자 프로필을 쓰지 않는다"와 "키를 저장소·설정에 넣지 않는다"는 어기면 되돌리기 어려운 일이라, 지금 Forbidden 규칙(사내 데이터 커밋 금지)과 같은 무게로 두는 것이 맞다.
   - A. 후보 C1·C2를 project.md Forbidden으로 올리고(`NEVER ...`), Deployment 절에 "SDK 기본 체인 + 설정에는 프로필 이름·리전만 + 전용 최소 권한 프로필 README 안내"를 적는다. 가장 안전하고 기존 `secret-guard.ts`가 일부를 강제한다.
   - B. Forbidden 없이 Deployment 절의 팀 관행으로만 적는다. 규칙은 가볍지만 에이전트가 어기지 않도록 막는 힘이 약하다.
   - C. 이번 인텐트의 요구사항으로만 두고 팀 문서에는 적지 않는다. 다음 바깥 연동 때 다시 정해야 한다.
   - X. Other (please specify)

5. **"자동 시험과 CI는 바깥 모델을 부르지 않는다"를 영구 규칙으로 두고 도구로 강제할까요?**
   - 근거가 가리키는 답: A. 지금 CI에는 비밀 값이 없고(`ci.yml` `permissions: contents: read`), 단위 서버 코드는 린트로 `fetch`가 막혀 있다. 그래서 같은 방식(린트 경계 + CI에 자격 증명 없음)으로 강제하면 새 장치 없이 지킬 수 있다. 이 규칙이 깨지면 시험마다 비용이 나고 결과가 흔들린다.
   - A. 후보 C3를 Testing Posture 팀 규칙으로 올린다. 바깥 클라이언트는 전용 모듈 한 곳에서만 가져오도록 `eslint.config.js` 경계로 막고, 시험은 가짜 클라이언트만 쓴다. GitHub Actions에는 AWS 자격 증명을 두지 않는다. 도구가 강제하므로 사람이 기억할 필요가 없다.
   - B. A와 같되 project.md Forbidden(`NEVER`)으로도 올린다. 더 강하지만, 린트가 이미 막는 것을 규칙으로 또 적는 셈이다(org.md "린터가 다루는 것은 따로 제안하지 않는다").
   - C. 이번 인텐트의 제약으로만 둔다. 지금은 충분하지만, 다음 바깥 연동 때 다시 정한다.
   - X. Other (please specify)

6. **바깥으로 보내는 데이터의 원칙 — 이번 요구사항으로만 둘까요, 영구 규칙으로 올릴까요?**
   - 근거가 가리키는 답: B. 원문 금지·로그 원칙(후보 C4·C5)은 이 앱의 핵심 약속(읽기 전용, 127.0.0.1, 실제 사내 기록 보호)과 같은 줄에 있다. 그러나 가명 기본값·동의 화면 같은 세부는 Functional Design의 열린 질문(Bedrock 참고 자료 3장 3)이라 아직 굳히기 이르다. 그래서 큰 원칙만 올리고 세부는 요구사항에 두는 쪽이 균형이 맞다.
   - A. 후보 C4·C5와 "기본 꺼짐·동의 화면·가명 기본"까지 모두 project.md Forbidden/Mandated로 올린다. 가장 강하지만, 설계에서 바뀔 수 있는 세부까지 굳는다.
   - B. 후보 C4(원문 금지)·C5(로그에 원문 금지)만 project.md Forbidden으로 올린다. 기본 꺼짐·동의·가명은 이번 요구사항에서 다룬다.
   - C. 모두 이번 인텐트의 요구사항으로만 둔다. 직전 Q7의 선례("이번 인텐트 제약은 요구사항에서")와 같다.
   - X. Other (please specify)

7. **스타일 토큰과 정적 시험 — 인텐트가 끝난 뒤 팀 Code Style 규칙으로 둘까요?**
   - 근거가 가리키는 답: A. 직전 인텐트에서 의미 색 시험(AC9.1.1)과 진입 금지 문자열 검사가 생긴 뒤, 같은 실수가 다시 들어오지 않았다. 스타일 값도 "토큰 파일에서만, 시험이 막음"으로 두면 다음 화면 작업이 같은 규격을 저절로 따른다. 시험이 강제하므로 린트로 강제되는 지금의 경계 규칙과 같은 성격이다.
   - A. Code Style 절에 "색·글자 크기·간격 값은 토큰 파일(`semantic-colors.css`·`theme-values.ts`·새 토큰 파일)에서만 온다. 정적 시험과 대비 시험(4.5:1/3:1, 라이트·다크)이 이를 강제하고, 허용 목록을 늘리려면 요청자 승인이 필요하다"를 더한다.
   - B. A와 같되 허용 목록 규칙은 빼고 "토큰에서만"만 적는다. 가볍지만, 예외가 슬그머니 늘어날 수 있다.
   - C. 팀 규칙으로 두지 않고 이번 인텐트의 시험으로만 남긴다. 시험은 남으니 실제 보호는 비슷하지만, 에이전트가 설계 단계에서 미리 알지 못한다.
   - X. Other (please specify)

8. **진입 묶음 몫 — CI 숫자 기준을 팀 규칙으로 둘까요?**
   - 근거가 가리키는 답: A. 직전 인텐트에서 로컬 Node 26이 한도 안이라고 쟀는데 CI(Node 22·24)가 빨개졌다(`92eb913`). 지금 CI 여유는 778B뿐이다. 묶음 예산 방식 자체를 바꾸는 일은 코드 리뷰 3장(범위 밖)이라, 이번에는 재는 기준만 정하는 것이 맞다.
   - A. Testing Posture에 "단위 몫은 CI 숫자로 정한다. 로컬 Node 26 숫자에는 약 600B를 더해 판단하고, 여유가 1,000B보다 작으면 커밋 전에 Node 22나 24로 `node scripts/check-bundle.mjs`를 한 번 더 돌린다"를 둔다. 실패를 미리 막고, 늘 Node를 바꿀 필요는 없다.
   - B. 로컬 `npm run verify`도 늘 Node 24로 돌린다(`.nvmrc` 같은 장치). 숫자가 CI와 같아지지만 개발 환경을 바꿔야 한다.
   - C. 빌드 안내의 메모로만 둔다. 지금 그대로지만, 같은 CI 실패가 다시 날 수 있다.
   - X. Other (please specify)

9. **브리핑 흐름을 얇게 먼저 이어 볼까요?** (걷는 뼈대 = 처음부터 끝까지 한 번은 실제로 돌아가는 가장 얇은 버전을 먼저 만들어 부품들이 이어지는지 증명하는 방식)
   - 근거가 가리키는 답: A. 범위 `classic`은 뼈대 절차(체크포인트)를 쓰지 않고, team.md도 기존 앱 수정에는 뼈대를 만들지 않는다고 정했다. 하지만 브리핑은 이 앱 안에서 처음 생기는 흐름이다(특이점 → 사실 묶음 → 모델 → 근거 대조 → 화면). 순서만 정하면 절차 없이 이어짐을 일찍 확인할 수 있다. 인텐트 설명도 이미 "Must 1을 Must 3보다 먼저"라고 적었다.
   - A. 뼈대 절차는 쓰지 않는다. 전달 계획에서 브리핑 쪽 첫 단위가 가짜 클라이언트로 흐름 전체를 얇게 한 번 잇게 하고, 그 뒤 단위들이 살을 붙인다. 확인은 단위마다 `npm run verify`다. team.md 규칙을 바꾸지 않는다.
   - B. 특별한 순서 없이 인텐트 설명의 우선순위(Must 5 → 6, Must 1 → 3)만 따른다. 가장 단순하지만 흐름이 이어지는지는 늦게 안다.
   - C. 이번 인텐트만 뼈대 절차를 켠다(검증 명령 + 체크포인트 승인). 가장 확실하지만 범위 `classic`의 기본과 다르고 절차가 늘어난다.
   - X. Other (please specify)

10. **코드 리뷰 3장(팀 관행 변경)은 이번에 그대로 둘까요?**
    - 근거가 가리키는 답: A. 인텐트 설명이 "팀 관행을 바꾸는 일이라 별도 refactor 인텐트의 Practices Discovery부터"라고 이미 정했다. 지금 관행을 그대로 쓰면 이번 새 단위도 기존 단위들과 같은 모양이 되어, 나중에 refactor 인텐트가 한 번에 옮기기 쉽다.
    - A. 이번 Practices Discovery는 지금 관행을 그대로 확정한다. 새 코드는 `u<n>-<이름>` 단위 폴더, 손으로 늘리는 `PATH_TARGETS`·지연 청크 목록, `eslint.config.js` 블록 경계를 따른다. 3장은 끝날 때 deferred-backlog에 남긴다.
    - B. A와 같되, 새로 만드는 브리핑·특이점 코드만은 기능 이름 폴더로 시작한다. 나중에 옮길 것이 줄지만, 이번 인텐트 안에서 관행이 둘로 갈린다.
    - X. Other (please specify)

11. **스타일 가이드 6장의 화면 캡처 파일을 저장소에 넣을까요?**
    - 근거가 가리키는 답: B. 캡처는 17개 화면 × 라이트·다크 + 세 화면 × 두 폭이라 전/후 합쳐 약 80장이다. 샘플 모드만 찍으므로 Forbidden 규칙에는 걸리지 않는다. 그러나 이미지가 git 이력에 영구히 남아 저장소가 커진다. 기록은 표(화면·폭·테마·파일 해시)로 충분히 추적할 수 있다.
    - A. 캡처 PNG를 Build and Test 기록 폴더에 커밋한다. 리뷰가 가장 쉽지만 저장소가 커진다.
    - B. 캡처는 저장소 밖(무시되는 폴더, 예: `test-results/`)에 두고, Build and Test 기록에는 표와 파일 이름·해시만 남긴다. 저장소가 커지지 않지만, 이미지를 다시 보려면 같은 명령으로 다시 찍어야 한다.
    - C. 대표 화면 몇 장(예: 대시보드·인텐트 상세·비용 × 라이트·다크)만 커밋하고 나머지는 B처럼 둔다. 중간안이다.
    - X. Other (please specify)

## 6. 인터뷰 결정 (2026-11-12, 요청자)

요청자가 `practices-discovery-questions.md`의 11문항에 모두 답했다. 아래 표에 문항마다 답, 반영한 곳, 추천과 달라진 점을 적었다. 추천과 다른 답은 Q3·Q4·Q6·Q11 넷이다. 그중 질문 파일에서 추천을 표시한 Q3·Q4는 그 추천과 다르고, Q6·Q11은 이 문서 초안 때의 근거 추천(B)과 같다.

| 문항 | 답 | 반영 | 메모 |
|---|---|---|---|
| Q1 실행 의존 조건 | A | team-practices Code Style "실행 의존은 허락한 것만" | 버전 고정(B)은 고르지 않았다. 지금처럼 `^` 관행을 유지한다 |
| Q2 audit 기준 | A | Code Style "막는 기준은 high 이상 0건 그대로" | moderate 이하는 NFR Design·Build and Test 기록에 개수·이름을 남긴다 |
| Q3 실제 호출 1회 | **B** | Testing Posture의 4단계 절차 | 추천(A, 샘플 사실 묶음)과 다르다. 요청자가 고른 **실제 데이터 사실 묶음**을 가명 처리 기본값 그대로(실명·이메일 없음) 쓴다. 선택지 문구가 요구했던 "회사 데이터를 바깥에 보내도 되는지 먼저 확인"을 호출 전 첫 단계로 넣었다. 기록에는 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다. 응답 원문·사실 묶음·자격 증명은 저장소에 넣지 않는다(project.md Forbidden) |
| Q4 자격 증명·프로필 | **B** | Deployment "AWS 자격 증명과 프로필" | 추천(A, Forbidden 승격)과 다르다. 팀 관행으로만 적었고 **새 Forbidden은 없다**. SDK 기본 체인, 설정에는 프로필 이름·리전만, README에 전용 최소 권한 프로필(`bedrock:InvokeModel`) 안내, 관리자 기본 프로필은 앱에 쓰지 않음 |
| Q5 시험·CI는 바깥 모델 금지 | A | Testing Posture 팀 규칙 + Code Style 경계 줄 | eslint 경계(클라이언트는 전용 모듈 한 곳에서만), 가짜 클라이언트, GitHub Actions에 AWS 자격 증명 없음 |
| Q6 바깥 전송 원칙 | B | discovered-rules `## Forbidden` 2줄 + Deployment | 기록 원문 전송 금지와 로그에 원문 금지만 강제 규칙으로 올렸다. 기본 꺼짐·동의 화면·가명은 이번 요구사항으로 다룬다 |
| Q7 스타일 토큰 | A | Code Style "색·글자 크기·간격 값은 토큰 파일에서만" | 허용 목록에 항목을 더하려면 요청자 승인이 필요하다 |
| Q8 묶음 몫 기준 | A | Testing Posture "진입 묶음 몫은 CI 숫자로" | 로컬 Node 26 숫자에 약 600B를 더하고, 여유가 1,000B 미만이면 Node 22/24로 한 번 더 잰다 |
| Q9 브리핑 흐름 먼저 잇기 | A | Walking Skeleton 넷째 줄 | 뼈대 절차는 없다. 첫 브리핑 단위가 가짜 클라이언트로 흐름 전체를 얇게 잇는다. `skeleton: off` 규칙은 그대로다 |
| Q10 코드 리뷰 3장 | A | Way of Working 마지막 줄 | 지금 관행을 그대로 쓴다. 3장은 끝날 때 deferred-backlog로 보낸다 |
| Q11 화면 캡처 | B | Testing Posture "스타일 가이드 6장의 검증" | 캡처는 git이 무시하는 폴더(예: `test-results/`)에 두고, 기록에는 표와 파일 이름·해시만 남긴다 |

### 남은 불확실성

- **Q3 전제 조건 미충족 가능성**: 회사 데이터를 Bedrock으로 보내도 되는지는 아직 확인되지 않았다(Bedrock 참고 자료 3장 3). 확인되지 않으면 절차상 실제 데이터로 부를 수 없다. 그때 샘플 사실 묶음으로 대신할지, 수동 확인을 미룰지는 이번 답에 들어 있지 않다. Build and Test 전에 요청자에게 다시 물어야 한다.
- **Q3 기록 위치**: 사실 묶음과 응답은 저장소에 남기지 않는다. 그러나 확인하는 동안 그것을 화면이나 임시 파일 어디에 둘지(앱 데이터 폴더의 브리핑 캐시인지 등)는 NFR Design에서 정한다.
- **Q4와 Forbidden의 경계**: 관리자 프로필 사용 금지는 강제 규칙이 아니므로 도구가 막지 않는다. 앱 설정이 프로필 이름만 받으니, 어떤 프로필을 쓸지는 사용자 몫으로 남는다. README 안내가 유일한 장치다.
- **Q11 캡처 폴더**: `test-results/`는 Playwright가 실행마다 지울 수 있다. 캡처를 찍은 뒤 해시를 기록할 때까지 보존되는지는 Build and Test에서 확인한다. 필요하면 git이 무시하는 다른 폴더를 쓴다.
- **Q5 경계 대상**: 어느 클라이언트 패키지를 막을지는 NFR Design에서 의존을 고른 뒤에 정해진다(후보 둘, Q1).

## Assumptions & Open Questions

- [assumption] 커버리지·시험·빌드는 이 단계에서 돌리지 않았다. 숫자는 설정 파일과 직전 Build and Test 기록에서 읽었다. 그 기록 뒤의 커밋은 기록·태그뿐이고 소스 변경이 없어(`6efaec8`은 기록 커밋) 지금 값으로 본다. 코드 리뷰 1장의 "2,201개 통과(2개 건너뜀)"는 다른 사본에서 잰 값이라 Build and Test의 2,203개와 다르다. 기준선에는 Build and Test 값을 썼다.
- [assumption] 진입 CI 숫자 708,832B는 `92eb913` 실행(42933897291)의 값이다. `6efaec8`은 기록만 바꾼 커밋이라 진입 파일이 같다고 보고 같은 값을 썼다.
- [assumption] `~/.aws/config`는 프로필 **이름**만 읽었다. 키·계정 값은 열지 않았다. AWS 명령도 돌리지 않았다.
- [assumption] axe 기준(등급 무관 0건)은 team.md가 이미 "더 느슨한 기준은 최소 조건으로 읽는다"고 정했으므로 인터뷰에서 다시 묻지 않는다.
- 리드 통합 단계에서 인터뷰 Q1~Q11의 답을 반영했다. `team-practices.md`의 **[질문 필요]** 표시는 모두 확정 문장으로 바꿨다. `discovered-rules.md`에서는 후보 C1~C6마다 결정 결과를 적고, Q6 B의 두 줄만 `## Forbidden`에 더했다. 남은 불확실성은 6절 "남은 불확실성"에 있다.
