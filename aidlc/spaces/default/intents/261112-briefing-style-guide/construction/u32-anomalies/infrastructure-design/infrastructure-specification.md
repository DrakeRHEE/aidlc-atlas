# 인프라 명세 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/nfr-design/{performance,security,scalability,reliability,observability}-design.md`, `logical-components.md`(LC1~LC16), `inception/domain-design/components.md`(AnomalyDetector, AnomalyApiReader, BriefingScreens), `construction/u32-anomalies/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C48, C59, C60), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음), 지금 설정(`src/server/main.ts`, `package.json` scripts).

## 1. 실행 환경 (지금 그대로)

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start`(빌드 + 실행) | 없음 |
| 바인딩 | `127.0.0.1`, 기존 Host·Origin 검사, CSP | 없음. `connect-src`도 그대로다 |
| 클라우드 자원 | 없음 | 없음. AWS 호출도 자격 증명도 없다 |
| 저장 | 앱 데이터 폴더(설정·기준선) | 없음. 특이점 목록은 메모리에만 있고 프로세스와 함께 사라진다 |
| 읽는 곳 | 등록된 출처 폴더(읽기 전용) | 스페이스마다 `aidlc/spaces/<space>/knowledge/aidlc-shared/deferred-backlog.md` 하나를 더 읽는다(64 KiB 상한, SC-1) |
| 새 실행 의존 | — | 없음(`node:crypto`만) |

## 2. 프로세스 안의 구성 (logical-components.md LC9)

- main.ts에서 U10(`ValueInsights`) 다음에 `AnomalyService`를 만든다. 넘기는 것은 store, U3 directory, U4 runtime index, U5 ledger, U9 index, logger, 그리고 기다리지 않은 `loadAnomalyAsOf(appRoot, logger)` Promise다.
- 경로 플러그인 `u11AnomaliesRoutes`를 U10 경로 다음에 등록한다.
- 시작 시간은 늘지 않는다. 판정은 첫 요청 때 돌고, 스냅샷 읽기에는 파일 열기가 스페이스마다 하나 는다(scalability-design.md 4절).

## 3. 설정과 모드

| 모드 | 기준 시각 | 결정 필요 행 |
|---|---|---|
| 샘플(demo) | `demo/demo-guide.json`의 `anomalyAsOf`(`2026-11-04T00:00:00Z`). 없거나 잘못되면 readAt을 쓰고 로그를 남긴다 | 데모 워크스페이스 `orders`의 deferred-backlog(지어낸 값) |
| 실제(real) | 스냅샷 readAt | 등록된 출처의 deferred-backlog |

새 환경 변수와 설정 항목은 없다. 켜는 방법 링크(`/settings#briefing`)의 대상 화면은 U35가 만든다.

## 4. 되돌리기

- `git revert <u32 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌린다. 기록 커밋의 상태 표시도 고친다(U30 인프라 검토 R-03 선례).
- 앱 데이터 폴더에 새 파일이 없으므로 옛 버전으로 돌아가도 남는 것이 없다. 데모 파일 두 곳(`demo-guide.json` 키 하나, 새 deferred-backlog 파일)은 옛 버전이 무시한다. `loadDemoGuide`는 모르는 키를 보지 않는다.
- 의존이 바뀌지 않으므로 `npm ci`를 다시 돌릴 필요가 없다.
- `.github/workflows/ci.yml`의 작업 제한(45분)은 U32 되돌리기 범위 밖이다. 따로 만든 `CI fixes:` 커밋에 있기 때문이다(cicd-pipeline.md 2절).
- 뒤 단위(U33 사실 묶음, U43 팀 상황)가 이 목록을 쓰기 시작하면 이 단위만 따로 되돌릴 수 없다. 그때는 앞으로 고친다.

## 5. 비용

클라우드 비용이 없다. 바깥 호출이 없기 때문이다. Bedrock 비용은 U35·U36의 몫이다.
