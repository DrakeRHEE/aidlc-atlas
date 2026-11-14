# 전달 파이프라인 — U46 u46-empty-states

> 입력: `construction/u46-empty-states/nfr-design/performance-design.md`(진입 측정 세 지점과 구간 규칙, 청크 두 번 측정), `security-design.md`(시험 S1~S8, e2e 도달 표), `logical-components.md`(LC1~LC10, 3절 시험 배치), `inception/domain-design/components.md`, `construction/u46-empty-states/functional-design/functional-spec.md`(5절 바뀔 시험 목록), `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml` verify 제한 45분, `package.json` scripts), U38 `infrastructure-design/cicd-pipeline.md`(선례), deferred-backlog의 CI 시간 행.

CI 설정 파일은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다.
2. `npx -y node@22 scripts/check-bundle.mjs`로 진입과 `empty-states` 청크를 다시 잰다. 청크 여유가 100B 안팎이라, CI에서 처음 넘치지 않도록 커밋 전에 꼭 Node 22로 잰다.
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고 `origin`에 푸시한다.
4. GitHub Actions 세 작업이 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22) | 시험 수(2,493)·줄 커버리지(97.16%)·e2e 수(181). 진입 "전"은 Node 22 704,790B이고, U38 뒤 CI 수정 커밋에서 다시 잰다. 바뀔 시험 파일의 `expect(` 수. 자리 25개가 화면에 나타나는 조건(e2e 도달 표) | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 진입 측정 2 | 진입 화면 호출만 바꾼 뒤 build + check-bundle(Node 26·22) | 호출 몫. 판정은 Node 22 | 측정이라 실패가 없다 |
| 청크 측정(절반) | 설명 12쌍을 넣은 뒤 build + `npx -y node@22 scripts/check-bundle.mjs` | 판정은 Node 22 값이다. ≤ 2,800B면 그대로 간다. 2,801~2,950B면 그대로 가되 요청자에게 물을 선택지(한도 조정, 청크 나누기)를 준비한다 | 2,950B를 넘으면 나머지 12쌍을 줄여 쓴다(한글·영어 설명, 자리 id) |
| 린트·형식 | `npm run lint` | 경계 메시지 47개 그대로 | 고친다 |
| 타입 | `npm run typecheck` | `EmptyPlaceId`에 새 id 24개 | 고친다 |
| 시험+커버리지 | `npm test` | U28 시험 두 파일의 기대값(자리 36·✓ 셋·키 41), 새 화면 시험, U37 정적 시험 0건, 줄 80%. `npx vitest run --coverage tests/u28-visual-polish`에서 `empty-state-places.ts` ≥ 95% | 기준을 낮추지 않는다 |
| e2e | `npm run test:e2e` | 181개 + 새 명세. 닿는 자리마다 `empty-state`를 기다린 뒤 axe 0건(라이트·다크). 링크 둘, 조직 탐색 h1 | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22 | 진입 ≤ 709,610B(한도), 증가 ≤ +900B(목표), `empty-states` ≤ 4,096B(Node 22 판정), 다른 청크 한도, 정적 도달 없음 | 진입: +900B 이하 진행. 넘으면 같은 모양의 호출을 그 화면 단위 안의 감싸개 하나로 모은다. 그 뒤 +1,500B 이하면 이유를 적고 진행한다. 넘으면 멈추고 묻는다. 청크: 4,096B 한도는 바꾸지 않는다. 넘으면 먼저 문구를 줄이고(뜻은 그대로), 그래도 넘으면 멈추고 준비한 선택지로 묻는다 |
| CI | GitHub Actions | 세 작업 녹색, verify 시간(45분 안, 38분 넘으면 작업 나누기를 요청자와 정함) | `CI fixes:` 커밋 |

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u46-empty-states: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U46 records — …`다.
- U38 푸시 뒤 잰 CI 시간(실행 43398203269, Node 22 25분 35초, Node 24 24분 27초)은 U46 기록 커밋에서 deferred-backlog의 CI 시간 행에 더한다.
- 되돌리기는 infrastructure-specification.md 4절이다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명을 두지 않는다. 시험은 바깥 모델을 부르지 않는다.
