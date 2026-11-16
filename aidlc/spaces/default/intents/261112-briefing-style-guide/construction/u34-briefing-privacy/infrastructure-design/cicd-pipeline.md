# 전달 파이프라인 — U34 u34-briefing-privacy

> 입력:
> - 이 단위의 NFR 설계(`construction/u34-briefing-privacy/nfr-design/` 아래)
>   - `performance-design.md` — perf 항목 셋, 진입 기대 0B·판정선 +60B
>   - `security-design.md` — 7절 시험 표와 데모 세계 틀
>   - `logical-components.md` — 4절 시험 배치, PATH_TARGETS 72 → 73, `BRIEFING_PURE_FILES` 다섯 → 여섯
> - `inception/domain-design/components.md`
> - `construction/u34-briefing-privacy/functional-design/functional-spec.md`
> - `inception/contract-design/contract-summary.md`
> - 지금 설정
>   - `.github/workflows/ci.yml`: verify·e2e 두 작업, Node 22·24, 각 45분 제한, npm audit
>   - `playwright.config.ts`: `workers: 1`
>   - `vitest.config.ts`: perf 프로젝트 10파일이 됨
> - CI 기준: U41 실행 43852712226
>   - verify: Node 22 21분 42초(Vitest Duration 1,141.2초), Node 24 15분 2초
>   - e2e: Node 22 19분 43초(225개 18.4분), Node 24 15분 27초
>   - 모두 통과
>
> CI 설정 파일은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다. 여섯 가지(`lint`·`typecheck`·`demo:audit:check`·`test`·`test:e2e`·`check:bundle`)가 들어 있다.
2. 진입과 청크를 다시 잰다. 명령은 `npx -y node@22 scripts/check-bundle.mjs`와 `npx -y node@24 scripts/check-bundle.mjs`다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만든다. 두 커밋을 **한 번에** `origin`에 푸시한다(`cancel-in-progress`).
4. GitHub Actions 다섯 작업(verify 둘, e2e 둘, 의존 검사)이 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 고치기 전, 바뀌지 않은 트리에서 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22·24) | 아래 다섯 숫자를 적는다(U41 뒤, `55077dd`). U33 단독 커버리지(`fact-pack.ts` 줄 100%)도 잰다 | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 러너 등록 | `vitest.config.ts` | 아래 두 가지를 하고, 각각 실제로 잡히는지 확인한다 | 고친다 |
| 린트·형식 | `npm run lint` | 경계 메시지 52 그대로(`eslint.config.js`의 `message:` 개수, NFR11.341). U33 경계 시험(`lint-boundaries.test.ts`)이 녹색이다. U33 시험은 순수 파일 다섯 개를 이름으로 박아 두어, `privacy.ts`를 `BRIEFING_PURE_FILES`에 더해도 그 시험만으로는 잴 수 없다. 그래서 U34 린트 시험 `tests/u34-briefing-privacy/server/lint-privacy.test.ts`를 더한다(검토 Major 2). 이 시험은 `privacy.ts` 자리에서 시계·`performance`·파일 시스템 가져오기·`new RegExp`가 린트 오류가 되는지 U33 방식으로 확인한다 | 고친다 |
| 타입 | `npm run typecheck` | 계약의 선택 필드, 구조 타입 사람 문, `Draft`의 조각 목록 | 고친다 |
| 샘플 기록 | `npm run demo:audit:check` | 그대로(데모 기록을 바꾸지 않음) | 고친다 |
| 시험+커버리지 | `npm test` | 아래 다섯 가지 | 기준을 낮추지 않는다 |
| perf | `npm test` 안의 perf 프로젝트(10파일) | U34 항목 셋(NFR1.341·1.342·1.343)과 U33 perf 그대로 녹색. 중앙값, ×2 여유 | 한도를 올리지 않는다. 40ms가 안 되면 열쇠를 세 글자로 늘리고, 그래도 안 되면 묻는다 |
| e2e | `npm run test:e2e` | 새 명세 없음(225개 그대로). U33 브리핑 카드 e2e 녹색 | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22·24 | 진입 ≤ 709,610B(도구 판정), 판정선은 기준선 + 60B(기대 0B), `briefing` ≤ 16,384B | 넘으면 원인을 적고 진입 코드 변경을 되돌린다 |
| CI | GitHub Actions | 다섯 작업 녹색, 각 45분 안. 새 Vitest 파일의 CI 시간 합이 verify를 1분 넘게 늘리지 않음 | `CI fixes:` 커밋. 작업 하나가 38분을 넘으면 다음 단위 전에 요청자에게 묻는다 |

**기준선에서 적는 숫자(U41 뒤, `55077dd`):**
- 시험 수 3,124, 줄 커버리지 97.18%
- e2e 225
- 진입 Node 22·24 704,755B
- 경계 메시지 52, PATH_TARGETS 72

