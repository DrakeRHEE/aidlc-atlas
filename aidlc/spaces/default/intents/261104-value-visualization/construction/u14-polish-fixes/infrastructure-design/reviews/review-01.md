## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/infrastructure-design/cicd-pipeline.md > 2절 verify 안 검사 표 | 표에 NFR8.51(새 문구 ko·en 키 짝, 보이는 시각 글자의 앱 언어·브라우저 시간대), NFR7.52(topBarOrder·titleKey 없을 때 기본 동작 단위 시험), NFR2.55(진행률 경로 로그에 key 값이 없음)를 확인하는 검사 행이 없다. traceability.json은 NFR8.51을 "verify 안 검사 표"로, NFR2.55를 monitoring-design.md의 서술 줄로, NFR7.52를 infrastructure-specification.md의 연결 설명으로 OK 처리했다. 그 서술들은 시험이 아니어서 verify가 이 세 요구를 지키는지 알 수 없다. | 표에 세 행을 더한다. 문구 키 짝·형식 시험(NFR8.51), 등록 기본값 단위 시험(NFR7.52), 경로 시험에서 로그 줄에 key가 없음을 단언(NFR2.55). traceability.json의 target도 그 행으로 고친다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/infrastructure-design/traceability.json > NFR4.51, NFR10.52, NFR11.52 | 이 셋은 verify 검사가 아니라 서술이나 코드 리뷰로 OK 처리됐다. NFR4.51(실제 사내 데이터 금지)은 요구사항 쪽에서도 "코드 리뷰, 지난 저장소 검사"가 근거다. 새 실행 의존 0개(NFR10.52)를 잡는 자동 검사도 없다. | 의존 0개는 코드 요약에서 package.json·package-lock.json diff가 비어 있음을 확인하는 단계로 적는다. 나머지 둘은 "검사 없음, 코드 리뷰 근거"라고 target에 밝힌다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/infrastructure-design/infrastructure-specification.md > 바뀌는 파일 | 목록이 "빌드·연결 쪽"으로 한정돼 있지만 새로 생기는 파일은 일부만 적었다. `directory/progress.ts`, `title.ts`, `list-model.ts`, `visual/*`, `tests/u14-polish-fixes/**`, `tests/e2e/polish.spec.ts`는 목록 밖이다. `register.ts`는 바뀌지 않는다고 확인했다(routes.ts가 `u3Routes`를 거쳐 등록). 다만 `vitest.config.ts`에서 tests/u14 include를 서버·웹 두 프로젝트에 모두 더해야 하는지는 적혀 있지 않다. 지금 U13 include는 서버·웹 두 곳이고 `.tsx`용 include도 따로 있다. | 새 파일은 NFR11.52 경로로 갈음한다고 한 줄 밝히고, vitest include를 서버·웹(.ts와 .tsx) 어디에 더하는지 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/infrastructure-design/infrastructure-specification.md > 바뀌는 파일 (vite.config.ts·check-bundle.mjs 그대로) | 주장은 맞다. `assetsInlineLimit: 0`이라 작은 SVG도 data URI로 들어가지 않고 `assets/`에 해시 이름으로 나간다. 진입 묶음 합계는 매니페스트의 JS·CSS만 세므로 파비콘은 들어가지 않는다. `fastifyStatic`의 `setHeaders`는 index.html 외 모두 1년 불변이라 해시 파일에 맞다. 다만 `href="./favicon.svg"`가 실제 해시 링크로 바뀐다는 확인은 빌드 시험 하나에만 달렸다. | 시험이 빌드된 `dist/web/index.html`에서 `assets/favicon-<hash>.svg` 링크와 파일 존재를 둘 다 단언하게 한다. 해시가 붙지 않으면 코드 생성에서 vite.config.ts를 건드리지 않고 링크 경로부터 고친다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/infrastructure-design/cicd-pipeline.md > 2절 순서·규모 시험 | 규모 시험(beforeAll 180초)과 `polish.spec.ts`가 verify를 길게 한다. 최근 U11에서 e2e 한 시험이 CI Node 22에서 30초 시간 초과를 낸 적이 있다(3579e3e). "CI는 시간 한도 두 배"는 있지만, `polish.spec.ts`의 axe 라이트·다크를 한 시험에 묶으면 같은 문제가 되풀이된다. 진입 묶음 여유도 약 1.6KB뿐이다(709,610 − 703,016 − 5,000). | `polish.spec.ts`는 라이트·다크를 테마별 시험으로 나눈다고 명시한다. 묶음 증가가 5,000B를 넘으면 쓸 순서(툴팁·필터 지연 로드 → 문구 등록 이동)는 이미 있으므로 그대로 둔다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 파일 대조 (ci.yml, package.json, vite.config.ts, check-bundle.mjs, app.ts, register.ts, routes.ts) | ci.yml과 package.json의 verify 순서(lint, typecheck, demo:audit:check, test, test:e2e, check:bundle)는 문서와 일치한다. ENTRY_GZIP_LIMIT은 678,890+30,720=709,610으로 문서와 같다. 서버 바인딩과 CSP(`img-src 'self' data:`)는 그대로다. | 새 인프라·비밀·권한·CI 변경은 없다. 기존 한도를 낮추거나 우회하는 내용도 없다. |

### Summary

새 인프라와 비밀 값이 없고, `main.ts`·`ci.yml`·`vite.config.ts`·`check-bundle.mjs`가 그대로라는 주장과 되돌리기(U13 커밋 체크아웃, 저장 형식 변화 없음)는 코드와 맞는다. 다만 NFR8.51·NFR7.52·NFR2.55를 확인하는 verify 검사가 CI/CD 표에 빠져 있다. 이는 Major 1건이고 나머지는 Minor이므로 READY다. 승인 전에 표를 보완하면 좋다.
