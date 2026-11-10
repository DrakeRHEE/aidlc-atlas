# Practices Discovery 근거

> 인텐트 `261109-value-metrics`(기존 프로젝트, 저장소 하나 `aidlc-atlas`). **확인·차분 갱신 실행**이다: 기준선은 `aidlc/spaces/default/memory/team.md`의 확정 내용과 `project.md`의 Forbidden 규칙 하나, 그리고 직전 인텐트 `261107-screen-plugins`의 같은 단계 산출물. 리드(pipeline-deploy) 혼자 수행했고 면담은 없다(두 인텐트째 같은 실천, 바꾸자는 요청 없음). 기준 커밋 `431132612904fb096babcba007cd110281d1d578`(2026-11-09). 코드·설정·team.md는 수정하지 않았다 — 읽기만 했다.

## 1. 살펴본 것 (실천별 근거)

| 근거 | 본 내용 → 뒷받침하는 실천 |
|---|---|
| `git log --oneline`, `git branch -a`, `git tag`, `git ls-remote --tags origin` | 브랜치는 `main`·`origin/main`뿐, 병합 커밋 없음 → 트렁크 기반·main 직커밋. 태그 `v0.1.0`(`c7ae2cc`)·`v0.2.0`(`8686497`)·**`v0.3.0`(`4311326` = 지금 HEAD)** 로컬·원격 일치 → 인텐트마다 부 번호 하나, 다음은 `v0.4.0` |
| `gh run list`(최근 6회) | HEAD `4311326` **성공**, `fcf8c1f` 취소(다음 푸시로 대체), `47a4d10`(u21) **실패** → `fcf8c1f`("CI fixes: ...")가 고침 → fix-forward와 "고치는 커밋은 따로, 드러나는 이름으로"가 지켜짐. `v0.3.0`은 CI 통과 커밋에 붙음(태그 규칙 준수) |
| `.github/workflows/ci.yml` 2~3행 주석, `on.push.branches: [main]`, `matrix.node: [22, 24]`, `npm run verify`, 별도 `npm run audit` 작업 | 푸시 뒤 같은 verify를 Node 22·24로 재실행 + `npm audit`(high 이상). 배포 작업 없음 → 로컬 실행만, 운영 단계 없음 |
| `package.json` 11~23행 | `verify` = lint → typecheck → `demo:audit:check` → `test`(커버리지) → `test:e2e` → `check:bundle`; `start` = build + serve; `audit` = `npm audit --audit-level=high` → 두 겹 검사 구성 그대로 |
| `vitest.config.ts` | `thresholds: { lines: 80, ...pathTargets(...) }`(284행), `PATH_TARGETS` 항목 **32개**(각 `lines: 95`, 소유 단위 목록 포함, 119~126행), `projects`에 `server`·`perf`·`git`·`memory`·`web`, **perf는 시간 시험 4파일 + `fileParallelism: false` + `groupOrder: 1`**(198~211행) |
| `playwright.config.ts` | chromium 하나, `workers: 1`, `retries: 0`, CI에서 `forbidOnly`, 실제 빌드를 `127.0.0.1:${E2E_PORT}`에 `ATLAS_DEMO_SELF=off`로 띄움 → 127.0.0.1 바인딩·실제 경로 검사 |
| `tests/e2e/helpers/` | `problems.ts`(U21이 U14의 파일-내부 감시를 공용으로 올림 — `watchProblems`: 콘솔 오류·페이지 오류·4xx/5xx, `watchWarnings`: 기록만), `navigation.ts`(`ensureNavigationOpen`), `axe.ts`, `csp.ts`, `settings.ts`. `test.use({ channel: 'chromium' })`은 `tests/e2e/u14-polish-fixes/polish.spec.ts` 94행과 `tests/e2e/u21-polish-spread/spread-polish.spec.ts` 36행 |
| `eslint.config.js` | 경계 `message:` **34개**(grep으로 세어 확인). 네 경계 폴더: `record-reader`(144행 `group`, 66·68행 메시지), `time-rules`(170~171행), `u5-cost/ledger`(242행 시계 금지, 629행 files), `u6-governance/rules` + `adoption`(666행 files) |
| `scripts/check-bundle.mjs` | `ENTRY_GZIP_LIMIT` = 678,890 + 30,720 = 709,610B(36행), 청크 한도 150KiB·10,905B·30,720B·61,440B·4,096B(26·222~255행) |
| `.prettierrc` | `singleQuote`·`trailingComma: all`·`printWidth: 100`·`semi: true` |
| 직전 인텐트 Build and Test 기록 `aidlc/spaces/default/intents/261107-screen-plugins/construction/build-and-test/test-results.md` | **시험 306파일 1,787개 통과, 줄 96.74%, 경로별 95% 32곳 전부 통과; e2e 133개 통과(axe 등급 무관 0건 라이트·다크, 콘솔·페이지 오류·4xx/5xx 0건); 진입 703,390B/709,610B(여유 6,220B)**. 기록 커밋 = 지금 HEAD |
| 코드 지식 기반(2026-11-09 차분 갱신, `codekb/aidlc-atlas/`) | `code-quality-assessment.md` "경계 34개 메시지"(26행), `reverse-engineering-timestamp.md`가 같은 커밋 `4311326` 기준임을 확인 |
| 시험 파일 수 집계(`find`) | `*.test.ts(x)` **306개**, 끝-끝 명세 `*.spec.ts` **21개**(u1~u21 폴더별 1~2개) — 기준선의 "257개·14개"는 직전 인텐트 이전 숫자 |
| 인텐트 설명 `project-description.json` + 참고 자료 두 건(`knowledge/documents/intent-briefs/2026-11-09-*.md`) | "기존 지표의 의미·계산 규칙·API 응답 모양은 바꾸지 않는다 — 파생 지표는 새 필드·새 API로만", 기준선 설정·보증 카드·리드 문장 등 → 이번 인텐트 제약은 요구사항에서 다룸(승격 아님) |

