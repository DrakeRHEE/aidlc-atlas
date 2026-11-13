# 전달 파이프라인 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/nfr-design/performance-design.md`(5절 perf 시험, 6절 진입·청크), `security-design.md`(2절 경계, 5절 시험), `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`(LC1~LC16, 3절 시험 배치), `inception/domain-design/components.md`, `construction/u32-anomalies/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml`, `package.json` scripts, `vitest.config.ts`), U37 `infrastructure-design/cicd-pipeline.md`(같은 파이프라인의 선례), GitHub Actions 실행 기록(`gh run list`·`gh run view`).

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다. 순서는 린트·형식 → 타입 → 샘플 감사 기록 → 시험+커버리지 → e2e → 묶음이다.
2. `npx -y node@22 scripts/check-bundle.mjs`로 진입을 다시 잰다. 지금 여유는 7,822B라 1,000B 규칙에는 걸리지 않지만, 이 단위의 몫(600B)을 확인하려고 잰다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고 `origin`에 푸시한다.
4. GitHub Actions의 `verify (Node 22·24)`와 `dependency check`가 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. CI 작업 시간 제한 (이 단위에서 바꿈)

**실측.** `verify` 작업 시간(`gh run view`)은 노드마다 다르고, 단조롭게 늘지 않는다. 21~28분 사이를 오가며 30분 제한에 다가가고 있다. 대부분이 `npm run verify` 한 단계다.

| 커밋(시간순) | Node 22 | Node 24 |
|---|---|---|
| `6efaec8` | 26분 5초 | 20분 11초 |
| `ef8e3b5` | 약 21분 | 약 21분 |
| `d78968d`(U37) | 첫 시도 30분 15초에 취소(제한), 다시 돌림 28분 44초 | 28분 1초 |

제한까지 남은 여유는 1~2분이다. 이 단위는 perf 파일 하나, e2e 명세 하나, 단위·통합 시험 수십 개를 더하므로, 그대로 두면 다음 푸시가 제한에 걸릴 가능성이 높다.

**결정.** `.github/workflows/ci.yml`의 `verify` 작업 `timeout-minutes`를 30에서 45로 올린다.

- **커밋.** 이 단위의 작업 단위 커밋에 넣지 않는다. 이미 실패한 실행(`d78968d` Node 22 취소)을 고치는 일이므로, team.md대로 따로 `CI fixes: verify job timeout 30 -> 45 minutes (...)` 커밋으로 둔다. U32 코드 커밋보다 먼저 만들어 푸시한다(검토 Major 1).
- **45의 근거.** 지금 가장 긴 값은 28분 50초다. 남은 단위 14개가 단위마다 0.5~1분씩 더하면 35~43분이다. 그래서 45분이면 인텐트 끝까지 버틴다. 한 실행이 38분(45분의 85%)을 넘으면 제한을 다시 올리지 않는다. 대신 그때 작업 나누기(e2e를 별도 작업으로)를 요청자와 정한다.
- **팀 규칙과의 구분.** 이것은 작업 전체의 안전 장치다. 시간이 정해진 시험의 한도(팀 관행: 올리지 않음)가 아니므로 품질 기준을 낮추는 일이 아니다. 같은 `verify`를 그대로 돌린다는 팀 관행도 지킨다.
- **대가.** 멈춘 실행을 알아채는 시간이 15분 늦어진다. 다만 시험 하나가 멈추면 시험 단위 제한이 먼저 걸린다. Playwright 기본 30초, Vitest 기본 5초(memory 프로젝트 120초), Playwright webServer 180초다. 그래서 작업 제한까지 가는 경우는 시험 밖에서 멈출 때뿐이다.
- **원인 조사.** U32 첫 푸시 뒤 `gh run view <id> --log`의 줄 시각으로 lint·typecheck·test·e2e·bundle 구간 시간을 나눠 재고, 그 결과를 바로 deferred-backlog 표에 올린다(검토 Minor). Build and Test까지 미루지 않는다.

## 3. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22) | 시험 수(2,302)·줄 커버리지(97.05%)·e2e 수(165), 진입 "전" 숫자. 기대값이 바뀔 기존 시험 파일의 `expect(` 수(대상은 코드 계획) | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 진입 흉내 | 등록·감싸개·문구 셋만 넣고 `npm run build` + check-bundle(Node 26·22) | 진입 증가 ≤ 600B(performance-design.md 6절) | 줄이는 순서 1→2를 적용한다. 그래도 넘으면 멈추고 묻는다 |
| 린트·형식 | `npm run lint` | 경계 메시지 41 → 47(`grep -c "message:" eslint.config.js`가 아니라 블록 안 `message:` 개수를 코드 요약 표로 셈), `react/no-danger` | 고친다 |
| 타입 | `npm run typecheck` | 세 tsconfig. `DetectedTarget` 좁은 타입(SC-4) | 고친다 |
| 시험+커버리지 | `npm test` | server·web 새 시험, PATH_TARGETS 53 → 55(두 파일 각 95% 이상, 자기 시험만으로), 줄 80% 이상, 기존 단언 수 유지 | 기준을 낮추지 않는다 |
| perf | `npm test`의 perf 그룹(마지막, 한 파일씩) | `anomalies.perf.test.ts`. cold 1,000ms·warm 300ms·판정 100ms·비 2.5·1 MB·items 500(CI ×2). server 프로젝트에서는 돌지 않는지 `npx vitest list --project server`에 새 perf 경로가 없고 `--project perf`에는 있는 것으로 확인한다. perf 파일 수 6 → 7을 코드 요약에 적는다(team.md의 "지금 6파일"은 인텐트 끝 learnings에서 고친다) | 한도를 올리지 않고 측정을 안정시킨다 |
| e2e | `npm run test:e2e` | 165개와 새 명세 `u32-anomalies.spec.ts`(Chromium channel). 팀 상세·요약 탭·대시보드, axe 0건(라이트·다크), 키보드, ko·en, `watchProblems` 0건 | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22 | 진입 ≤ 709,610B(이 단위 +600B 이하), `anomalies` 청크 하나·dynamicImports로만·16,384B 이하, 금지 문자열 2개 0건 | 한도를 올리지 않는다. 그래도 넘으면 멈추고 묻는다 |
| CI | GitHub Actions | 세 작업 녹색, `verify` 작업 시간(45분 안) | `CI fixes:` 커밋 |

## 4. 커밋과 되돌리기

- 작업 단위 커밋은 `u32-anomalies: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U32 records — …`다.
- `ci.yml`의 제한 변경은 따로 만든 `CI fixes:` 커밋에 있다. U32를 되돌려도 제한은 45분 그대로다.
- 되돌리기의 나머지는 infrastructure-specification.md 4절과 같다.

## 5. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명을 두지 않는다. 시험은 바깥 모델을 부르지 않는다. 이 단위에는 클라이언트 자체가 없다.
