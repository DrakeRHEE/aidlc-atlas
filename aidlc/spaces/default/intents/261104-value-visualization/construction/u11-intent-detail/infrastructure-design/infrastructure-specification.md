# 인프라 명세 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `construction/u11-intent-detail/functional-design/functional-spec.md`, `inception/domain-design/components.md`(IntentDetailScreens는 같은 Node 프로세스가 내는 화면 모듈), `inception/contract-design/contract-summary.md`(새 API 없음, C26·C27), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U11은 지금 앱(npm 패키지 하나, Node 프로세스 하나, `127.0.0.1`)이 내는 빌드된 화면(`dist/web`) 안의 코드다.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`(빌드 + 실행), 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 정적 자원 | Vite 빌드 묶음(같은 출처 `/assets`), 새 외부 자원 없음 |
| CSP | 바뀌지 않음(`default-src 'self'` …) — 색은 CSS 변수 참조, 빗금은 SVG `<pattern>` |
| 저장 | 없음(화면 상태는 주소 query와 메모리) |
| 서버 API | 바뀌지 않음(C5 네 요청, U5 기존 `/cost/summary`) |
| 비밀 값 | 없음 |

## 환경 차이

로컬 한 환경뿐이다. 샘플 모드·실제 모드 차이는 지금 그대로(데이터 출처만 다름). 성능 시험의 큰 인텐트는 시험 실행 때 임시 폴더에 만들어 출처로 등록하고 끝에 되돌린다(performance-design.md 2절) — 앱 데이터 폴더의 출처 목록을 시험 중에만 바꾸며, 시험이 실패해도 `afterAll`에서 등록한 출처를 지우고 샘플 모드로 되돌리며 임시 폴더를 지운다(뒤에 도는 다른 단위 spec이 샘플 모드를 가정하므로).

## 되돌리기

문제가 생기면 직전 `main` 커밋(U10, 549c758)을 체크아웃해 같은 `npm start`로 띄운다(team.md).
