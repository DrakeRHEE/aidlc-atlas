# 전달 파이프라인 — U38 u38-shared-components

> 입력: `construction/u38-shared-components/nfr-design/performance-design.md`(진입 측정 세 지점, 구간 규칙), `security-design.md`(시험 S1~S11), `logical-components.md`(LC1~LC14, 3절 시험 배치), `inception/domain-design/components.md`, `construction/u38-shared-components/functional-design/functional-spec.md`(8절 바뀔 시험 표), `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml` verify 제한 45분, `package.json` scripts), U32 `infrastructure-design/cicd-pipeline.md`(같은 파이프라인의 선례), deferred-backlog의 CI 시간 행(U32 푸시 Node 22 29분 51초: 시험 15분, e2e 12분 20초).

CI 설정 파일은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다(린트·형식 → 타입 → 샘플 감사 기록 → 시험+커버리지 → e2e → 묶음).
2. `npx -y node@22 scripts/check-bundle.mjs`로 진입을 다시 잰다(측정 세 지점).
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고 `origin`에 푸시한다.
4. GitHub Actions의 `verify (Node 22·24)`와 `dependency check`가 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22) | 시험 수(2,415)·줄 커버리지(97.14%)·e2e 수(172), 진입 "전"(Node 22 702,031B). functional-spec.md 8절 표 파일의 `expect(` 수(`grep -o 'expect(' <파일> \| wc -l`). `grep -rn "<Table" src/web` 결과와 4절 표 대조 | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 진입 측정 2 | 판 변수와 부품만 넣은 뒤 build + check-bundle(Node 26·22) | 판·부품 몫. 두 숫자를 코드 요약에 적고, 판정은 Node 22 숫자다. 측정 3과의 차이가 문구 몫이다 | 측정이라 실패가 없다 |
| 린트·형식 | `npm run lint` | 경계 메시지 47개 그대로, `react/no-danger` | 고친다 |
| 타입 | `npm run typecheck` | 세 tsconfig, C61 더하기만 | 고친다 |
| 시험+커버리지 | `npm test` | U37 정적 시험 0건(허용 목록 0개), 색 선언 목록·판 hex·대비(S3~S5), PATH_TARGETS 55 → 57, u22·u18 소유 경로 95%(소유 단위 한정 실행), 줄 80% | 기준을 낮추지 않는다 |
| e2e | `npm run test:e2e` | 172개 + 새 명세. 15개 화면 머리·폭·axe 라이트·다크, 첫 열 고정, 카드 높이 ≤ 136(900·1280·1600 × ko·en), 스파크라인 크기·포커스(S10b), 추적 목록·게이지, 조직 탐색 1440px | 고친다. 카드 높이가 136을 넘으면 올리지 않고 멈춰서 묻는다 |
| 묶음 | `npm run check:bundle` + Node 22 | 진입 ≤ 709,610B(한도), 진입 증가 ≤ +2,500B(목표), 청크 한도, 금지 문자열 2개 0건 | 구간 규칙(performance-design.md 2절). +2,500B를 넘으면 쓰지 않는 의미의 판 변수와 두 모드 값이 같은 다크 덮어쓰기를 지운다. 그 뒤 +3,500B 이하면 진행하고 이유를 코드 요약에 적는다. 그래도 넘거나 한도를 넘으면 멈추고 묻는다 |
| CI | GitHub Actions | 세 작업 녹색, verify 작업 시간(45분 안, 38분 넘으면 작업 나누기를 요청자와 정함) | `CI fixes:` 커밋 |

- 이 단위는 기존 e2e 명세 여러 개의 기대값을 바꾸고 새 명세 하나를 더한다. e2e 시간은 늘 수 있다. 첫 푸시 뒤 verify 시간(Node 22)을 deferred-backlog의 CI 시간 행에 더한다. U32의 29분 51초보다 1분 넘게 늘면 그 행에 늘어난 까닭(어느 구간이 늘었는지)을 적는다.

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u38-shared-components: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U38 records — …`다. 지금 있는 deferred-backlog의 CI 시간 행(U32 측정)은 U38 기록 커밋에 함께 넣는다.
- U38 푸시 뒤에 잰 CI 시간은 기록 커밋을 고쳐 넣지 않는다. 다음 단위의 기록 커밋에서 deferred-backlog 행에 더한다(푸시한 커밋은 고치지 않음).
- 되돌리기는 infrastructure-specification.md 4절이다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명을 두지 않는다. 시험은 바깥 모델을 부르지 않는다.
