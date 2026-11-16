# 인프라 명세 — U41 u41-screens-reports-cost

> 입력: `construction/u41-screens-reports-cost/nfr-design/{performance,security}-design.md`, `logical-components.md`(검토 반영판), `inception/domain-design/components.md`(app-shell, web-u5·web-u8·web-u4·web-u7), `construction/u41-screens-reports-cost/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(이 단위는 계약을 바꾸지 않음), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음).

## 1. 실행 환경

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start` | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음 |
| 서버·API | Fastify 경로들 | 없음(화면만 바꿈, 보고·비용 응답 그대로) |
| 앱 데이터 폴더 | 지금 위치 | 없음 |
| 브라우저 저장소 | 지금 키들 | 없음 |
| 화면 자리 | `SLOT_OWNERS` | 없음 |
| 클라우드 자원 | 없음 | 없음 |
| 새 실행 의존 | — | 없음(`createPortal`은 이미 쓰는 `react-dom`) |

## 2. 웹 묶음에 주는 영향

- **진입**: 비용 컨테이너 틀 둘과 토글, `cost-view.ts`, 순위 비중 열, 드롭다운·머리 자리, `useShellTheme`, 히트맵 색 토큰이 더해진다. U41 순변화 목표는 +800B 이하다(요청자 NFR 요구 Q1 A). 판정은 Node 22·24 숫자이고, 기준은 코드 생성 첫 단계에서 잰다(U40 CI 수정 `93f5283` 뒤).
- **바뀌는 지연 청크**: `report-charts`(히트맵, 10,905B, 가장 작은 여유), `cost-charts`(보기 셋으로 나눔, 153,600B), `decision-graph`(점 글자 선택 표, 30,720B). 내보내기 경로는 바뀌지 않는다. 새 청크는 없다.
- 서버 코드는 바뀌지 않는다.

## 3. 설정과 모드

- 새 환경 변수·앱 설정 항목이 없다.
- e2e는 지금 두 서버(4781 샘플, 4782 가짜 브리핑) 가운데 4781을 쓴다. 비용 `unpriced-only`·긴 이름·히트맵 다섯 단계(데모에 없을 때)는 `page.route`로 그 페이지 안에서만 만든다. 언어·테마는 `GET /settings` 가짜 응답과 `PUT /settings` 가로채기로 바꾼다. 서버 설정은 그대로다.

## 4. 되돌리기

- `git revert <u41 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다. 이 방법은 다음 단위(U42 등)가 U41의 `useShellTheme`, `cost-view.ts`, 히트맵 색 토큰을 쓰기 전까지만 맞다. 그 뒤에는 U41 직전 커밋을 체크아웃해 같은 실행 명령으로 다시 띄운다. 직전 태그 `v0.4.0`으로 가는 것은 이번 인텐트에서 이미 끝낸 단위를 모두 버리는 마지막 수단이다.
- 되돌린 뒤에는 `npm run verify`를 돌리고, 푸시해 CI 녹색을 확인한다. 기록 커밋에 되돌린 까닭과 대상 커밋을 한 줄 남긴다.
- 저장소·데이터 형식·실행 의존이 그대로라 `npm ci`를 다시 돌릴 필요가 없다. 되돌려도 남는 파일이 없다. 내보내기 결과 파일의 이름·형식은 바뀌지 않으므로 이미 받은 파일과도 맞는다.

## 5. 비용

클라우드 비용이 없다. 바깥 호출이 없다.
