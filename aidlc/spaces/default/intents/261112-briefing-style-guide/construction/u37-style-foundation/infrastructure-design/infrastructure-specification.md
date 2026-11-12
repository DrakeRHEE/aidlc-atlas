# 기반 시설 명세 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/nfr-design/performance-design.md`(그래프 지연 청크), `security-design.md`, `logical-components.md`, `inception/domain-design/components.md`(visual-kit, app-shell), `construction/u37-style-foundation/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`, 확정 팀 관행(Deployment — 로컬 실행만, 127.0.0.1, `npm start`).
>
> 이 단위는 화면 겉모양을 바꾸고 웹 빌드 결과(청크 하나)를 더한다. 서버, 저장소, 네트워크, AWS 자원은 바뀌지 않는다.

## 배포

| 항목 | 선택 | 근거 |
|---|---|---|
| 실행 모델 | 지금 그대로. 로컬 Node 서버가 `dist/web` 정적 파일과 API를 127.0.0.1에서 낸다 | 팀 관행 Deployment |
| 네트워크 | 바뀜 없음(127.0.0.1, Host·Origin 검사, CSP `default-src 'self'`) | 보안 설계 SC-1 |
| 저장 | 바뀜 없음. 앱 데이터 폴더에 새 파일이 없다 | 기능 설계 |
| 환경 | 로컬 하나. 스테이징·운영 없음 | 팀 관행 Deployment |
| 빌드 산출물 | 웹 묶음에 지연 청크 `decision-graph` 하나와 `tokens.css`(진입 CSS에 합쳐짐)가 더해진다 | 성능 설계 1절 |
| 크기 | 진입 709,610B 이하(CI 숫자), `decision-graph` 경로 시작 한도 30,720B | NFR8.371·8.372 |
| IaC | 없음(로컬 앱) | 팀 관행 |

## 기반 서비스

| 서비스 | 역할 | 설정 | 메모 |
|---|---|---|---|
| 없음 | — | — | 새 데이터베이스·캐시·큐·외부 서비스가 없다. 정적 파일 서빙은 지금 서버 그대로다 |

## 공유 기반

이 단위만 쓰는 자원은 없다. 아래는 뒤 단위가 함께 쓰는 산출물이다. 실행 자원이 아니라 빌드·소스 자원이다.

| 공유 자원 | 소유 단위 | 쓰는 단위 | 접근 경계 |
|---|---|---|---|
| `tokens.css` 변수 | U37 | U38~U46 모든 화면 단위 | CSS `var()`로만 읽는다. 값을 바꾸려면 tokens.ts 표와 함께 바꾸고 단위 시험을 통과해야 한다 |
| `semantic-colors.css` 새 변수 | U37(이번 추가분) | 화면 단위 | 같음. 색 값은 두 파일에만 둔다 |
| 정적 스타일 시험 | U37 | U37 뒤에 짓는 모든 단위 | `npm run verify`가 돌린다. 허용 목록에 더하려면 요청자 승인이 필요하다 |
| `decision-graph` 청크 | U37(분리) | U40(의사결정 탭 다듬기) | check-bundle 청크 조건. 그래프 폴더를 진입에서 정적으로 가져오면 실패한다 |
