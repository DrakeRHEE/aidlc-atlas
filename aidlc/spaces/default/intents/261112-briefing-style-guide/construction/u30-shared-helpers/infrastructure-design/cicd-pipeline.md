# 전달 파이프라인 — U30 u30-shared-helpers

> 입력: `construction/u30-shared-helpers/nfr-design/security-design.md`·`logical-components.md`와 그 검토(R-01~R-06, `construction/nfr-design/memory.md`), `construction/u30-shared-helpers/functional-design/functional-spec.md`, `inception/domain-design/components.md`(ADR-009), `inception/contract-design/contract-summary.md`(C58), `inception/delivery-planning/bolt-plan.md`(Bolt 1), 지금 설정(`.github/workflows/ci.yml`, `package.json` scripts, `scripts/check-bundle.mjs`, `vitest.config.ts`), 확정 팀 관행(Way of Working, Testing Posture, Deployment).
>
> 종류가 library라 기반 시설 명세와 관측 설계는 없다. 이 단위는 새 배포 대상, 새 환경 변수, 새 비밀 값, 새 AWS 자원을 만들지 않는다. 이 문서는 지금의 파이프라인 위에서 이 단위를 어떻게 확인하고 반영하는지 정한다. CI 설정 파일(`.github/workflows/ci.yml`)은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다. 린트·형식 → 타입 검사 → 샘플 감사 기록 검사 → 시험+커버리지 → 끝-끝 → 묶음 크기 순서다.
2. Node 22로 묶음 크기를 한 번 더 잰다(아래 3절). 이 단위는 필수다.
3. `main`에 커밋한다. 작업 단위 커밋 하나와 기록 커밋 하나다(아래 4절).
4. `origin`(GitHub `DrakeRHEE/aidlc-atlas`)에 푸시한다.
5. GitHub Actions가 `verify`를 Node 22·24로 다시 돌린다. `npm audit --audit-level=high`도 따로 돌린다. 실패하면 다음 단위로 가기 전에 고친다(fix-forward).

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전, 바뀌지 않은 작업 트리에서 `npm test` 한 번 | 전체 시험 수·통과 수·줄 커버리지(지금 2,203개, 97%). 옮길 15개 파일(서버 9, 화면 6)의 기존 시험 파일마다 `expect(` 수 | 기준선이 녹색이 아니면 손대지 않고 요청자에게 알린다 |
| 린트·형식 | `npm run lint` | 새 헬퍼 세 파일과 옮긴 파일이 기존 경계·규칙을 지킨다. 경계 메시지는 41개 그대로다(새 메시지 없음 — 보안 설계 SC-5, 검토 R-03) | 고친 뒤 다시 |
| 타입 검사 | `npm run typecheck` | `RETRY` 표시와 `T \| typeof RETRY` 반환 타입이 세 tsconfig 모두에서 통과 | 고친 뒤 다시 |
| 샘플 기록 | `npm run demo:audit:check` | 바뀌지 않음(이 단위는 샘플 데이터를 건드리지 않는다) | — |
| 시험+커버리지 | `npm test` | 헬퍼 시험(보안 설계 3절, 논리 구성 요소 5절). `PATH_TARGETS` 48곳 → 51곳, 새 세 파일 95% 이상. 줄 커버리지 80% 이상. perf 프로젝트 6파일 그대로 통과 | 한도나 목표를 낮추지 않고 고친다 |
| 끝-끝 | `npm run test:e2e` | 비용 화면·보고 요약 탭의 지연 차트 자리, U4·U6 숫자 자리가 그대로 그려진다. 콘솔 오류 0건(`watchProblems`). 161개 그대로 통과 | 고친 뒤 다시 |
| 묶음 크기 | `npm run check:bundle` | 진입 709,610B 이하. cost-charts·report-charts가 하나씩이고 dynamicImports로만 닿는다(조건 (d)) | 논리 구성 요소 4절의 대응 순서 |
| Node 22 묶음 | `npx -y node@22 scripts/check-bundle.mjs` | CI와 같은 진입 숫자. 추정 여유가 약 830B라 1,000B보다 작으므로 필수다(검토 R-05). `node@22` 패키지는 npm 캐시에 Node 22 실행 파일만 받는다. 프로젝트 의존과 `package-lock.json`은 바뀌지 않는다 | 한도를 올리지 않는다. 논리 구성 요소 4절 대응 |
| CI | GitHub Actions `verify (Node 22)`·`verify (Node 24)`·`dependency check` | 세 작업 모두 녹색 | `CI fixes: ...` 커밋으로 고친다 |

## 3. 묶음 크기를 재는 방법

- 코드를 고치기 전에 `npm run build`를 하고, `node scripts/check-bundle.mjs`(로컬 Node 26)와 `npx -y node@22 scripts/check-bundle.mjs`로 진입 바이트를 잰다. 이것이 "전" 숫자다. 직전 CI 숫자는 708,832B였다.
- 코드를 고친 뒤 같은 두 명령으로 "후" 숫자를 잰다.
- 코드 요약에는 진입(로컬·Node 22) 전/후, 한도까지의 여유, cost-charts·report-charts 경로 바이트 전/후를 꼭 적는다(논리 구성 요소 4절).

## 4. 커밋과 푸시

- **작업 단위 커밋**: 이름은 `u30-shared-helpers: <무엇을 왜>`다. 서버 헬퍼, 화면 훅, 지연 자리, 옮긴 19곳과 화면 6파일, 시험, `vitest.config.ts`의 PATH_TARGETS를 담는다.
- **기록 커밋**: 이름은 `aidlc: 261112-briefing-style-guide U30 records — <요약>`이다. 이 단위의 FD·NFR·인프라·코드 생성 기록, 검토, 일지를 담는다.
- 두 커밋을 `main`에 바로 남기고 `git push origin main`으로 푸시한다. 그 뒤 `gh run list --branch main --limit 3`으로 실행을 찾고, `gh run watch <id> --exit-status`로 끝까지 본다.
- 실제 사내 데이터, 응답 원문, 자격 증명은 커밋에 넣지 않는다(이 단위는 다루지 않는다).

## 5. 되돌리기

- 이 단위는 저장 형식, 앱 데이터 폴더, 설정, 의존을 바꾸지 않는다. 그래서 되돌릴 때는 `git revert <작업 단위 커밋>` 하나로 충분하다. `npm ci`를 다시 돌릴 필요도 없다.
- 뒤 단위(U32 이후)가 이미 헬퍼를 쓰고 있으면 이 단위만 따로 되돌릴 수 없다. 그때는 문제가 된 자리 하나만 고치는 커밋으로 앞으로 고친다.

## 6. 비밀 값과 환경

- 새 비밀 값, 새 환경 변수, 새 AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명을 두지 않는다.
- 배포 대상은 지금처럼 로컬 실행(`npm start`)뿐이다. 스테이징·운영 승격은 없다(팀 관행 Deployment).
