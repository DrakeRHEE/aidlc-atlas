# 인프라 명세 — U39 u39-screens-shell-dashboard

> 입력: `construction/u39-screens-shell-dashboard/nfr-design/{performance,security}-design.md`, `logical-components.md`(LC1~LC16), `inception/domain-design/components.md`(app-shell, web 화면 단위), `construction/u39-screens-shell-dashboard/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(이 단위는 계약을 바꾸지 않음), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음).

## 1. 실행 환경

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start` | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음 |
| 서버·API | Fastify 경로들 | 없음(화면만 바꿈) |
| 앱 데이터 폴더 | 지금 위치 | 없음(닫은 기록은 브라우저 저장소, Q1 A) |
| 브라우저 저장소 | localStorage `atlas.onboarding.dismissed`(U3) | 키 `atlas.sampleNotice.dismissed`(값 `'1'`) 하나가 더해진다 |
| 클라우드 자원 | 없음 | 없음 |
| 새 실행 의존 | — | 없음 |

## 2. 웹 묶음에 주는 영향

- 진입: 상단 표시줄(셸·U2·U7)과 대시보드(U3)·히어로(U8)·최근 의사결정(U4)이 모두 진입에 있다. 목표는 +1,400B 이하이고, 멈춤 띠는 +1,800B다(Node 22 판정, 지금 여유 4,205B).
- 지연 청크: `value-insights`(절감 카드)만 수십 B 바뀐다. 진입이 목표를 넘고 임시 측정의 순효과가 −200B 이상일 때만 `hero-table` 청크(시작 한도 4,096B)를 새로 만든다(performance-design.md 1절).
- 서버 코드는 바뀌지 않는다.

## 3. 설정과 모드

- 새 환경 변수·앱 설정 항목이 없다.
- 샘플 안내는 지금처럼 `ATLAS_DEMO_SELF`가 켜진 샘플 모드에서만 보인다. e2e 두 서버는 `ATLAS_DEMO_SELF=off`라 안내가 없고, U39 e2e는 `/demo/featured`를 가짜 응답해 띄운다(서버 설정 그대로).
- e2e는 언어·테마·데이터 모드를 `page.route`로 가로채 4781 서버의 설정을 바꾸지 않는다.

## 4. 되돌리기

- `git revert <u39 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다. 이 방법은 다음 단위(U40 등)가 U39의 `topBarItems`·넓힌 `ShellNotice`·`TableViewToggle` 자리를 쓰기 전까지만 맞다. 그 뒤에는 단독 revert가 충돌하거나 타입이 깨진다. 그래서 팀 Deployment 방식대로 직전 태그(`v0.4.0`)나 U39 직전 커밋을 체크아웃해 같은 실행 명령으로 다시 띄운다.
- 옛 버전은 localStorage의 `atlas.sampleNotice.dismissed`를 읽지 않는다. 그래서 되돌리면 지금처럼 꽉 찬 안내 줄이 다시 보인다(키는 무해하게 남음).
- 서버·데이터 형식·실행 의존이 그대로라 `npm ci`를 다시 돌릴 필요가 없다.

## 5. 비용

클라우드 비용이 없다. 바깥 호출이 없다.