**러너 등록에서 하는 것:**
- server 프로젝트 `include`에 `tests/u34-briefing-privacy/server/**/*.test.ts`를 더한다. `exclude`에는 `tests/u34-briefing-privacy/server/perf/**`를 더한다.
- perf 프로젝트 `include`에 `tests/u34-briefing-privacy/server/perf/**`를 더하고, web 프로젝트 `include`에 `tests/u34-briefing-privacy/web/**/*.test.tsx`를 더한다.
- 개수 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`)을 고친다. 그 시험에는 perf 개수 단언이 없다. 고칠 곳은 제목, `toHaveLength(72)` → 73, 머리말 주석이다(검토 Minor). U34 한정 실행 시험도 더한다(U40·U41 방식).

**시험+커버리지에서 확인하는 것:**
- 새 시험(logical-components.md 4절)
- U33 시험의 기대값 이동(판 값·해시·사실 수, 단언 수 유지, NFR5.341)
- 줄 80%
- `privacy.ts` 95%(`npx vitest run --coverage tests/u34-briefing-privacy`)
- `fact-pack.ts`는 U33 단독 실행(`npx vitest run --coverage tests/u33-briefing-thread`)에서 95% 이상이다. 덮이지 않는 새 줄은 5개 이하다. 이 숫자는 도구가 판정하지 않으므로 사람이 읽는다. 읽는 곳은 커버리지 글 보고서의 `fact-pack.ts` 줄 `Uncovered Line #s` 열이다. 기준선은 미덮임 0줄(지금 줄 100%)이고, 코드 요약에 전/후 줄 번호를 적는다(검토 Minor).

**CI 판정:** 판정은 푸시 뒤 CI에서 새 시험 파일들의 시간 합으로 한다. 시간 합은 Vitest 출력의 파일별 시간에서 읽는다. 병렬로 도는 파일들이라 이 합은 작업 시간이 늘어난 양의 상한이다(검토 Minor). 작업 전체 시간은 판정에 쓰지 않는다. 같은 코드에서도 크게 흔들리기 때문이다.

푸시 전 어림은 로컬 새 파일 시간 합 × 2.73이다. 2.73은 이 인텐트에서 잰 CI/로컬 시간 비다(U39·U40 기록, 팀 관행의 같은 원칙). 이것이 60초를 넘으면 푸시 전에 시험을 줄인다. 예를 들어 데모 세계 틀을 한 파일 안에서 `beforeAll`로 한 번만 만든다. server 프로젝트는 파일마다 격리되므로 파일 사이에서는 함께 쓰지 않는다.

**임시 폴더 지우기:** 데모 세계 틀을 쓰는 시험 파일은 U2 도우미의 `cleanup()`을 `afterEach`나 `afterAll`에서 부른다(U33 시험 방식). 그래서 디스크 캐시 폴더가 남지 않는다.

**이 단위가 다루는 NFR 표기:** 아래 넷도 이 파이프라인의 단계가 확인한다(검토 Minor).
- NFR8.342 — 묶음 단계의 `briefing` 청크
- NFR9.343 — 시험 틀, 시험+커버리지 단계
- NFR1.346 — 가명표 LRU, 서비스 시험
- NFR1.347 — 사람 결정 세기, perf

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u34-briefing-privacy: …`, 기록 커밋은 `aidlc: 261112-briefing-style-guide U34 records — …`다.
- 작업 단위 커밋에는 코드·시험·설정(`vitest.config.ts`, `eslint.config.js`의 `BRIEFING_PURE_FILES`)이 든다. `vite.config.ts`와 `scripts/check-bundle.mjs`는 바뀌지 않을 것으로 본다. 바뀌면 함께 넣는다.
- 기록 커밋에 함께 넣는 것:
  - 이 단위의 기록 폴더 `construction/u34-briefing-privacy/`
  - `aidlc-state.md`, 감사 파일, 단계 일기(`construction/<stage>/memory.md`)
  - 이 단위가 바꾼 인셉션 문서
    - `inception/units-generation/unit-of-work.md`(U34 경계 변경 메모)
    - `inception/contract-design/contract-summary.md`(C50 `pseudonymsKept` 변경 메모)
  - `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`(CI 시간 행에 U41 푸시 시간, 이미 더함)
- U34 자신의 푸시 시간은 다음 단위 기록 커밋에서 더한다.
- 넣지 않는 것:
  - `.DS_Store`
  - `aidlc/.aidlc-subagent-inflight`
  - `.aidlc-scratch/`
  - `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(계정 정보가 있어, 요청자에게 묻기 전에는 커밋하지 않음)
  - `coverage/`·`test-results/`·`playwright-report/`는 이미 git이 무시한다.
- 커밋은 경로를 하나씩 지정해 만든다. 폴더 단위로 담는 것은 이 단위의 기록 폴더와 새 시험 폴더뿐이다. `git add -A`, `git add .`, `git commit -a`는 쓰지 않는다. `.DS_Store`가 `.gitignore`에 없기 때문이다(검토 Minor). 커밋 메시지는 `-m`으로 넘긴다. 대조는 세 가지다.
  1. 커밋마다 직전에, `git diff --cached --name-only`에 넣지 않는 넷이 없다.
  2. 두 커밋 뒤에, `git status --short`의 `??` 목록이 넣지 않는 넷뿐이다. 새 `src`·`tests` 파일이 담기기 전에는 이 대조가 맞지 않으므로 두 커밋 뒤에 한다.
  3. 두 커밋 뒤에, `git status --short`에 목록 밖 ` M` 줄이 없다.
- 되돌리기는 infrastructure-specification.md 4절을 따른다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명이 없다. 시험은 바깥 모델과 네트워크를 부르지 않는다. 데모 세계 틀의 디스크 캐시는 U2 시험 도우미의 임시 앱 데이터 폴더에 두고, 시험이 끝나면 지운다. 실제 사내 데이터는 시험 틀에 쓰지 않는다(project.md Forbidden).
