# 인프라 명세 — U38 u38-shared-components

> 입력: `construction/u38-shared-components/nfr-design/{performance,security}-design.md`, `logical-components.md`(LC1~LC14), `inception/domain-design/components.md`(app-shell, visual-kit), `construction/u38-shared-components/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C61), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음).

## 1. 실행 환경 (지금 그대로)

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start`(빌드 + 실행) | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음(NFR2.386) |
| 서버 | Fastify 경로들 | 없음. 이 단위는 웹 부품만 고친다 |
| 클라우드 자원 | 없음 | 없음 |
| 저장 | 앱 데이터 폴더 | 없음 |
| 새 실행 의존 | — | 없음 |

## 2. 웹 묶음에 주는 영향

- 진입 묶음에 새 부품 다섯, 판 색 변수(판 44 + 판 글자 22 선언), 새 문구 약 15쌍이 더해진다. 목표는 +2,500B 이하이고, 판정은 Node 22 숫자다(performance-design.md 2절).
- 지연 청크는 한도 안이다. delta-chip은 약 1,050B로 한도 4,096B 안이다.
- `theme-values.ts`(시험용 hex 표)는 진입에 들어가지 않는다. 금지 문자열 검사가 막는다.

## 3. 설정과 모드

새 환경 변수와 설정 항목은 없다. 화면 설명 문구는 ko·en 메시지이고, 화면 언어 설정을 따른다. 라이트·다크는 지금 테마 설정을 따른다.

## 4. 되돌리기

- `git revert <u38 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다(U30 인프라 검토 R-03 선례).
- 앱 데이터 폴더와 서버 응답이 바뀌지 않으므로 옛 버전으로 돌아가도 남는 것이 없다. 의존이 바뀌지 않으므로 `npm ci`를 다시 돌릴 필요가 없다.
- 뒤 화면 단위(U39~U42)가 `PageHeader`·`TintedBadge`·`TableViewToggle`·표 도우미를 쓰기 시작하면 이 단위만 따로 되돌릴 수 없다. 그때는 앞으로 고친다.

## 5. 비용

클라우드 비용이 없다.
