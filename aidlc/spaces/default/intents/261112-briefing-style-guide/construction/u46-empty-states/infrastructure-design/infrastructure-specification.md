# 인프라 명세 — U46 u46-empty-states

> 입력: `construction/u46-empty-states/nfr-design/{performance,security}-design.md`, `logical-components.md`(LC1~LC10), `inception/domain-design/components.md`(empty-states), `construction/u46-empty-states/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C43), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음).

## 1. 실행 환경 (지금 그대로)

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start` | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음 |
| 서버 | Fastify 경로들 | 없음(웹만 바꿈) |
| 클라우드 자원·저장 | 없음 / 앱 데이터 폴더 | 없음 |
| 새 실행 의존 | — | 없음 |

## 2. 웹 묶음에 주는 영향

- 진입: 진입 화면의 호출 15곳이 들어가고, 목표는 +900B 이하다(Node 22 판정, 여유 4,820B).
- 지연 청크 `empty-states`: 새 설명 24쌍과 자리 id가 들어가 약 3.7~4.0KB가 된다. 한도 4,096B는 바꾸지 않는다. 넘을 때의 대응은 performance-design.md 3절이다. 여유가 100B 안팎이라, 넘치면 푸시 뒤 CI가 빨개지고 `CI fixes:` 커밋이 필요해진다. 그래서 커밋 전에 꼭 Node 22로 잰다(cicd-pipeline.md 1절 2번).
- 다른 지연 청크(decision-graph, plugin-spread, report-charts, cost-charts, governance-plugins)는 부르는 코드만큼 커지고 한도 안이다.

## 3. 설정과 모드

새 환경 변수와 설정 항목은 없다. 문구는 화면 언어(ko·en)를 따르고, ✓ 표시는 라이트·다크 테마를 따른다.

## 4. 되돌리기

- `git revert <u46 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다.
- 서버 응답과 앱 데이터 폴더가 바뀌지 않으므로 옛 버전으로 돌아가도 남는 것이 없다. `npm ci`를 다시 돌릴 필요가 없다.

## 5. 비용

클라우드 비용이 없다.
