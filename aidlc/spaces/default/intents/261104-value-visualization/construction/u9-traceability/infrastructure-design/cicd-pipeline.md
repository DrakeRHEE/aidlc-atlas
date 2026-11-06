# CI/CD 파이프라인 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-design/{performance-design.md, security-design.md, reliability-design.md, observability-design.md, scalability-design.md, logical-components.md}`, `construction/u9-traceability/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, `construction/u12-dashboard-hero/infrastructure-design/cicd-pipeline.md`(파이프라인 그대로), `.github/workflows/ci.yml`, `package.json` `verify`.

## 1. 파이프라인은 그대로

새 job·비밀 값·권한이 없다. 로컬 `npm run verify`가 병합 전 검사, 푸시 뒤 GitHub Actions가 Node 22·24에서 같은 `verify`를 다시 돈다(team.md). `ci.yml`을 고치지 않는다.

## 2. `npm run verify` 안에서 새로 도는 검사

| 검사 | `verify` 단계 | NFR |
|---|---|---|
| ESLint: u9 서버 블록(경계·쓰기 fs 금지), chain/ 시계·fs 금지, 웹 단위 경계 | lint | NFR11.31, NFR5.31 |
| 경계 린트 시험 (가)~(라) | test | NFR11.31 |
| 읽기 시험(경로 안전·한도·해석·판정 표·stat 크기 다름), 제한 도구 시험 | test + 95% | NFR2.31, NFR2.32, NFR6.31, NFR6.32 |
| 사슬·게이지 순수 계산(AC1.1.4·1.1.5 고정 입력, 지난 인텐트 기록 대조 — 하위 FR linked 66·broken 1·N/A 1, NFR 272/274) | test + 95% | NFR1.37, NFR9.32 |
| 경로 시험(400·404·409·no-store·상대 경로·동시 요청 한 번 읽기·재시도) | test | NFR2.33, NFR2.35, NFR6.33, NFR1.39 |
| 규모 시험(미리 만들기 5초, 캐시 300ms, 다시 만들기 1초, `/status` 250ms, C15 500ms, C16 30ms, 응답 1MB) | test | NFR1.31~NFR1.37 |
| 메모리 시험(`memory` 프로젝트, `--expose-gc`) | test | NFR1.35, NFR1.40 |
| 샘플 사슬 시험(세 인텐트 기대 게이지), 저장소 검사(지어낸 값) | test | NFR4.31, NFR7.32 |
| 화면 시험(트리 키보드·펼침·더 보기, 탭, 요약 줄, 목록, tree-model 95%) | test | NFR3.31, NFR6.34, NFR6.35 |
| 설정 시험(u9 include, exclude, 경로 기준 14) | test | NFR9.31 |
| 끝-끝 `trace.spec.ts`(탭 1초, 펼치기 100ms, 목록 3초, axe 상태 목록 라이트·다크, CSP 0건) + 지난 끝-끝 | test:e2e | NFR3.31, NFR2.36, NFR7.32 |
| 진입 묶음 한도 | check:bundle | NFR10.31 |

- 순서: 코드 생성 첫 단계에서 `vitest.config.ts`(include·exclude·경로 기준 셋).
- 규모 시험 데이터 생성(파일 약 21,000개)은 beforeAll 180초 한도, 규모·메모리 시험은 시험마다 한도 60초(지난 U8 real-scale처럼 명시 — 서버 프로젝트 기본 5초로는 모자람). 감시 주기(기본 1초)·쉬는 시간(기본 5초)은 createU9 옵션으로 주입해 기능 시험은 짧게(예: 10ms·50ms) 돈다(가짜 타이머 대신, 실제 파일 읽기와 섞이므로). 상한 어림(7초)을 치는 데이터는 시험 데이터에 없다(큰 인텐트 20개는 coverage 1,900줄로 목표 50ms 범위); 흔들리면 재시도 없이 CI 두 배 규칙만 쓴다.
- 종료 시험: `u9.close()` 뒤 감시 타이머·진행 중 읽기가 없고(대역 fs 호출 수가 더 늘지 않음), listen 실패 경로에서도 불림. CI 시간은 수십 초 늘 수 있다 — `verify` job 30분 한도 안.

## 3. 실패 때

로컬 `verify`가 실패하면 커밋하지 않는다. CI만 실패하면(느린 기계의 규모 시험 등) 다음 Bolt 전에 고친다(fix-forward). 시간 한도는 `process.env.CI === 'true'`면 두 배(지난 U8·U12와 같은 판정).