## 2. 강제 규칙의 근거

- 1절의 `eslint.config.js`·`vitest.config.ts`·`scripts/check-bundle.mjs`·`ci.yml`·`package.json`·`.prettierrc` 행 번호가 `discovered-rules.md` 1절 표의 근거다.
- Forbidden "실제 사내 데이터 커밋 금지"는 첫 인텐트의 Q10에서 요청자가 말했고 2026-10-31에 확정됐다(project.md `## Forbidden`에 있음). 글자 그대로 다시 적었다.
- Mandated는 사람이 말한 새 강제 조건이 없어 `None.`이다(project.md도 `None. (affirmed 2026-10-31)`).

## 3. 실천이 지켜졌음을 보여주는 최근 사례 (U15~U21 + CI fix-forward)

1. **작업 단위 커밋 + 태그 규칙**: `a2df356`(u16) → `3f56501`(u20) → `eb2fa48`(u17) → `47a4d10`(u21)처럼 단위 이름으로 시작하는 커밋이 하나씩 쌓였고, 직전 인텐트가 끝난 HEAD `4311326`의 CI가 통과하자 거기에 `v0.3.0`이 붙었다(로컬·원격 확인). — Way of Working, Deployment 태그 규칙.
2. **fix-forward와 고치는 커밋의 이름**: u21 커밋 `47a4d10`의 CI가 실패하자, 별도 커밋 `fcf8c1f` "CI fixes: keep the dashboard hero cards wide enough ... (procedure-only, same assertions)"로 고쳤다 — 무엇을 왜 고쳤는지 이름에 드러나고, **단언 수는 그대로**라고 커밋 본문이 밝힌다. — Way of Working CI-fix 줄, Testing Posture Q5.
3. **제한 값을 올리지 않고 측정을 안정화**: U16 커밋(`a2df356`)이 "perf group now runs its timing files one at a time so every limit holds as written"이라고 적고 `vitest.config.ts`에 `fileParallelism: false` 주석("The limits are unchanged")을 남겼다. — Testing Posture 시간 시험 줄.
4. **단언 수 유지 + 이유를 코드 요약에**: U17·U20·U21 커밋 메시지가 한결같이 "earlier expectations moved value-only / value/procedure-only (assertion counts kept, reasons in code-summary)"를 적는다. — Testing Posture Q5·직전 Q3.

## 4. 기준선(team.md)에서 달라진 곳 — 이번 확인으로 갱신해야 할 값

| 절 | team.md의 낡은 값 | 2026-11-09 확인 값 | 근거 |
|---|---|---|---|
| Testing Posture | 경로별 95% "지금 22곳" | **32곳** | `vitest.config.ts` |
| Testing Posture | 시험 파일 257개, 끝-끝 명세 14개 | **시험 306파일 1,787개, e2e 133개(명세 21파일)** | find 집계 + Build and Test 기록 |
| Testing Posture | (없음) | perf 그룹 분리(`fileParallelism: false`, 4파일), 공용 e2e 헬퍼 `tests/e2e/helpers/{problems,navigation}.ts`, `channel: 'chromium'` 콘솔 감시, 진입 묶음 703,390B/709,610B | 1절 |
| Deployment | "이번 인텐트의 시연 태그는 `v0.3.0`" | `v0.3.0`은 `4311326`에 붙음(완료) → **이번 인텐트 태그는 `v0.4.0`** | git tag / ls-remote |
| Code Style | (경계 개수 없음; 직전 산출물은 33개) | 경계 메시지 **34개**(U18 +1) | `eslint.config.js`, codekb |

그 밖의 절(Way of Working, Walking Skeleton, 방법론 test-after·Ordering, 127.0.0.1, 데모 데이터 규칙, Prettier·ESLint 구성)은 **변화 없음 — 확인만**. team.md 갱신은 이 단계가 아니라 확정 게이트 뒤 규칙대로 한다.

## Assumptions & Open Questions

- [assumption] 커버리지·시험·빌드는 이번 단계에서 실행하지 않았다. 수치는 설정 파일과 직전 Build and Test 기록(HEAD와 같은 커밋)에서 읽었다 — 그 뒤 소스 변경이 없어 지금 값으로 본다.
- [assumption] `fcf8c1f`의 CI 실행이 `cancelled`인 것은 19분 뒤의 다음 푸시(`4311326`)가 대체했기 때문으로 읽었고, 최종 HEAD가 성공했으므로 fix-forward는 완결로 본다.
- 끝-끝 "133개"는 시험 개수(Build and Test 기록), "21개"는 명세 파일 수(find)다 — 기준선의 "14개"는 파일 수였으므로 갱신 시 두 숫자를 구분해 적어야 한다.
