# 인프라 명세 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, observability-design.md, logical-components.md}`, `construction/u12-dashboard-hero/functional-design/functional-spec.md`, `inception/domain-design/components.md`(ValueMetrics는 U8 서버 안, 같은 Node 프로세스), `inception/contract-design/contract-summary.md`(C19 새 경로 하나, C20 U4·U5 문, C28), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U12는 지금 앱(npm 패키지 하나, Node 프로세스 하나, `127.0.0.1`)에 서버 경로 하나와 화면 부품을 더한다.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`(빌드 + 실행), 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 새 서버 경로 | `GET /api/v1/metrics/hero`(U8 경로 플러그인 안, 읽기만, no-store) |
| 서버 메모리 | ValueMetrics 캐시 항목 하나(주별 수 + 마지막 주 실행·사건 참조 목록), U4 슬롯에 기억한 배열 둘(참조) — performance-design 3절 |
| 정적 자원 | Vite 빌드 묶음(같은 출처 `/assets`), 새 외부 자원 없음 |
| CSP | 바뀌지 않음(`default-src 'self'` …) |
| 브라우저 저장 | localStorage 키 하나 `atlas.onboarding.dismissed` = `"1"` |
| 비밀 값 | 없음 |
| 새 실행 의존 | 없음 |

## 연결

`src/server/main.ts`가 이미 U4 `DecisionIndex`(`u4.runtime.index`)·U5 `CostLedger`(`u5.ledger`)를 U8 `createU8()`에 넘긴다. U12는 `U8Options.decisions`를 `DecisionsDoor & HeroDecisionsDoor`, `cost`를 `CostDoor & HeroCostDoor`의 교차 타입으로 넓히고(logical-components 4절), `createU8()` 안에서 같은 두 인스턴스로 ValueMetrics를 만들어 경로 플러그인에 넘긴다. 실제 인스턴스가 두 모양을 다 갖추므로 `main.ts`와 `tests/u8-reports-analytics/fixtures/u8-setup.ts`는 고치지 않는다. 대역만 쓰는 지난 U8 시험이 타입 때문에 깨지면 대역에 새 메서드를 더한다(값은 바꾸지 않음).

## 환경 차이

로컬 한 환경뿐이다. 샘플 모드·실제 모드는 데이터 출처만 다르고, 핵심 지표는 지금 모드의 스냅샷을 그대로 읽는다. 끝-끝의 안내 카드 시험은 실제 모드를 임시 폴더 출처로 만든다. `afterAll`은 U11 graph-zoom spec과 같이 `try/finally`로: try 안에서 설정(`dataMode`를 `demo`로, 시험이 바꾼 `theme`·`language`를 시작 때 읽어 둔 값으로)을 되돌리고 등록한 출처를 모두 지우며(사람 매핑은 건드리지 않음), finally에서 임시 폴더를 지운다. `tests/e2e/u12-dashboard-hero/`는 파일 순서상 `u2-ingestion` 뒤 spec들보다 앞에서 돌므로, 도중 실패해도 실제 모드·출처가 남지 않아야 뒤 spec의 샘플 모드 가정이 지켜진다.

## 되돌리기

문제가 생기면 직전 `main` 커밋(U11, 73cfd8d)을 체크아웃해 같은 `npm start`로 띄운다(team.md). 저장 데이터 형식이 바뀌지 않아 되돌릴 데이터가 없다(localStorage 키는 남아도 지난 버전이 읽지 않음).
