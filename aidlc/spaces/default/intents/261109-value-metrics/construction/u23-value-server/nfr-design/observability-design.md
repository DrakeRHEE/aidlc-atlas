# 관측 설계 — u23-value-server

> 입력: `construction/u23-value-server/nfr-requirements/observability-requirements.md`(NFR2.235~236, NFR6.237~238), `construction/u23-value-server/functional-design/rules.md`(BR217.3), codekb `architecture.md`(기존 요청 로그·응답 메타).

운영 환경이 없어 수집기·대시보드·알림·추적(tracing)을 두지 않는다(team.md Deployment). 설계는 기존 체계 안에서 **무엇을 남기고 무엇을 남기지 않는가**다.

## 로그 (NFR2.235~236)

- 요청 로그는 기존 미들웨어가 라우트 틀·상태 코드·소요 시간만 남긴다 — 이 단위는 로그 코드를 더하지 않는다.
- 기준선 검증 거절·저장 실패는 **사유 코드만** 남긴다(값·개인정보 금지 — BR217.3). 로그 문자열에 입력 값을 넣지 않는 것이 설계 제약이다.
- 내부 오류는 기존 500 규칙(오류 이름·코드만)을 따른다.

## 응답 메타 (NFR6.238)

기존 `{ data, meta }` 봉투를 그대로 써서 스냅샷 id·읽은 시각·부분 여부가 자동으로 실린다 — 화면과 사람이 "어느 스냅샷의 숫자인지" 확인할 수 있다. 이 단위는 메타를 새로 만들지 않고 기존 조립 경로를 쓴다.

## 오류 구분 (NFR6.237)

404·409·400이 기존 오류 모양의 코드로 구분돼 나가므로 화면이 안내를 가를 수 있다(신뢰성 설계의 오류 분류 표와 같음).

## 지표·SLO

운영 SLO는 두지 않는다. 성능 한도(NFR1.231~241)가 그 역할을 하고 `npm run verify`의 perf·memory 시험이 매 단위에서 확인한다 — 관측이 아니라 시험이 회귀 감지 수단이다.

## Assumptions & Open Questions

- 없음.
