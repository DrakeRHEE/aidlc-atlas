# 전달 파이프라인 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/nfr-design/performance-design.md`(측정 세 지점, 그래프 지연 분리), `security-design.md`, `logical-components.md`(LC1~LC10, 바뀌는 기존 시험 목록), `construction/nfr-design/memory.md`(검토 지적), `inception/domain-design/components.md`, `construction/u37-style-foundation/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml`, `package.json` scripts), U30 `infrastructure-design/cicd-pipeline.md`(같은 파이프라인의 선례 — 검토가 짚은 기준선 세는 법·되돌리기 포함).
>
> CI 설정 파일은 바꾸지 않는다. 새 정적 시험은 `npm test` 안에서 돈다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다(린트·형식 → 타입 → 샘플 감사 기록 → 시험+커버리지 → e2e → 묶음).
2. `npx -y node@22 scripts/check-bundle.mjs`로 진입 묶음을 다시 잰다(필수 — 여유 617B). 이 숫자는 근삿값이고 판정은 CI 숫자로 한다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고 `origin`에 푸시한다.
4. GitHub Actions의 `verify (Node 22·24)`와 `dependency check`가 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`(이번에 다시 잼), `npm run build` + check-bundle(Node 26·22) | 시험 수·커버리지·e2e 수, 진입 "전" 숫자. 바뀔 기존 시험 파일의 `expect(` 수는 `grep -o 'expect(' <파일> \| wc -l`로 센다(대상 목록은 코드 계획) | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 그래프 분리 측정 | 분리만 한 뒤 `npm run build` + check-bundle(Node 22) | 진입 감소량, `decision-graph` 경로 바이트 | 청크 모듈이 진입으로 끌려오면(정적 도달) 원인을 고친다 |
| 린트·형식 | `npm run lint` | 경계 메시지 41개 그대로, `react/no-danger` | 고친다 |
| 타입 | `npm run typecheck` | 세 tsconfig | 고친다 |
| 시험+커버리지 | `npm test` | 정적 스타일 시험 0건과 훑은 파일 수 ≥ 250, 색 시험(내림 고정 최솟값), 토큰 시험, PATH_TARGETS 51 → 53, 줄 80% | 기준을 낮추지 않는다 |
| e2e | `npm run test:e2e` | 161개와 새 확인. 대시보드·비용·사람 컨테이너 간격 ≥ 20px(라이트·다크), axe 0건, 그래프 지연 뒤 e2e 녹색 | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22 | 진입 ≤ 709,610B(목표 ≤ 709,393B), `decision-graph` 청크 하나·dynamicImports로만, 금지 문자열 2개 0건 | 한도를 올리지 않는다. 그래도 넘으면 멈추고 묻는다 |
| CI | GitHub Actions | 세 작업 녹색 | `CI fixes:` 커밋 |

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u37-style-foundation: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U37 records — …`다.
- 되돌리기는 `git revert <작업 단위 커밋>`이다. 그 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다(U30 인프라 검토 R-03).
- 뒤 단위가 토큰을 쓰기 시작한 뒤에는 이 단위만 따로 되돌릴 수 없다. 그때는 앞으로 고친다.
- 의존·저장 형식이 바뀌지 않으므로 `npm ci`는 다시 돌릴 필요가 없다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명을 두지 않는다.
